import path from "node:path";
import { build } from "esbuild";
import { build as buildClient } from "vite";

async function main() {
  console.log("1/2 — Construction de l'interface (Vite)…");

  await buildClient({
    configFile: path.resolve("vite.config.ts"),
  });

  console.log("2/2 — Compilation du serveur (esbuild)…");

  await build({
    entryPoints: [path.resolve("server/index.ts")],
    outfile: path.resolve("dist/index.cjs"),
    bundle: true,
    platform: "node",
    target: "node20",
    format: "cjs",
    sourcemap: false,
    minify: false,
    packages: "external",
    alias: {
      "@shared": path.resolve("shared"),
    },
  });

  console.log("Construction terminée.");
  console.log("Interface : dist/public");
  console.log("Serveur : dist/index.cjs");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
