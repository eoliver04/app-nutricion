// Tras `expo export --platform web`, cada ruta sale como `ruta.html`. Un
// hosting estático sin reglas de reescritura responde 404 a `/ruta` (al
// recargar o abrir un enlace directo). Este script copia cada `ruta.html` a
// `ruta/index.html`, que cualquier hosting estático sirve en `/ruta`.
import { cpSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const outDir = process.argv[2] ?? "dist";
// Carpetas de recursos: dentro no hay páginas.
const SKIP_DIRS = new Set(["_expo", "assets"]);

let copied = 0;
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path);
      continue;
    }
    if (!entry.name.endsWith(".html") || entry.name === "index.html") continue;
    const target = join(dir, entry.name.slice(0, -".html".length));
    mkdirSync(target, { recursive: true });
    cpSync(path, join(target, "index.html"));
    copied++;
  }
}

walk(outDir);
console.log(`web-clean-urls: ${copied} rutas copiadas a <ruta>/index.html en ${outDir}`);
