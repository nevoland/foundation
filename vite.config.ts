/// <reference types="vitest/config" />
import { resolve } from "node:path";

// part:client
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
// /part:client
import {
  // part:client
  defaultClientConditions,
  // /part:client
  defineConfig,
} from "vite";
import moduleList from "vite-plugin-module-list";

export default defineConfig(
  (
    // part:client
    { mode },
    // /part:client
  ) => ({
    // part:client
    base: "/",
    build: {
      emptyOutDir: true,
      outDir: resolve("public"),
      reportCompressedSize: false,
      rollupOptions: {
        output: {
          assetFileNames: "[hash].[ext]",
          chunkFileNames: "[hash].js",
          entryFileNames: "[hash].js",
        },
      },
      sourcemap: true,
    },
    clearScreen: false,
    // part:server
    define: {
      "import.meta.env.SERVER_URL": JSON.stringify(
        process.env.SERVER_URL ?? "",
      ),
    },
    // /part:server
    // /part:client
    plugins: [
      moduleList({
        mode: {
          extension: "js",
          language: "ts",
          type: true,
        },
        outputPath: resolve("lib/types.ts"),
        rootPath: resolve("lib/types"),
      }),
      moduleList({
        mode: {
          extension: "js",
          language: "ts",
        },
        outputPath: resolve("lib/tools.ts"),
        rootPath: resolve("lib/tools"),
      }),
      // part:client
      moduleList({
        mode: {
          extension: "js",
          language: "ts",
        },
        outputPath: resolve("src/client/components.ts"),
        rootPath: resolve("src/client/components"),
      }),
      moduleList({
        mode: {
          extension: "js",
          language: "ts",
        },
        outputPath: resolve("src/client/tools.ts"),
        rootPath: resolve("src/client/tools"),
      }),
      preact(),
      tailwindcss(),
      // /part:client
    ],
    // part:client
    publicDir: resolve("src/public"),
    resolve: {
      conditions: [...defaultClientConditions, mode],
    },
    root: "src/client",
    // /part:client
    test: {
      coverage: {
        include: ["{lib,src}/**/*.{js,ts,tsx}"],
        reporter: ["text"],
        thresholds: {
          // Raised by `npm test` whenever coverage improves, toward a goal of 80%
          autoUpdate: true,
          branches: 0,
          functions: 4.16,
          lines: 0.9,
          statements: 0.89,
        },
      },
    },
  }),
);
