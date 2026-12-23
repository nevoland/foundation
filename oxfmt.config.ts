import { defineConfig } from "oxfmt";

export default defineConfig({
  ignorePatterns: [
    ".cache/",
    ".nova/",
    ".vscode/",
    ".zed/",
    "dist/",
    // part:publish
    "doc/",
    // /part:publish
    "node_modules/",
    // part:client
    "public/",
    "vite/",
    // /part:client
  ],
  printWidth: 80,
  sortImports: {},
  sortPackageJson: false,
  // part:client
  sortTailwindcss: {
    functions: ["clsx"],
    stylesheet: "./src/client/main.css",
  },
  // /part:client
});
