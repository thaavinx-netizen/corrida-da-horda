// Play Hordex: ranking entre jogadores. Fica desligado até preencher url e chave do Supabase (ver play-ranking/LEIA.md no repositório).
// A chave é a pública ("publishable" ou "anon"): pode ficar aqui. Nunca coloque a "secret" nem a "service_role".
const RANKING = { url: '', chave: '' };
const rankLigado = () => !!(RANKING.url && RANKING.chave);
async function rankChama(fn, corpo) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 8000), h = { 'Content-Type': 'application/json', apikey: RANKING.chave }; if (RANKING.chave.startsWith('eyJ')) h.Authorization = 'Bearer ' + RANKING.chave; // só a chave antiga vai também no Authorization
  try { const r = await fetch(RANKING.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(corpo), signal: c.signal }); if (!r.ok) throw new Error('ranking ' + r.status); return r.status === 204 ? null : await r.json().catch(() => null); } finally { clearTimeout(t); }
}
const rankEnvia = p => rankChama('play_enviar', { p_jogador: salvo.id, p_apelido: salvo.nome || 'Jogador', p_modo: p.modo, p_dif: p.nd, p_heroi: p.heroi, p_onda: p.onda, p_pontos: p.pontos });
const rankTop = m => rankChama('play_top', { p_modo: m });
