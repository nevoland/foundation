import { spawn } from "node:child_process";
import { watch } from "node:fs";
import { readdir } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";

const SERVER_DIRECTORY = resolve(process.cwd(), "src/server");
const SERVER_ENTRYPOINT = resolve(SERVER_DIRECTORY, "main.ts");
const WATCHED_EXTENSION_LIST = [".js", ".ts"];
const WATCH_DEBOUNCE_MS = 100;
const FORCE_KILL_AFTER_MS = 2_000;

const directoryWatcherMap = new Map();
let childProcess;
let restartTimer;
let isRestarting = false;
let forceKillTimer;

async function readDirectoryList(directory) {
  const directoryList = [directory];
  const entryList = await readdir(directory, { withFileTypes: true });

  for (const entry of entryList) {
    if (!entry.isDirectory()) {
      continue;
    }

    directoryList.push(
      ...(await readDirectoryList(resolve(directory, entry.name))),
    );
  }

  return directoryList;
}

async function refreshDirectoryWatcherMap() {
  const directoryList = await readDirectoryList(SERVER_DIRECTORY);

  for (const [directory, watcher] of directoryWatcherMap) {
    if (directoryList.includes(directory)) {
      continue;
    }

    watcher.close();
    directoryWatcherMap.delete(directory);
  }

  for (const directory of directoryList) {
    if (directoryWatcherMap.has(directory)) {
      continue;
    }

    const watcher = watch(directory, (eventType, fileName) => {
      if (!fileName) {
        return;
      }

      const filePath = resolve(directory, fileName.toString());
      const extension = extname(filePath);

      if (eventType === "rename" && dirname(filePath) === directory) {
        void refreshDirectoryWatcherMap();
      }

      if (!WATCHED_EXTENSION_LIST.includes(extension)) {
        return;
      }

      scheduleRestart();
    });

    directoryWatcherMap.set(directory, watcher);
  }
}

function spawnServer() {
  childProcess = spawn(
    process.execPath,
    [
      "--env-file=.env",
      "--env-file-if-exists=.env.local",
      "--experimental-strip-types",
      "--disable-warning=ExperimentalWarning",
      SERVER_ENTRYPOINT,
    ],
    { stdio: "inherit" },
  );

  childProcess.once("exit", () => {
    if (!isRestarting) {
      childProcess = undefined;
    }
  });
}

function killServer() {
  if (!childProcess || childProcess.killed) {
    return;
  }

  childProcess.kill("SIGTERM");
  forceKillTimer = setTimeout(() => {
    if (childProcess && !childProcess.killed) {
      childProcess.kill("SIGKILL");
    }
  }, FORCE_KILL_AFTER_MS);
}

function scheduleRestart() {
  clearTimeout(restartTimer);
  restartTimer = setTimeout(() => {
    if (!childProcess) {
      spawnServer();
      return;
    }

    isRestarting = true;
    childProcess.once("exit", () => {
      clearTimeout(forceKillTimer);
      isRestarting = false;
      spawnServer();
    });
    killServer();
  }, WATCH_DEBOUNCE_MS);
}

function shutdown() {
  clearTimeout(restartTimer);
  clearTimeout(forceKillTimer);

  for (const watcher of directoryWatcherMap.values()) {
    watcher.close();
  }

  directoryWatcherMap.clear();
  killServer();
  process.exit(0);
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, shutdown);
}

await refreshDirectoryWatcherMap();
spawnServer();
