#!/usr/bin/env node
// Makes the finished app: dist/app-<name>.js (all code and looks in one file) and the packs with pictures, sounds and models, and writes the name of the new file into index.html.
// Names come from the content, so phones only fetch what has changed. tools/release.sh runs it.
//   node tools/build.mjs            build
//   node tools/build.mjs --check    is dist/ up to date?
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import crypto from "node:crypto"; import { execFileSync } from "node:child_process"; import { createRequire } from "node:module";
const ROOT = path.resolve(import.meta.dirname, ".."), DIST = path.join(ROOT, "dist"), HOME = path.join(os.homedir(), ".cache", "shahzad-build"), read = (f) => fs.readFileSync(path.join(ROOT, f)), VERSION = "0.28.2";
if (!fs.existsSync(path.join(HOME, "node_modules/esbuild"))) { fs.mkdirSync(HOME, { recursive: true }); fs.writeFileSync(path.join(HOME, "package.json"), "{}"); execFileSync("npm", ["i", "--no-audit", "--no-fund", "esbuild@" + VERSION], { cwd: HOME, stdio: "ignore" }); }
const esbuild = createRequire(path.join(HOME, "x.js"))("esbuild"), hash = (b) => crypto.createHash("sha256").update(b).digest("hex").slice(0, 10);

