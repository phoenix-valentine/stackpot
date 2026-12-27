// tiny Chrome driver: headless Chrome over its debugging port, no packages
const { spawn } = require('child_process'); const fs = require('fs'), os = require('os'), path = require('path');
exports.open = async function (file, w, h, scale) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-'));
  const p = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--mute-audio', '--use-angle=metal', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--no-first-run', '--allow-file-access-from-files', '--hide-scrollbars', '--force-device-scale-factor=' + (scale || 1), `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let port; for (let i = 0; i < 100 && !port; i++) { await new Promise(r => setTimeout(r, 100)); try { port = fs.readFileSync(dir + '/DevToolsActivePort', 'utf8').split('\n')[0]; } catch (e) {} }
  const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type === 'page');
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = {}; const logs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const f = wait[d.id]; delete wait[d.id]; f(d); } else if (d.method === 'Runtime.exceptionThrown') logs.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
  const send = (method, params) => new Promise((r, j) => { wait[++id] = d => d.error ? j(new Error(method + ': ' + d.error.message)) : r(d.result); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale || 1, mobile: false });
  const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const goto = async u => { await send('Page.navigate', { url: u }); await new Promise(r => setTimeout(r, 2500)); };
  const shot = async (f, o) => { const r = await send('Page.captureScreenshot', Object.assign({ format: 'png' }, o)); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); };
  await goto(file);
  return { send, ev, goto, shot, logs, close: () => { ws.close(); p.kill(); } };
};
