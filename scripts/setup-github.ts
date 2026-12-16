import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

const MAIN_RULESET_PATH = ".github/rulesets/main.json";
const REVIEWS_RULESET_PATH = ".github/rulesets/reviews.json";
const TAGS_RULESET_PATH = ".github/rulesets/tags.json";
const CLIENT_ID_NAME = "BOT_CLIENT_ID";
const PRIVATE_KEY_NAME = "BOT_PRIVATE_KEY";

interface Repository {
  [name: string]: unknown;
  full_name: string;
  owner: { login: string; type: string };
  permissions?: { admin?: boolean };
}

interface Target {
  fullName: string;
  isOrganization: boolean;
  owner: string;
}

interface Bot {
  clientId: string;
  slug: string;
}

interface FoundBot extends Bot {
  appId: number;
}

interface NewBot extends Bot {
  privateKey: string;
}

interface BypassActor {
  actor_id: number;
  actor_type: string;
  bypass_mode: string;
}

interface Ruleset {
  [name: string]: unknown;
  bypass_actors: BypassActor[];
  name: string;
}

interface CommandResult {
  error: string;
  ok: boolean;
  output: string;
}

function write(line: string): void {
  process.stdout.write(`${line}\n`);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Runs the GitHub CLI and returns its trimmed outputs and whether it succeeded.
 */
function runGitHub(argumentList: string[], input?: string): CommandResult {
  const result = spawnSync("gh", argumentList, { encoding: "utf8", input });
  if (result.error !== undefined) {
    throw new Error("This script needs the GitHub CLI: https://cli.github.com");
  }
  return {
    error: result.stderr.trim(),
    ok: result.status === 0,
    output: result.stdout.trim(),
  };
}

/**
 * Runs the GitHub CLI and returns its trimmed output, or throws its error output.
 */
function github(argumentList: string[], input?: string): string {
  const result = runGitHub(argumentList, input);
  if (!result.ok) {
    throw new Error(result.error || `gh ${argumentList.join(" ")} failed`);
  }
  return result.output;
}

function defaultSlug(target: Target): string {
  return `${target.owner.toLowerCase()}-bot`;
}

/**
 * Creates or updates the ruleset of a file in `.github/rulesets`, found by its name, with `extraBypassActorList` added to the bypass actors of the file.
 */
function applyRuleset(
  path: string,
  extraBypassActorList: BypassActor[] = [],
): void {
  const ruleset = JSON.parse(readFileSync(path, "utf8")) as Ruleset;
  const input = JSON.stringify({
    ...ruleset,
    bypass_actors: [...ruleset.bypass_actors, ...extraBypassActorList],
  });
  const rulesetId = github([
    "api",
    "repos/{owner}/{repo}/rulesets?includes_parents=false",
    "--jq",
    `.[] | select(.name == "${ruleset.name}") | .id`,
  ]);
  if (rulesetId === "") {
    github(
      [
        "api",
        "--method",
        "POST",
        "repos/{owner}/{repo}/rulesets",
        "--input",
        "-",
        "--silent",
      ],
      input,
    );
    write(`Created the ${ruleset.name} ruleset from ${path}`);
    return;
  }
  github(
    [
      "api",
      "--method",
      "PUT",
      `repos/{owner}/{repo}/rulesets/${rulesetId}`,
      "--input",
      "-",
      "--silent",
    ],
    input,
  );
  write(`Applied ${path} to the ${ruleset.name} ruleset`);
}

/**
 * Turns on auto-merge, squash merges only and branch deletion on merge, a read-only workflow token that can't approve pull requests, Dependabot alerts and security updates, and GitHub Pages published by GitHub Actions.
 */
function applySettings(repository: Repository): void {
  const mergeSettingMap: Record<string, boolean> = {
    allow_auto_merge: true,
    allow_merge_commit: false,
    allow_rebase_merge: false,
    allow_squash_merge: true,
    delete_branch_on_merge: true,
  };
  const mergeChangeList = Object.entries(mergeSettingMap).filter(
    ([name, value]) => repository[name] !== value,
  );
  if (mergeChangeList.length > 0) {
    github([
      "api",
      "--method",
      "PATCH",
      "repos/{owner}/{repo}",
      "--silent",
      ...mergeChangeList.flatMap(([name, value]) => ["-F", `${name}=${value}`]),
    ]);
    write(
      `Set ${mergeChangeList.map(([name, value]) => `${name} to ${value}`).join(", ")}`,
    );
  }
  const workflowToken = JSON.parse(
    github(["api", "repos/{owner}/{repo}/actions/permissions/workflow"]),
  ) as {
    can_approve_pull_request_reviews: boolean;
    default_workflow_permissions: string;
  };
  if (
    workflowToken.default_workflow_permissions !== "read" ||
    workflowToken.can_approve_pull_request_reviews
  ) {
    const result = runGitHub([
      "api",
      "--method",
      "PUT",
      "repos/{owner}/{repo}/actions/permissions/workflow",
      "-f",
      "default_workflow_permissions=read",
      "-F",
      "can_approve_pull_request_reviews=false",
      "--silent",
    ]);
    if (result.ok) {
      write(
        "Made the default workflow token read-only, unable to approve pull requests",
      );
    } else {
      console.warn(
        `Workflow token unchanged, probably set by the organization: ${result.error}`,
      );
    }
  }
  // Skipped when already on: turning them on again wakes a paused Dependabot, even before `.github/dependabot.yml` reaches the default branch
  const securityUpdates = runGitHub([
    "api",
    "repos/{owner}/{repo}/automated-security-fixes",
    "--jq",
    ".enabled",
  ]);
  if (securityUpdates.output !== "true") {
    github([
      "api",
      "--method",
      "PUT",
      "repos/{owner}/{repo}/vulnerability-alerts",
      "--silent",
    ]);
    github([
      "api",
      "--method",
      "PUT",
      "repos/{owner}/{repo}/automated-security-fixes",
      "--silent",
    ]);
    write("Turned on Dependabot alerts and security updates");
  }
  const pages = runGitHub([
    "api",
    "repos/{owner}/{repo}/pages",
    "--jq",
    ".build_type",
  ]);
  if (pages.output !== "workflow") {
    const result = runGitHub([
      "api",
      "--method",
      pages.ok ? "PUT" : "POST",
      "repos/{owner}/{repo}/pages",
      "-f",
      "build_type=workflow",
      "--silent",
    ]);
    if (result.ok) {
      write('Turned on GitHub Pages, published by the "Publish demo" workflow');
    } else {
      console.warn(`GitHub Pages unchanged: ${result.error}`);
    }
  }
}

/**
 * Returns the bot's client identifier when it reaches the repository.
 */
function visibleClientId(target: Target): string | undefined {
  const value = target.isOrganization
    ? github([
        "api",
        "--paginate",
        "repos/{owner}/{repo}/actions/organization-variables",
        "--jq",
        `.variables[] | select(.name == "${CLIENT_ID_NAME}") | .value`,
      ])
    : runGitHub([
        "api",
        `repos/{owner}/{repo}/actions/variables/${CLIENT_ID_NAME}`,
        "--jq",
        ".value",
      ]).output;
  return value === "" ? undefined : value;
}

/**
 * Tells whether the bot's private key reaches the repository. For an organization, only the Actions copy can be checked without the `admin:org` scope: the Dependabot copy is stored with it.
 */
function privateKeyReaches(target: Target): boolean {
  if (target.isOrganization) {
    return github([
      "api",
      "--paginate",
      "repos/{owner}/{repo}/actions/organization-secrets",
      "--jq",
      ".secrets[].name",
    ])
      .split("\n")
      .includes(PRIVATE_KEY_NAME);
  }
  return ["actions", "dependabot"].every(
    (application) =>
      runGitHub([
        "api",
        `repos/{owner}/{repo}/${application}/secrets/${PRIVATE_KEY_NAME}`,
        "--silent",
      ]).ok,
  );
}

/**
 * Finds the `<owner>-bot` GitHub App of the owner.
 */
function findBot(target: Target): FoundBot | undefined {
  const slug = defaultSlug(target);
  const app = runGitHub([
    "api",
    `apps/${slug}`,
    "--jq",
    "[.owner.login, .client_id, .id] | @tsv",
  ]);
  const [owner, clientId, appId] = app.output.split("\t");
  if (
    app.ok &&
    owner?.toLowerCase() === target.owner.toLowerCase() &&
    clientId !== undefined &&
    appId !== undefined
  ) {
    return { appId: Number(appId), clientId, slug };
  }
  if (!target.isOrganization) {
    return undefined;
  }
  const installation = runGitHub([
    "api",
    "--paginate",
    `orgs/${target.owner}/installations`,
    "--jq",
    `.installations[] | select(.app_slug == "${slug}") | [.client_id, .app_id] | @tsv`,
  ]);
  const [installationClientId, installationAppId] =
    installation.output.split("\t");
  return installationClientId === undefined || installationAppId === undefined
    ? undefined
    : {
        appId: Number(installationAppId),
        clientId: installationClientId,
        slug,
      };
}

/**
 * Stores the client identifier as a variable and the private key as a secret, for both Actions and Dependabot (runs triggered by Dependabot only see Dependabot secrets). The key only goes through the standard input of the GitHub CLI.
 */
function storeBot(target: Target, clientId: string, privateKey: string): void {
  const scope = target.isOrganization
    ? ["--org", target.owner, "--visibility", "all"]
    : ["--repo", target.fullName];
  github(["variable", "set", CLIENT_ID_NAME, "--body", clientId, ...scope]);
  for (const application of ["actions", "dependabot"]) {
    github(
      ["secret", "set", PRIVATE_KEY_NAME, "--app", application, ...scope],
      privateKey,
    );
  }
}

function keyRecovery(target: Target, slug: string): string {
  const settings = target.isOrganization
    ? `https://github.com/organizations/${target.owner}/settings/apps/${slug}`
    : `https://github.com/settings/apps/${slug}`;
  return `Generate a private key at ${settings}, run \`npm run setup:github -- --private-key <file>\`, then delete the file.`;
}

/**
 * Prints the installation link when the bot isn't installed in the organization, or only on selected repositories.
 */
function reportInstallation(target: Target, bot: Bot): void {
  const selection = runGitHub([
    "api",
    "--paginate",
    `orgs/${target.owner}/installations`,
    "--jq",
    `.installations[] | select(.client_id == "${bot.clientId}") | .repository_selection`,
  ]);
  if (!selection.ok || selection.output === "all") {
    return;
  }
  write(
    selection.output === ""
      ? `Install ${bot.slug} on all repositories: https://github.com/apps/${bot.slug}/installations/new`
      : `${bot.slug} covers selected repositories only: make sure ${target.fullName} is one of them at https://github.com/organizations/${target.owner}/settings/installations`,
  );
}

function manifestPage(target: Target, address: string, state: string): string {
  const manifest = {
    default_permissions: {
      contents: "write",
      pull_requests: "write",
      workflows: "write",
    },
    description:
      "Merges Dependabot updates and opens Node updates, so that they start workflows, and creates release tags",
    // GitHub requires an address even for an inactive webhook
    hook_attributes: {
      active: false,
      url: `https://github.com/${target.owner}`,
    },
    name: `${target.owner}-bot`,
    public: false,
    redirect_url: `${address}/callback`,
    url: `https://github.com/${target.owner}`,
  };
  const action = target.isOrganization
    ? `https://github.com/organizations/${target.owner}/settings/apps/new`
    : "https://github.com/settings/apps/new";
  const value = JSON.stringify(manifest)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
  return `<!doctype html><title>Create ${target.owner}-bot</title><form action="${action}?state=${state}" method="post"><input type="hidden" name="manifest" value="${value}"></form><script>document.forms[0].submit()</script>`;
}

/**
 * Exchanges the code GitHub sends back once the app is created for its client identifier and private key.
 */
async function convertManifest(code: string): Promise<NewBot> {
  const response = await fetch(
    `https://api.github.com/app-manifests/${encodeURIComponent(code)}/conversions`,
    { headers: { Accept: "application/vnd.github+json" }, method: "POST" },
  );
  if (!response.ok) {
    throw new Error(
      `GitHub refused the app creation code (HTTP ${response.status}): ${await response.text()}`,
    );
  }
  const {
    client_id: clientId,
    pem: privateKey,
    slug,
  } = (await response.json()) as {
    client_id: string;
    pem: string;
    slug: string;
  };
  return { clientId, privateKey, slug };
}

function browserCommand(address: string): [string, string[]] {
  switch (process.platform) {
    case "darwin":
      return ["open", [address]];
    case "win32":
      return ["cmd", ["/c", "start", "", address]];
    default:
      return ["xdg-open", [address]];
  }
}

function openBrowser(address: string): void {
  const [command, argumentList] = browserCommand(address);
  spawn(command, argumentList, { detached: true, stdio: "ignore" })
    .on("error", () => undefined)
    .unref();
}

/**
 * Creates the `<owner>-bot` GitHub App from a manifest: a local page posts it to GitHub, where you confirm, and GitHub sends back a code exchanged for the app's client identifier and private key. The browser then goes to the app's installation page.
 */
function createBot(target: Target): Promise<NewBot> {
  const state = randomUUID();
  return new Promise((resolveBot, rejectBot) => {
    const server = createServer(function handleRequest(request, response) {
      const { port } = server.address() as AddressInfo;
      const address = `http://127.0.0.1:${port}`;
      const url = new URL(request.url ?? "/", address);
      if (url.pathname === "/") {
        response
          .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
          .end(manifestPage(target, address, state));
        return;
      }
      const code = url.searchParams.get("code");
      if (
        url.pathname !== "/callback" ||
        url.searchParams.get("state") !== state ||
        code == null
      ) {
        response.writeHead(400).end("Unexpected request");
        return;
      }
      convertManifest(code).then(
        (bot) => {
          response
            .writeHead(302, {
              Location: `https://github.com/apps/${bot.slug}/installations/new`,
            })
            .end();
          server.close();
          resolveBot(bot);
        },
        (error: unknown) => {
          response
            .writeHead(500)
            .end("Creating the app failed: see the terminal");
          server.close();
          rejectBot(
            new Error(
              `${errorMessage(error)}\nIf GitHub created the app: ${keyRecovery(target, defaultSlug(target))}`,
            ),
          );
        },
      );
    });
    server.on("error", rejectBot);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as AddressInfo;
      const address = `http://127.0.0.1:${port}`;
      write(
        `Create the ${target.owner}-bot GitHub App from ${address}, opening in your browser. Waiting for GitHub (Ctrl+C to cancel)`,
      );
      openBrowser(address);
    });
  });
}

