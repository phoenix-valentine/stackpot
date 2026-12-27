// node capture.js <project> <shot,shot,...>   records shots of the real game, frame by frame, with its real sound
const { open } = require('./cdp.js'), http = require('http'), fs = require('fs');
const P = process.argv[2], want = process.argv[3].split(',');
let html = fs.readFileSync(P + '/index.html', 'utf8');
const sub = (a, b) => { if (html.split(a).length !== 2) throw new Error('patch x' + (html.split(a).length - 1) + ': ' + a); html = html.replace(a, () => b); };
// recording only: a longer silent sound engine, and nothing unhooked before it is rendered. The game itself is not changed.
sub('oc = offlineCtx(1, 1);', 'oc = offlineCtx(1, window.__capSec || 1); window.__oc = oc;');
sub("if (inst.end + 0.1 <= t) { try { inst.out.disconnect(); } catch (err) { /* already gone */ } continue; }", "if (inst.end + 0.1 <= t) { continue; }");
const T = (m, s) => m * 60 + s;
// cam: [focus, zoom at start, zoom at end, x offset, y offset (px of the full picture)]; focus: 'wide' | 'player' | 'tree' | 'stand' | 'cat:N' | [x,y] in yard units
const SHOTS = {
  open:   { at: T(10, 38.3), d: 5, cam: [[6.4, 4.2], 1.35, 1.0] },
  spin:   { at: T(2, 14.6), d: 5, cam: ['tree', 2.0, 1.75, 0, 30] },
  stack:  { at: T(5, 53.2), d: 6, cam: ['player', 1.75, 1.75, 0, -90] },
  stack2: { at: T(7, 37.0), d: 6, cam: ['player', 1.6, 1.6, 0, -100] },
  sell:   { at: T(7, 45.5), d: 5.5, cam: ['stand', 2.0, 1.85, 40, 0] },
  up1:    { at: T(5, 39.6), d: 2.6, cam: ['player', 2.1, 2.1, 0, -40] },
  up2:    { at: T(2, 31.4), d: 2.6, cam: ['tree', 1.7, 1.7, -80, 40] },
  up3:    { at: T(8, 9.3), d: 2.6, cam: ['stand', 1.9, 1.9, -60, 0] },
  up4:    { at: T(9, 6.2), d: 2.6, cam: ['tree', 1.6, 1.6, -80, 60] },
  catA:   { at: T(7, 0), d: 4, cam: ['cat:0', 2.1, 2.1, 0, -90] },
  catB:   { at: T(5, 30), d: 4, cam: ['lever', 2.2, 2.0, -110, 0] },
  catC:   { at: T(7, 50), d: 4, cam: ['cashier', 2.2, 2.0, -100, -40] },
  from:   { at: 9.0, d: 4.5, cam: ['wide', 1, 1] },
  to:     { at: T(9, 36.5), d: 6, cam: ['wide', 1, 1] },
  finale: { at: T(10, 35.4), d: 11, cam: ['wide', 1.25, 1.0, 0, -120] },
  phone:  { at: T(9, 36.5), d: 5, cam: ['wide', 1, 1], w: 390, h: 844, out: [780, 1688], ua: true }
};
[1037, 1111, 1222, 1333, 1444, 77, 123, 512, 888].forEach((seed, i) => { SHOTS['bot' + i] = { seed, at: 20 + i * 62, d: 5, speed: 6, cam: ['wide', 1, 1], w: 1280, h: 720, scale: 1, out: [640, 360], mute: true }; });
const srv = http.createServer((q, r) => {
  if (q.method === 'POST') { const b = []; q.on('data', c => b.push(c)); q.on('end', () => { const f = 'shots' + decodeURIComponent(q.url); fs.mkdirSync(require('path').dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.concat(b)); r.end('ok'); }); return; }
  r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html);
}).listen(0, '127.0.0.1');
async function shoot(name) {
  const s = SHOTS[name], w = s.w || 1920, h = s.h || 1080, out = s.out || [1920, 1080], port = srv.address().port, t0 = Date.now();
  fs.rmSync('shots/' + name, { recursive: true, force: true });
  const c = await open(`http://127.0.0.1:${port}/?seed=${s.seed || 1037}&bot=1`, w, h, s.scale || 2);
  const r = await c.ev(`(async () => {
    const S = ${JSON.stringify(s)}, G = __game, F = G.fts, V = F.View, W = ${w}, H = ${h}, OW = ${out[0]}, OH = ${out[1]}, sp = S.speed || 1;
    G.setSpeed(1e-9);
    const wide = S.cam[0] === 'wide' && S.cam[1] === 1; if (!wide) F.Hud.drawScreen = () => {};
    const pre = Math.min(2.5, S.at); if (S.at - pre > 0) G.advance(S.at - pre); G.frame(pre);
    window.__capSec = S.d / 1 + 1.5; if (!S.mute) { F.Audio.dryRun(true); F.Audio.dryRunStep(0.25); }
    const cv = document.querySelector('canvas'), o = document.createElement('canvas'); o.width = OW; o.height = OH; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high';
    const role = r => G.state.cats.find(k => k.role === r), L = F.CONFIG.layout;
    const at = () => { const f = S.cam[0], st = G.state; if (Array.isArray(f)) return f; if (f === 'wide') return null; if (f === 'player') return [st.player.x, st.player.y];
      if (f === 'tree') return [6.4, 3.0]; if (f === 'stand') return [5.9, 10.9]; if (f.startsWith('cat:')) { const k = st.cats.filter(k => k.role === 'hauler')[+f.slice(4)] || st.player; return [k.x, k.y]; } const k = role(f) || st.player; return [k.x, k.y]; };
    let px = null, py = null; const N = Math.round(S.d * 60), jobs = [];
    for (let i = 0; i < N; i++) {
      G.frame(sp / 60); if (!S.mute) F.Audio.dryRunStep(1 / 60);
      const e = i / N, k = e * e * (3 - 2 * e), z = S.cam[1] + (S.cam[2] - S.cam[1]) * k, p = at(), vw = W / z, vh = H / z;
      let gx = p ? V.sx(p[0]) + (S.cam[3] || 0) : W / 2 + (S.cam[3] || 0), gy = p ? V.sy(p[1], 0) + (S.cam[4] || 0) : H / 2 + (S.cam[4] || 0);
      if (px === null) { px = gx; py = gy; } px += (gx - px) * 0.09; py += (gy - py) * 0.09;
      const cx = Math.max(vw / 2, Math.min(W - vw / 2, px)), cy = Math.max(vh / 2, Math.min(H - vh / 2, py)), D = cv.width / W;
      x.drawImage(cv, (cx - vw / 2) * D, (cy - vh / 2) * D, vw * D, vh * D, 0, 0, OW, OH);
      const b = await new Promise(r => o.toBlob(r, 'image/jpeg', 0.94)); jobs.push(fetch('/${name}/' + String(i).padStart(4, '0') + '.jpg', { method: 'POST', body: b })); if (jobs.length > 8) await jobs.shift();
    }
    await Promise.all(jobs); let snd = null;
    if (!S.mute) { snd = F.Audio.dryRun(false); const buf = await __oc.startRendering(); await fetch('/${name}/sound.f32', { method: 'POST', body: buf.getChannelData(0).buffer }); }
    return { frames: N, sounds: snd && snd.plays, errors: G.errors, ok: G.check().ok, bad: G.check().problems.slice(0, 2) };
  })()`);
  c.close(); console.log(name, JSON.stringify(r), ((Date.now() - t0) / 1000).toFixed(1) + 's', c.logs.join());
}
(async () => { while (!srv.address()) await new Promise(r => setTimeout(r, 20)); const q = want.slice(); await Promise.all(Array.from({ length: 2 }, async () => { while (q.length) { const n = q.shift(); try { await shoot(n); } catch (e) { console.log(n, 'FAILED', e.message.slice(0, 400)); } } })); srv.close(); process.exit(0); })();
