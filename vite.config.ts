/// <reference types="vitest/config" />
import { resolve } from "node:path";

import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { defaultClientConditions, defineConfig } from "vite";
import moduleList from "vite-plugin-module-list";

export default defineConfig(({ mode }) => ({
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
  define: {
    "import.meta.env.SERVER_URL": JSON.stringify(process.env.SERVER_URL ?? ""),
  },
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
  ],
  publicDir: resolve("src/public"),
  resolve: {
    conditions: [...defaultClientConditions, mode],
  },
  root: "src/client",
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
}));
