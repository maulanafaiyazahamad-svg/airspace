// Lets Node load the app's modules the way the page does: "three", "/js/...", and the page's own address.
import { registerHooks } from "node:module"; import path from "node:path"; import { pathToFileURL, fileURLToPath } from "node:url";
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), HOME = pathToFileURL(ROOT + "/").href;
export const page = { base: "http://127.0.0.1/" };
const mine = (s) => s.startsWith(HOME + "js/") || s.startsWith(HOME + "vendor/") || s.startsWith(HOME + "dist/");
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "three") return { url: HOME + "vendor/three/three.module.min.js", format: "module", shortCircuit: true };
    if (spec.startsWith(page.base)) spec = HOME + spec.slice(page.base.length); else if (/^\/(js|vendor)\//.test(spec)) spec = HOME + spec.slice(1); else if (spec.startsWith("file:///js/")) spec = HOME + spec.slice(8);
    const r = next(spec, ctx); return mine(r.url) ? { ...r, format: "module" } : r;
  },
  load(url, ctx, next) { return next(url, mine(url) ? { ...ctx, format: "module" } : ctx); },
});
