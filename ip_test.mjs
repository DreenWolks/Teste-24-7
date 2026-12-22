import fs from 'node:fs';
const base = 'https://kawaflix.com.br';
const ck = (process.env.KAWA_COOKIE || '').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function call(method, p, body) {
  const headers = { Cookie: ck, Accept: 'application/json' };
  const init = { method, headers, redirect: 'manual' };
  if (body !== undefined) { headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); }
  const res = await fetch(base + p, init);
  const txt = await res.text();
  let j = null; try { j = JSON.parse(txt); } catch {}
  return { status: res.status, txt, j };
}
const cat = await call('GET', '/api/catalogo');
const eps = [];
for (const o of cat.j.obras ?? []) for (const a of o.arcos ?? []) for (const e of a.episodios ?? []) if ((e.progresso ?? 0) >= 0.999) eps.push({ id: e.id, dur: e.duracaoSeg });
const chosen = eps.slice(0, 2);
const sessions = [];
for (const ep of chosen) {
  const r = await call('POST', '/api/reproducao', { episodioId: ep.id, forcar: false });
  console.log('REMOTE_OPEN', JSON.stringify({ status: r.status, sess: r.j?.sessao?.slice(0, 8) ?? null, txt: r.status === 201 ? null : r.txt.slice(0, 120) }));
  if (r.status === 201 && r.j?.sessao) sessions.push({ s: r.j.sessao, dur: ep.dur });
  await sleep(400);
}
const t0 = Date.now();
const startIso = new Date(t0).toISOString();
console.log('REMOTE_START', startIso, 'sessions', sessions.length);
const HOLD = 240000;
for (let i = 1; i <= Math.floor(HOLD / 15000); i++) {
  await sleep(Math.max(0, t0 + i * 15000 - Date.now()));
  const elapsed = (Date.now() - t0) / 1000;
  for (const x of sessions) {
    const seg = Math.min(x.dur - 30, Math.floor(elapsed * 2));
    const r = await call('POST', `/api/reproducao/${x.s}/sinal`, { segundos: seg, concluido: false });
    if (i % 4 === 0) console.log('REMOTE_SIGNAL', i, x.s.slice(0, 8), seg, r.status);
  }
}
console.log('REMOTE_END', new Date().toISOString(), 'elapsedMs', Date.now() - t0);
for (const x of sessions) await call('POST', `/api/reproducao/${x.s}/encerrar`, {});
console.log('REMOTE_CLOSED', sessions.length);
