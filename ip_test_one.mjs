const base = 'https://kawaflix.com.br';
const ck = (process.env.KAWA_COOKIE || '').trim();
const slot = Number(process.env.TEST_SLOT || 0);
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
async function ip() { try { return (await fetch('https://api.ipify.org')).text(); } catch { return 'ip-fail'; } }
const myIp = await ip();
const cat = await call('GET', '/api/catalogo');
const eps = [];
for (const o of cat.j.obras ?? []) for (const a of o.arcos ?? []) for (const e of a.episodios ?? []) if ((e.progresso ?? 0) >= 0.999) eps.push({ id: e.id, dur: e.duracaoSeg });
const ep = eps[slot];
const open = await call('POST', '/api/reproducao', { episodioId: ep.id, forcar: false });
console.log('R' + slot + '_IP', myIp);
console.log('R' + slot + '_OPEN', JSON.stringify({ status: open.status, sess: open.j?.sessao?.slice(0, 8) ?? null, txt: open.status === 201 ? null : open.txt.slice(0, 100) }));
if (open.status === 201 && open.j?.sessao) {
  const s = open.j.sessao;
  const t0 = Date.now();
  console.log('R' + slot + '_START', new Date(t0).toISOString());
  const HOLD = 330000;
  for (let i = 1; i <= Math.floor(HOLD / 15000); i++) {
    await sleep(Math.max(0, t0 + i * 15000 - Date.now()));
    const elapsed = (Date.now() - t0) / 1000;
    const seg = Math.min(ep.dur - 30, Math.floor(elapsed * 2));
    const r = await call('POST', `/api/reproducao/${s}/sinal`, { segundos: seg, concluido: false });
    if (i % 5 === 0) console.log('R' + slot + '_SIGNAL', i, seg, r.status);
  }
  console.log('R' + slot + '_END', new Date().toISOString());
  await call('POST', `/api/reproducao/${s}/encerrar`, {});
  console.log('R' + slot + '_CLOSED');
} else {
  console.log('R' + slot + '_ABORT no session');
}
