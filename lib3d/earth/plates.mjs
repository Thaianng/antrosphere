// Render linear-HDR Earth plates (.hdr) from a job list: node plates.mjs jobs.json
// jobs.json: [{out, W, H, mode:'persp'|'equi', O, FW, RT, UP, F, SUN, region?}, ...]; existing outputs are skipped (one region per list).
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const jobs = JSON.parse(readFileSync(process.argv[2], "utf8")).filter((j) => !existsSync(j.out));
if (!jobs.length) { console.log("plates: nothing to do"); process.exit(0); }
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe", PORT = 9361;
const profile = mkdtempSync(join(tmpdir(), "plate-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--use-angle=d3d11", "--enable-webgl", "--ignore-gpu-blocklist", "--allow-file-access-from-files", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 80 && !target; i++) { await sleep(250); try { target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json(); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw Error(JSON.stringify(r.result.exceptionDetails).slice(0, 800)); return r.result?.result?.value; };
try {
  await send("Page.enable"); await send("Runtime.enable");
  await send("Page.navigate", { url: pathToFileURL(join(HERE, "plate.html")).href + "?region=" + (jobs[0].region || "gulf") });
  for (let i = 0; i < 40 && !(await evalJs("typeof window.READY==='object'").catch(() => false)); i++) await sleep(250);
  await evalJs("window.READY.then(()=>true)");
  const t0 = Date.now();
  for (const [k, j] of jobs.entries()) {
    const b64 = await evalJs(`renderPlate(${JSON.stringify(j)})`);
    mkdirSync(dirname(j.out), { recursive: true });
    writeFileSync(j.out + ".part", Buffer.from(b64, "base64")); renameSync(j.out + ".part", j.out);
    if (k % 24 === 0 || k === jobs.length - 1) console.log(`plate ${k + 1}/${jobs.length} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { ws.close(); chrome.kill(); }
