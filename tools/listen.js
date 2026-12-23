// Nobody can hear on a cloud machine, so this draws a sound: loudness and pitch over time. Clipping, silence and a hum that goes on can be seen.
//   node tools/listen.js out.png "<js with sfx = js/engine/sfx.js, voice = js/engine/voice.js, core = js/core.js>;;<another sound>" [seconds each]
// Prints the loudest moment (1 = as loud as it gets), the average loudness and when the sound is over.
const { serve, launch, room } = require("./lib.js"), fs = require("fs"), os = require("os"), path = require("path"), { execFileSync } = require("child_process"), [,, out, list, secs = "3"] = process.argv;
(async () => {
  const s = await serve(), b = await launch(room()), p = await (await b.newContext({ viewport: { width: 412, height: 915 }, permissions: ["camera"] })).newPage(); p.on("pageerror", (e) => console.log("ERR", String(e.stack || e).slice(0, 300)));
  await p.addInitScript(() => { window.__demo = true; }); await p.goto(s.url + "?u=1"); await p.waitForSelector("[data-go]"); await p.mouse.click(200, 400); const files = [];
  for (const [i, code] of list.split(";;").entries()) {
    const r = await p.evaluate(async ([code, secs]) => {
      const core = await import("./js/core.js"), sfx = await import("./js/engine/sfx.js"), voice = await import("./js/engine/voice.js"), c = core.audio(); await c.resume(); const rec = c.createScriptProcessor(1024, 1, 1), parts = []; let on = true; rec.onaudioprocess = (e) => { if (on) parts.push(new Float32Array(e.inputBuffer.getChannelData(0))); }; core.out().connect(rec); rec.connect(c.destination);
      await new Promise((k) => setTimeout(k, 120)); await (0, eval)(`(async (sfx, voice, core) => { ${code} })`)(sfx, voice, core); await new Promise((k) => setTimeout(k, secs * 1000)); on = false; core.out().disconnect(rec); const n = parts.length * 1024, a = new Int16Array(n); let top = 0, sum = 0, last = 0; parts.forEach((q, j) => q.forEach((v, k) => { const w = Math.abs(v); top = Math.max(top, w); sum += v * v; if (w > 0.004) last = j * 1024 + k; a[j * 1024 + k] = Math.max(-1, Math.min(1, v)) * 32767; }));
      const u = new Uint8Array(a.buffer); let t = ""; for (let k = 0; k < u.length; k += 32768) t += String.fromCharCode(...u.subarray(k, k + 32768)); return { rate: c.sampleRate, top, rms: Math.sqrt(sum / n), end: last / c.sampleRate, b64: btoa(t) };
    }, [code, +secs]);
    console.log(`${code.slice(0, 60)}: loudest ${r.top.toFixed(2)}, average ${r.rms.toFixed(3)}, over after ${r.end.toFixed(2)} s`); const f = path.join(os.tmpdir(), `listen_${process.pid}_${i}`); fs.writeFileSync(f + ".raw", Buffer.from(r.b64, "base64"));
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "s16le", "-ar", String(r.rate), "-ac", "1", "-i", f + ".raw", "-filter_complex", "asplit[a][b];[a]showspectrumpic=s=700x220:legend=0:scale=log:fscale=log[x];[b]showwavespic=s=700x90:colors=white[y];[x][y]vstack", "-frames:v", "1", f + ".png"]); fs.unlinkSync(f + ".raw"); files.push(f + ".png");
  }
  await b.close(); s.close(); const rows = Math.ceil(files.length / 2); execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...files.flatMap((f) => ["-i", f]), ...(files.length > 1 ? ["-filter_complex", `xstack=inputs=${files.length}:fill=0x333333:layout=${files.map((_, i) => `${(i % 2) * 710}_${Math.floor(i / 2) * 320}`).join("|")}`] : []), "-frames:v", "1", out]); files.forEach((f) => fs.unlinkSync(f)); void rows;
})().catch((e) => { console.log("FAILED", e.message); process.exit(1); });