/**
 * Makes the bot's client identifier and private key reach the repository: skipped when they already do, otherwise stores a given private key, or creates the `<owner>-bot` GitHub App.
 */
async function setUpBot(
  target: Target,
  privateKeyPath: string | undefined,
): Promise<void> {
  const clientId = visibleClientId(target);
  if (
    privateKeyPath === undefined &&
    clientId !== undefined &&
    privateKeyReaches(target)
  ) {
    write(
      `${CLIENT_ID_NAME} and ${PRIVATE_KEY_NAME} already reach ${target.fullName}`,
    );
    if (target.isOrganization) {
      reportInstallation(
        target,
        findBot(target) ?? { clientId, slug: defaultSlug(target) },
      );
    }
    return;
  }
  const bot =
    findBot(target) ??
    (clientId === undefined
      ? undefined
      : { clientId, slug: defaultSlug(target) });
  if (privateKeyPath === undefined && bot !== undefined) {
    throw new Error(
      `The ${bot.slug} GitHub App exists, but its private key doesn't reach ${target.fullName}. ${keyRecovery(target, bot.slug)}`,
    );
  }
  if (target.isOrganization) {
    const access = runGitHub([
      "api",
      `orgs/${target.owner}/actions/variables`,
      "--silent",
    ]);
    if (!access.ok) {
      throw new Error(
        `Storing the bot's organization variable and secrets needs more access:\n${access.error}\nThen run \`npm run setup:github\` again.`,
      );
    }
  }
  if (privateKeyPath !== undefined) {
    if (bot === undefined) {
      throw new Error(
        `No ${defaultSlug(target)} GitHub App found: run \`npm run setup:github\` without --private-key to create it.`,
      );
    }
    const path = resolve(process.env.INIT_CWD ?? process.cwd(), privateKeyPath);
    storeBot(target, bot.clientId, readFileSync(path, "utf8"));
    write(
      `Stored ${CLIENT_ID_NAME} and ${PRIVATE_KEY_NAME} of ${bot.slug}: delete ${path} now`,
    );
    if (target.isOrganization) {
      reportInstallation(target, bot);
    } else {
      write(
        `Make sure ${bot.slug} is installed on ${target.fullName}: https://github.com/apps/${bot.slug}/installations/new`,
      );
    }
    return;
  }
  const newBot = await createBot(target);
  try {
    storeBot(target, newBot.clientId, newBot.privateKey);
  } catch (error) {
    throw new Error(
      `${errorMessage(error)}\n${keyRecovery(target, newBot.slug)}`,
    );
  }
  write(
    `Created ${newBot.slug} and stored ${CLIENT_ID_NAME} and ${PRIVATE_KEY_NAME}: install it on all repositories in the page that just opened`,
  );
}

