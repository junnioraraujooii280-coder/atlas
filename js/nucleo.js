// Base do app: registros em memória, cofre, datas e utilidades de tela.
import { allRecords, saveRecord, softDeleteRecord, restoreRecord } from './db.js';
import { vaultStatus, encryptPrivateValue, decryptPrivateValue } from './crypto-vault.js';
import { SEED_DISCOVERIES } from './catalogs.js';
import { FICHAS as NOVAS } from './acervo.js';
import { DEP, PRIVADOS } from './departamentos.js';

export const APP = !!window.Capacitor?.isNativePlatform?.();
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const simples = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
export const sorteio = l => l[Math.floor(Math.random() * l.length)];
export const embaralhar = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* datas sempre no fuso do aparelho */
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dia = s => new Date(s + 'T12:00:00');
export const somar = (s, n) => { const d = dia(s); d.setDate(d.getDate() + n); return iso(d); };
export const segunda = s => somar(s, -((dia(s).getDay() + 6) % 7));
export const data = (s, o = { day: 'numeric', month: 'long' }) => dia(s).toLocaleDateString('pt-BR', o);
export const quando = s => { const h = iso(); return s === h ? 'Hoje' : s === somar(h, 1) ? 'Amanhã' : s === somar(h, -1) ? 'Ontem' : data(s, { day: 'numeric', month: 'long', ...(s.slice(0, 4) !== h.slice(0, 4) && { year: 'numeric' }) }); };

/* ---------- registros ---------- */
export const E = { regs: [], lixo: [], cofre: { exists: false, unlocked: false } };
const SEGREDOS = ['title', 'body', 'category', 'date', 'time', 'status', 'steps', 'photo', 'extra', 'links', 'repeat', 'doneDates'];
export const privado = r => r.environment === 'planner' && PRIVADOS.has(r.section);

async function abrir(r) {
  if (!r.encrypted) return r;
  if (!E.cofre.unlocked) return { ...r, title: 'Registro protegido', body: '', category: '', trancado: true };
  try { return { ...r, ...await decryptPrivateValue(r.privateEnvelope, `planner:${r.section}`) }; }
  catch { return { ...r, title: 'Não foi possível abrir este registro', body: '', category: '', trancado: true }; }
}
export async function carregar() {
  E.cofre = await vaultStatus();
  const tudo = await Promise.all((await allRecords(null, { includeDeleted: true })).map(abrir));
  E.regs = tudo.filter(r => !r.deletedAt); E.lixo = tudo.filter(r => r.deletedAt);
}
export const reg = id => E.regs.find(r => r.id === id);
export const regs = (env, sec) => E.regs.filter(r => (!env || r.environment === env) && (!sec || r.section === sec));
export const abertos = (env, sec) => regs(env, sec).filter(r => !r.trancado);

export async function guardar(r) {
  if (r.trancado) throw new Error('Destranque o cofre para mudar este registro.');
  const { trancado, privateEnvelope, ...x } = r;
  if (privado(x)) {
    if (!E.cofre.exists) throw new Error('Crie a frase-senha do cofre antes de guardar aqui.');
    if (!E.cofre.unlocked) throw new Error('Destranque o cofre antes de guardar aqui.');
    const segredo = Object.fromEntries(SEGREDOS.filter(k => x[k] !== undefined).map(k => [k, x[k]]));
    x.privateEnvelope = await encryptPrivateValue(segredo, `planner:${x.section}`);
    SEGREDOS.forEach(k => delete x[k]);
    Object.assign(x, { title: 'Registro protegido', body: '', category: '', date: null, time: null, status: 'privado', encrypted: true });
  } else x.encrypted = false;
  await saveRecord(x); await carregar();
}
export const novo = (environment, section, o = {}) => ({ id: crypto.randomUUID(), environment, section, title: '', body: '', category: '', date: null, time: null, status: environment === 'planner' ? 'em andamento' : 'não explorado', favorite: false, links: [], remoteRevision: null, recordType: { descobertas: 'discovery', jornadas: 'journey', estante: 'library-item' }[section] || 'note', publicationStatus: environment === 'atlas' ? 'Aprovado' : null, ...o });
export const mudar = (id, o) => { const r = reg(id); if (r) return guardar({ ...r, ...(typeof o === 'function' ? o(r) : o) }); };
export async function remover(id) { await softDeleteRecord(id); await carregar(); }
export async function recuperar(id) { await restoreRecord(id); await carregar(); }

