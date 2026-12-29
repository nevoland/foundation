/** @type {import('typedoc').TypeDocOptions} */
module.exports = {
  entryPoints: ["lib/main.ts"],
  excludeExternals: true,
  excludeInternal: false,
  excludeNotDocumented: false,
  excludeReferences: false,
  readme: "none",
  tsconfig: "./tsconfig.package.json",
};
