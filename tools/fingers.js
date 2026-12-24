// What does the tracker see in still pictures of hands (tools/art/hand_views.py makes them), and does js/engine/signs.js read it right?
// node tools/fingers.js points.json pictures...        writes the tracker's points of every picture, and prints which pictures are read wrong. Without pictures it reads the file again. A name starts with its pose: v_back_0_38.png
const { serve, launch } = require("./lib.js"), fs = require("fs"), path = require("path"), [,, out, ...pics] = process.argv;
// thumb, then the four fingers: which ones are stretched out in a pose
const OUT = { fist: "00000", fist_lose: "00000", thumb: "10000", one: "01000", gun2: "11000", v: "01100", v_lazy: "01100", two: "01100", gun3: "11100", three: "01110", four: "01111", open: "11111", open_shut: "11111", five: "11111" };
function report(all, straight) {
  let n = 0, ok = 0; const bad = []; for (const k in all) { const w = OUT[k.replace(/_(back|palm)_.*/, "")]; if (!w || !all[k]) continue; const s = [...straight(all[k].p, all[k].w)], seen = s.map((v) => +(v > 0.5)).join(""); n++; if (seen === w.slice(1)) ok++; else bad.push(`  ${k}: ${seen} instead of ${w.slice(1)} (${s.map((v) => v.toFixed(2)).join(" ")})`); }
  console.log(Object.keys(all).length, "pictures, no hand found in", Object.values(all).filter((q) => !q).length); console.log("the four fingers are right in", ok, "of", n); console.log(bad.join("\n"));
}
(async () => {
  if (!pics.length) return report(JSON.parse(fs.readFileSync(out)), (await import(path.join(__dirname, "../js/engine/signs.js"))).straight);
  const s = await serve(), all = {}, names = pics.map((f) => path.basename(f, ".png"));
  const half = async (list) => { const b = await launch(), p = await b.newPage(); await p.goto(s.url + "gallery.html"); await p.evaluate(async () => { const v = await import("/vendor/mediapipe/vision_bundle.mjs"), f = await v.FilesetResolver.forVisionTasks("/vendor/mediapipe/wasm"); window.T = await v.HandLandmarker.createFromOptions(f, { baseOptions: { modelAssetPath: "/hand_landmarker.task", delegate: "CPU" }, runningMode: "IMAGE", numHands: 1, minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.4 }); });
    for (const f of list) all[path.basename(f, ".png")] = await p.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const r = window.T.detect(i), a = r.landmarks[0], w = r.worldLandmarks[0]; return a ? { p: a.map((q) => [+(q.x * i.width).toFixed(1), +(q.y * i.height).toFixed(1)]), w: w.map((q) => [+q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4)]), side: r.handedness[0][0].categoryName } : null; }, "data:image/png;base64," + fs.readFileSync(f).toString("base64")); await b.close(); };
  await Promise.all([half(pics.filter((_, i) => i % 2)), half(pics.filter((_, i) => !(i % 2)))]); s.close(); fs.writeFileSync(out, JSON.stringify(Object.fromEntries(names.map((n) => [n, all[n]])))); report(all, (await import(path.join(__dirname, "../js/engine/signs.js"))).straight);
})().catch((e) => { console.log("FAILED", e.message.slice(0, 600)); process.exit(1); });