/* ---------- agenda ---------- */
export const ocorre = (r, d) => {
  if (!r.date || r.date > d || r.section === 'habitos') return false;
  if (r.date === d) return true;
  return r.repeat === 'dia' || (r.repeat === 'semana' && dia(r.date).getDay() === dia(d).getDay()) || (r.repeat === 'mes' && r.date.slice(8) === d.slice(8));
};
export const feito = (r, d) => r.repeat || r.section === 'habitos' ? (r.doneDates || []).includes(d) : r.status === 'concluído';
export const doDia = (d, env) => abertos(env).filter(r => ocorre(r, d)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
export const marcar = (id, d) => mudar(id, r => {
  if (!r.repeat && r.section !== 'habitos') return { status: r.status === 'concluído' ? 'em andamento' : 'concluído' };
  const l = r.doneDates || []; return { doneDates: l.includes(d) ? l.filter(x => x !== d) : [...l, d] };
});
export const andamento = r => r.steps?.length ? [r.steps.filter(s => s.ok).length, r.steps.length] : null;

/* ---------- acervo ---------- */
export const FICHAS = [...SEED_DISCOVERIES.map((x, i) => ({ ...x, id: `seed-${i}` })), ...NOVAS];
export const ficha = id => FICHAS.find(f => f.id === id);
/* o registro pessoal de uma ficha é reconhecido pelo título, como na versão anterior */
export const meu = f => regs('atlas', 'descobertas').find(r => r.title === f.title);
export const explorada = f => { const r = meu(f); return !!r && (r.explored || r.status === 'concluído'); };
export const mudarFicha = (f, o) => {
  const r = meu(f) || novo('atlas', 'descobertas', { title: f.title, body: f.summary, category: f.area, difficulty: f.difficulty, type: f.type, question: f.question, references: f.references, status: 'explorando', fichaId: f.id });
  return guardar({ ...r, ...o });
};
export const proprias = () => { const t = new Set(FICHAS.map(f => f.title)); return regs('atlas', 'descobertas').filter(r => !t.has(r.title)); };

/* ---------- tela ---------- */
let tempo;
export function avisar(msg, desfazer) {
  const t = $('#aviso'); t.innerHTML = `<span>${esc(msg)}</span>${desfazer ? '<button type="button">Desfazer</button>' : ''}`; t.hidden = false;
  if (desfazer) t.querySelector('button').onclick = () => { t.hidden = true; desfazer(); };
  clearTimeout(tempo); tempo = setTimeout(() => { t.hidden = true; }, desfazer ? 7000 : 3500);
}
export async function baixar(nome, conteudo, tipo) {
  const blob = new Blob([conteudo], { type: tipo });
  if (APP) {
    const dados = await new Promise((ok, erro) => { const l = new FileReader(); l.onload = () => ok(l.result.split(',')[1]); l.onerror = erro; l.readAsDataURL(blob); });
    try { return (await window.Capacitor.nativePromise('Arquivos', 'salvar', { nome, tipo: blob.type, dados })).salvo; } catch (e) { console.error(e); avisar('Não consegui salvar o arquivo. Tente de novo.'); return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); return true;
}
export async function reduzirFoto(arq) {
  const img = await createImageBitmap(arq), k = Math.min(1, 1200 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .8);
}
export const fotoOk = f => typeof f === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(f);
export const nomeDep = r => { const d = DEP[r.environment]?.[r.section]; return d ? d.curto || d.nome : r.section; };