// Which file lies in which pack. The first line that fits wins. m1- is for weak phones (light models), m2- for the others (js/main.js leaves the other ones out). The order is the order in which they come to the phone.
const PACKS = [
  ["home", /^(tiles|fonts|ui|level|hand)\/|^hand3d\/skin|^things\/gift|^voice\/(wah|gino)/], ["tracker", /^model\//],
  ["phal", /^khel\/phal|^voice\/phal/], ["carrom", /^khel\/(carrom|goti)|^voice\/carrom/], ["cricket", /^khel\/(cric|maidan)|^voice\/cricket/], ["aam", /^khel\/aam/], ["ball", /^khel\/ball|^voice\/ball/],
  ["patang", /^khel\/(din|patang)|^voice\/patang/], ["patang2", /^khel\/(shaam|raat)/], ["patthar", /^voice\/patthar/], ["rail", /^voice\/rail/], ["jodo", /^voice\/jodo/], ["matka", /^voice\/matka/], ["gubbare", /^voice\/shabd/], ["likho", /^letters|^voice\/(abc|hindi|ginti|naam)/], ["things", /^things\//],
  ["sajao", /^khel\/(n_|haath)/], ["mehndi", /^khel\/m_/], ["robot", /^robot\//],
];
const walk = (d) => fs.readdirSync(path.join(ROOT, "assets", d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : path.join(d, e.name)));
const files = walk("").filter((f) => !/\.txt$/.test(f)).sort(), packs = new Map(); let lost = [];
for (const f of files) { const m = f.match(/^(?:jodo|hand3d)\/(.+?)(_s)?\.bin$/), p = m ? (m[2] ? "m1-" : "m2-") + m[1] : PACKS.find(([, r]) => r.test(f))?.[0]; if (!p) lost.push(f); else { if (!packs.has(p)) packs.set(p, []); packs.get(p).push(f); } }
if (lost.length) { console.error("No pack for: " + lost.join(", ") + ". Add a line to PACKS."); process.exit(1); }
const order = [...packs.keys()].sort((a, b) => { const k = (n) => { const i = PACKS.findIndex(([m]) => m === n); return /^m\d-hand$/.test(n) ? 0.5 : i < 0 ? 4.5 : i; }; return k(a) - k(b); }), FILES = {}, want = new Map();
// A big pack comes in several parts: a game that somebody opens meanwhile has to wait until the part is there that is on its way.
for (const n of order) {
  const parts = [[]]; let full = 0; for (const f of packs.get(n)) { const b = read("assets/" + f); if (full && full + b.length > 600e3 && n !== "home") { parts.push([]); full = 0; } parts.at(-1).push([f, b]); full += b.length; }
  parts.forEach((list, i) => { const all = Buffer.concat(list.map((q) => q[1])), name = `${n}${i ? "." + (i + 1) : ""}-${hash(all)}.pack`; let at = 0; want.set(name, all); for (const [f, b] of list) { FILES[f] = [name, at, b.length]; at += b.length; } });
}

const css = ["app", "home", "hud", "levels"].map((n) => read(`css/${n}.css`).toString()).join("\n"), small = (await esbuild.transform(css, { loader: "css", minify: true, target: "chrome89" })).code, worker = (await esbuild.transform(read("js/track-worker.js").toString(), { minify: true, target: "chrome89", format: "esm" })).code;
const out = await esbuild.build({ entryPoints: [path.join(ROOT, "js/main.js")], bundle: true, format: "esm", minify: true, target: "chrome89", write: false, legalComments: "none", charset: "utf8", logLevel: "error", plugins: [{ name: "app", setup(b) {
  b.onLoad({ filter: /\/js\/files\.js$/ }, () => ({ contents: `export const FILES = ${JSON.stringify(FILES)}, TEXTS = ${JSON.stringify({ css: small, "js/track-worker.js": worker })};` }));
  // three.js lies on the phone. It is only fetched when the robot opens (js/main.js), so here it is taken from where main.js has put it.
  b.onResolve({ filter: /^three$/ }, (a) => (a.kind === "dynamic-import" ? { path: "three", external: true } : { path: "three", namespace: "kept" })); b.onLoad({ filter: /.*/, namespace: "kept" }, () => ({ contents: "module.exports = window.__three;", loader: "js" }));
} }] });
const code = Buffer.from(out.outputFiles[0].text.trimEnd() + "\n/*shahzad*/\n"), app = `app-${hash(code)}.js`; want.set(app, code);
const page = read("index.html").toString(), next = page.replace(/const APP = "[^"]*"/, `const APP = "${app}"`);
if (process.argv.includes("--check")) { const bad = [...want].filter(([n, b]) => !fs.existsSync(path.join(DIST, n)) || !fs.readFileSync(path.join(DIST, n)).equals(b)).map(([n]) => n); if (bad.length || page !== next) { console.error("dist/ is old. Run: node tools/build.mjs"); process.exit(1); } console.log("dist/ is up to date."); process.exit(0); }
fs.mkdirSync(DIST, { recursive: true }); for (const [n, b] of want) if (!fs.existsSync(path.join(DIST, n))) fs.writeFileSync(path.join(DIST, n), b);
// The files of the version that is live now stay for one more release: a phone may be in the middle of loading it. dist/old.json says which. They come from main, because there may have been several builds since.
const oldFile = path.join(DIST, "old.json"), git = (...a) => execFileSync("git", a, { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1e8 }), now = [...want.keys()].sort(), noted = (f) => { try { return JSON.parse(f()); } catch { return { now: [], last: [] }; } };
const here = noted(() => fs.readFileSync(oldFile)), live = noted(() => git("show", "origin/main:dist/old.json")), last = live.now.length && String(live.now) !== String(now) ? live.now : String(here.now) !== String(now) ? here.now : here.last, note = JSON.stringify({ now, last }); if (JSON.stringify(here) !== note) fs.writeFileSync(oldFile, note);
for (const f of last) if (!fs.existsSync(path.join(DIST, f))) try { fs.writeFileSync(path.join(DIST, f), git("show", "origin/main:dist/" + f)); } catch {}
const keep = new Set([...now, ...last, "old.json"]); for (const f of fs.readdirSync(DIST)) if (!keep.has(f)) fs.unlinkSync(path.join(DIST, f));
if (page !== next) fs.writeFileSync(path.join(ROOT, "index.html"), next);
const kb = (n) => Math.round(n / 1024) + " KB"; console.log(`${app} ${kb(code.length)}, ${want.size - 1} packs, ${kb([...want.values()].reduce((a, b) => a + b.length, 0) - code.length)}`); if (process.argv.includes("--list")) for (const [n, b] of want) console.log("  " + n.padEnd(34) + kb(b.length));