/**
 * Creates or updates the rulesets that the `<owner>-bot` GitHub App bypasses, from `.github/rulesets`. The app's identifier differs per owner, so it is added here rather than in the files. The `reviews` ruleset exempts the app, so that the updates it merges skip the approval while the `main` ruleset still requires their checks: auto-merge waits for the approval despite an `always` bypass, unlike with `exempt`, which skips every rule of the ruleset, hence a ruleset of its own. The `tags` ruleset lets the app always bypass it, so that the "Publish release" workflow creates and deletes `v*` tags with its token: unlike an exemption, each bypass leaves an audit entry.
 */
function applyBotRulesets(target: Target): void {
  const bot = findBot(target);
  if (bot === undefined) {
    throw new Error(
      `The reviews and tags rulesets name the ${defaultSlug(target)} GitHub App, which this account can't see: run \`npm run setup:github\` as an owner of ${target.owner}.`,
    );
  }
  const actor = { actor_id: bot.appId, actor_type: "Integration" };
  applyRuleset(REVIEWS_RULESET_PATH, [{ ...actor, bypass_mode: "exempt" }]);
  applyRuleset(TAGS_RULESET_PATH, [{ ...actor, bypass_mode: "always" }]);
}

/**
 * Sets up the GitHub repository of the current folder for automated dependency updates and releases: applies the `main` ruleset, then the repository settings, then makes the `<owner>-bot` GitHub App reach the repository, then applies the `reviews` and `tags` rulesets, which the app bypasses. The `main` ruleset comes before auto-merge: without a required check, `gh pr merge --auto` merges at once. Every step skips what is already in place, so it can run again at any time. `--private-key <file>` stores a private key generated on the app's settings page.
 */
async function setUpGitHub(): Promise<void> {
  const { values } = parseArgs({
    options: { "private-key": { type: "string" } },
  });
  const repository = JSON.parse(
    github(["api", "repos/{owner}/{repo}"]),
  ) as Repository;
  const target: Target = {
    fullName: repository.full_name,
    isOrganization: repository.owner.type === "Organization",
    owner: repository.owner.login,
  };
  write(`Setting up ${target.fullName}`);
  if (repository.permissions?.admin !== true) {
    throw new Error(`Setting up ${target.fullName} needs admin access to it.`);
  }
  applyRuleset(MAIN_RULESET_PATH);
  applySettings(repository);
  await setUpBot(target, values["private-key"]);
  applyBotRulesets(target);
}

try {
  await setUpGitHub();
} catch (error) {
  console.error(errorMessage(error));
  process.exitCode = 1;
}
