// Rotas, ações, formulários, cofre, cópias e sincronização.
import { exportAll, importAll, allConflicts, resolveConflict, getActivity, getSetting } from './db.js';
import { createVault, unlockVault, recoverVault, lockVault, changeVaultPassphrase } from './crypto-vault.js';
import { signIn, currentSession, requestPasswordReset, signOut, updatePassword } from './supabase.js';
import { syncNow } from './sync.js';
import { SUPABASE_URL } from './config.js';
import { LAB_GROUPS, ATLAS_AREAS } from './catalogs.js';
import { TRILHAS, DESAFIOS } from './acervo.js';
import { PROPOSTAS } from './lab.js';
import { DEP, PRIVADOS } from './departamentos.js';
import { APP, $, $$, E, esc, simples, iso, dia, somar, segunda, reg, regs, abertos, privado, carregar, guardar, novo, mudar, remover, recuperar, marcar, ficha, meu, explorada, mudarFicha, sorteio, avisar, baixar, reduzirFoto } from './nucleo.js';
import * as T from './telas.js';
import { R, girar, renovar, resultado } from './sorteador.js';

const { V, NUVEM } = T, dlg = $('#dlg'), tela = $('#tela');
const rota = () => location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
let instalar = null, sujo = false;

/* ---------- desenho ---------- */
function desenhar() {
  const [a, b] = rota(); let h, nome = 'Bibliotheca';
  if (a === 'r') h = T.telaRegistro(b);
  else if (a === 'ficha') h = T.telaFicha(b);
  else if (a === 'config') { h = T.configuracoes(); nome = 'Configurações'; }
  else if (a === 'conta') { h = T.conta(); nome = 'Conta'; }
  else if (DEP[a]) { const s = DEP[a][b] ? b : Object.keys(DEP[a])[0]; h = T.mundo(a, s); nome = DEP[a][s].nome; }
  else h = T.inicio();
  tela.innerHTML = h; document.title = nome === 'Bibliotheca' ? 'Bibliotheca Artium et Scientiae' : `${nome} · Bibliotheca`;
  const env = a === 'r' ? reg(b)?.environment : a === 'ficha' ? 'atlas' : a;
  document.body.classList.toggle('azul', env === 'atlas'); $('meta[name=theme-color]').content = env === 'atlas' ? '#0b1630' : '#624e2d';
  $$('[data-mundo]').forEach(x => x.toggleAttribute('data-aqui', x.dataset.mundo === (DEP[env] ? env : a === '' ? 'inicio' : '')));
  const c = $('.capitulos [aria-current]'); if (c) c.parentNode.scrollLeft = c.offsetLeft - c.parentNode.clientWidth / 2 + c.clientWidth / 2;
  const i = $('#instalar'); if (i) i.hidden = !instalar;
}
async function ir() {
  const [a, b] = rota();
  if (a === 'central' && b === 'historico') T.V_ATIV.l = (await getActivity()).sort((x, y) => y.createdAt.localeCompare(x.createdAt)).slice(0, 100);
  if (a === 'central' && b === 'conflitos') T.V_CONF.l = await allConflicts();
  if (a === 'config' && NUVEM.ligada) NUVEM.email = (await currentSession().catch(() => null))?.user?.email || '';
  if (dlg.open) dlg.close();
  desenhar(); scrollTo(0, 0); tela.focus({ preventScroll: true });
}
const abrir = h => { dlg.innerHTML = h; sujo = false; dlg.showModal(); };
const fechar = () => { if (!sujo || confirm('Fechar sem guardar o que você escreveu?')) { sujo = false; dlg.close(); } };
const onde = () => { const [a, b] = rota(); return DEP[a] ? [a, DEP[a][b] ? b : Object.keys(DEP[a])[0]] : ['atlas', 'caderno']; };
const formNovo = (env, sec, ini = {}) => abrir(T.formulario(env, sec, null, ini));
const erro = e => { console.error(e); const p = dlg.open && $('.erro', dlg); if (p) p.textContent = e.message; else avisar(e.message); };

/* ---------- ações ---------- */
const acoes = {
  novo() { const [e, s] = onde(); formNovo(e, s, s === 'diario' ? { date: iso() } : s === 'rotina' ? { date: V.dia } : {}); },
  qualquer() {
    const [e, s] = onde(), aqui = DEP[e][s].novo ? [[e, s]] : [], outros = [['planner', 'rotina'], ['atlas', 'caderno'], ['planner', 'diario'], ['planner', 'projetos'], ['atlas', 'vocabulario'], ['atlas', 'estante'], ['planner', 'habitos']].filter(x => x[0] !== e || x[1] !== s);
    abrir(`<header><h2>O que você quer guardar?</h2><button type="button" class="redondo" data-a="fechar" aria-label="Fechar"><svg><use href="#x"/></svg></button></header><div class="fitas grandes">${[...aqui, ...outros].map(([a, b]) => `<button data-a="escolher" data-x="${a}" data-n="${b}">${esc(DEP[a][b].novo)}<small>${esc(DEP[a][b].curto || DEP[a][b].nome)}</small></button>`).join('')}</div>`);
  },
  escolher(d) { dlg.close(); if (PRIVADOS.has(d.n) && d.x === 'planner' && !E.cofre.unlocked) { location.hash = `#/planner/${d.n}`; return; } formNovo(d.x, d.n, ['diario', 'rotina'].includes(d.n) ? { date: iso() } : {}); },
  editar(d) { const r = reg(d.x); abrir(T.formulario(r.environment, r.section, r)); },
  fechar,
  async marcar(d) { await marcar(d.x, d.d); desenhar(); },
  async favoritar(d) { await mudar(d.x, r => ({ favorite: !r.favorite })); desenhar(); },
  async passo(d) { await mudar(d.x, r => { const steps = r.steps.map((s, i) => i === +d.n ? { ...s, ok: !s.ok } : s); return { steps, ...(steps.every(s => s.ok) && { status: 'concluído' }), ...(r.status === 'concluído' && !steps.every(s => s.ok) && { status: 'em andamento' }) }; }); desenhar(); },
  async remover(d) { const r = reg(d.x); await remover(d.x); location.hash = `#/${r.environment}/${r.section}`; avisar('Movido para a lixeira.', async () => { await recuperar(d.x); desenhar(); }); },
  async recuperar(d) { await recuperar(d.x); desenhar(); avisar('Registro recuperado.'); },
  relacionar(d) {
    const r = reg(d.x), l = abertos().filter(x => x.id !== d.x && !(privado(x) && !privado(r)));
    abrir(l.length ? `<form data-f="relacionar" data-x="${esc(d.x)}"><header><h2>Relacionar com</h2><button type="button" class="redondo" data-a="fechar" aria-label="Fechar"><svg><use href="#x"/></svg></button></header><input type="search" data-i="relq" placeholder="Procurar" aria-label="Procurar registro"><div class="rel">${l.map(x => `<label class="caixa"><input type="checkbox" name="l" value="${esc(x.id)}"${(r.links || []).includes(x.id) ? ' checked' : ''}> ${esc(x.title)} <small>${esc(DEP[x.environment]?.[x.section]?.nome || '')}</small></label>`).join('')}</div><footer><button class="botao">Guardar</button></footer></form>` : `<header><h2>Ainda não há outro registro para relacionar.</h2><button type="button" class="redondo" data-a="fechar" aria-label="Fechar"><svg><use href="#x"/></svg></button></header>`);
  },
  semana(d) { V.semana = somar(V.semana, +d.n); const s = (dia(V.dia).getDay() + 6) % 7; V.dia = somar(V.semana, s); desenhar(); },
  dia(d) { V.dia = d.d; V.semana = segunda(d.d); if (rota()[1] === 'calendario') V.mes = d.d.slice(0, 7); desenhar(); },
  mes(d) { const x = dia(V.mes + '-01'); x.setMonth(x.getMonth() + +d.n); V.mes = iso(x).slice(0, 7); V.dia = V.mes === iso().slice(0, 7) ? iso() : V.mes + '-01'; desenhar(); },
  outraPergunta(d) { V.dica[d.x] = (V.dica[d.x] ?? new Date().getDate()) + 1; desenhar(); },
  responder(d) { const [e, s] = onde(); formNovo(e, s, { title: d.x.slice(0, 140), date: iso(), category: s === 'desenvolvimento' ? 'Exercício' : 'Dia' }); },
  /* atlas */
  area(d) { const a = ATLAS_AREAS[d.n]; V.area = V.area === a ? '' : a; desenhar(); if (V.area) $('#lista').scrollIntoView({ block: 'start' }); },
  async explorar(d) { const f = ficha(d.x), v = explorada(f); await mudarFicha(f, { explored: !v, status: v ? 'não explorado' : 'concluído' }); if (R.girando) return; desenhar(); },
  async favFicha(d) { const f = ficha(d.x); await mudarFicha(f, { favorite: !meu(f)?.favorite }); desenhar(); },
  async revisitar(d) { const f = ficha(d.x), r = meu(f); await mudarFicha(f, { status: r?.status === 'revisitar' ? (r.explored ? 'concluído' : 'não explorado') : 'revisitar' }); desenhar(); },
  async comecar(d) { const t = TRILHAS.find(x => x.id === d.x), r = novo('atlas', 'jornadas', { title: t.title, body: t.goal, type: 'Trilha de aprendizagem', trilha: t.id, status: 'em andamento', steps: t.items.map(i => ({ t: ficha(i).title, ficha: i, ok: false })) }); await guardar(r); location.hash = `#/r/${r.id}`; },
  girar() { girar(() => { if (rota()[1] !== 'sorteador') return; $('#resultado').innerHTML = resultado(); $('.girar').disabled = false; $('#resultado').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }); },
  renovar() { renovar(); desenhar(); },
  desafio(d) { atividade(d.x); location.hash = '#/atlas/laboratorio'; },
  lab(d) { atividade(d.x); desenhar(); $('#atividade').scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  pista() { V.lab.rascunho = $('#atividade textarea').value; V.lab.pistas++; desenhar(); },
  resposta() { V.lab.rascunho = $('#atividade textarea').value; V.lab.resposta = true; desenhar(); },
  virar(d) { V.cartao = { id: d.x, aberto: true }; desenhar(); },
  async lembrei(d) { const n = (reg(d.x).review?.n || 0) + 1; await mudar(d.x, { review: { n, next: somar(iso(), [1, 3, 7, 14, 30, 60][Math.min(n, 6) - 1]) } }); V.cartao = null; desenhar(); },
  async esquecida(d) { await mudar(d.x, { review: { n: 0, next: somar(iso(), 1) } }); V.cartao = null; desenhar(); avisar('Ela volta amanhã.'); },
  imprimir() { print(); },
  /* cofre */
  esqueci() { abrir(`<form data-f="recuperarCofre"><header><h2>Chave de recuperação</h2><button type="button" class="redondo" data-a="fechar" aria-label="Fechar"><svg><use href="#x"/></svg></button></header><p>É o código que apareceu quando você criou o cofre.</p><label>Chave<input name="chave" autocomplete="off" required></label><label>Nova frase-senha, com 12 letras ou mais<input type="password" name="senha" minlength="12" autocomplete="new-password" required></label><p class="erro" role="alert"></p><footer><button class="botao">Recuperar</button></footer></form>`); },
  async trancar() { lockVault(); await carregar(); desenhar(); avisar('Cofre trancado.'); },
  async migrar() { const l = abertos('planner').filter(r => privado(r) && !r.encrypted); for (const r of l) await guardar(r); desenhar(); avisar('Registros guardados no cofre.'); },
  async copiar(d) { try { await navigator.clipboard.writeText($('#chave-rec').textContent); avisar('Chave copiada.'); } catch { avisar('Não consegui copiar. Selecione o código e copie à mão.'); } },
  async baixarChave() { await baixar('chave-do-cofre.txt', `Chave de recuperação do cofre da Bibliotheca\n\n${$('#chave-rec').textContent}\n\nGuarde fora deste aparelho.\n`, 'text/plain'); },
  guardei() { sujo = false; dlg.close(); desenhar(); },
  /* cópias e nuvem */
  async exportar() { if (await baixar(`bibliotheca-${iso()}.json`, JSON.stringify(await exportAll(), null, 1), 'application/json') !== false) avisar('Cópia salva. Guarde em um lugar seguro.'); },
  async csv() {
    const cols = ['id', 'environment', 'section', 'title', 'body', 'category', 'date', 'time', 'status', 'favorite', 'createdAt', 'updatedAt'], q = v => { v = String(v ?? ''); return '"' + (/^[=+\-@\t]/.test(v) ? "'" + v : v).replace(/"/g, '""') + '"'; };
    await baixar(`bibliotheca-${iso()}.csv`, '\ufeff' + [cols.join(','), ...regs().filter(r => !privado(r)).map(r => cols.map(k => q(r[k])).join(','))].join('\r\n'), 'text/csv;charset=utf-8');
  },
  async sincronizar() { await sincronizar(true); },
  async sair() { await signOut(); NUVEM.email = ''; desenhar(); },
  async esqueciConta() { const e = $('[name=email]').value.trim(); if (!e) throw new Error('Escreva seu e-mail primeiro.'); await requestPasswordReset(e, location.origin + location.pathname); avisar('Se o e-mail estiver cadastrado, as instruções chegam por lá.'); },
  async conflito(d) { await resolveConflict(d.x, d.n); await carregar(); T.V_CONF.l = await allConflicts(); desenhar(); },
  async instalar() { if (!instalar) return; instalar.prompt(); await instalar.userChoice; instalar = null; desenhar(); }
};
function atividade(x) {
  const d = DESAFIOS.find(k => k.id === x);
  if (d) { V.lab = { nome: d.title, grupo: 'Desafio com resposta', texto: d.question, desafio: d, pistas: 0 }; return; }
  const todas = LAB_GROUPS.flatMap(g => g.items.map(nome => ({ nome, grupo: g.group, livre: g.group.includes('besteirol') }))), l = todas.find(k => k.nome === x) || sorteio((x === 'ferias' ? todas.filter(k => k.livre) : todas).filter(k => k.nome !== V.lab?.nome));
  V.lab = { ...l, texto: PROPOSTAS[l.nome] + (V.nivel === 'Desafiadora' ? ' Vá além: apresente objeções, limites e referências.' : V.nivel === 'Intermediária' ? ' Organize sua resposta em etapas e dê um exemplo.' : '') };
}

/* ---------- formulários ---------- */
const txt = (f, k) => String(f.get(k) ?? '').trim();
const formularios = {
  async registro(f, d) {
    const r = d.x ? reg(d.x) : novo(d.env, d.sec), o = { title: txt(f, 'title'), body: txt(f, 'body') }, extra = { ...r.extra };
    if (!o.title) throw new Error('Dê um título ao registro.');
    ['category', 'type', 'difficulty', 'period', 'region', 'subcategory'].forEach(k => { if (f.has(k)) o[k] = txt(f, k) || (k === 'category' ? '' : null); });
    ['date', 'time', 'repeat'].forEach(k => { if (f.has(k)) o[k] = txt(f, k) || null; });
    if (o.repeat && !o.date) throw new Error('Para repetir, escolha a data em que começa.');
    if (f.has('estimatedMinutes')) { o.estimatedMinutes = +f.get('estimatedMinutes') || null; if (f.has('sorteavel')) o.publicationStatus = 'Aprovado'; else if (!d.x || r.publicationStatus === 'Aprovado') o.publicationStatus = 'Rascunho'; }
    if (f.has('steps')) { const velhos = [...(r.steps || [])]; o.steps = txt(f, 'steps').split('\n').map(s => s.trim()).filter(Boolean).map(t => { const i = velhos.findIndex(s => s.t === t); return i < 0 ? { t, ok: false } : velhos.splice(i, 1)[0]; }); }
    for (const [k, v] of f) if (k.startsWith('extra.')) extra[k.slice(6)] = String(v).trim();
    if (Object.keys(extra).length) o.extra = extra;
    const foto = f.get('photo'); if (f.has('semFoto')) o.photo = null;
    if (foto?.size) { try { o.photo = await reduzirFoto(foto); } catch { throw new Error('Não consegui abrir essa foto. Tente uma em JPG ou PNG.'); } }
    await guardar({ ...r, ...o }); sujo = false; dlg.close(); desenhar(); avisar(d.x ? 'Alterações guardadas.' : 'Guardado.');
  },
  async rapida(f) { const t = txt(f, 'texto'), n = t.length > 80 ? t.slice(0, 78).replace(/\s+\S*$/, '') + '…' : t; await guardar(novo('atlas', 'caderno', { title: n, body: n === t ? '' : t, category: 'Ideia' })); desenhar(); avisar('Guardado no Caderno.'); },
  async agendar(f, d) { await guardar(novo('planner', 'rotina', { title: txt(f, 'titulo'), date: d.d, time: txt(f, 'hora') || null, category: 'Compromisso' })); desenhar(); },
  async anotarFicha(f, d) { const x = ficha(d.x); await guardar(novo('atlas', 'caderno', { title: x.title, body: txt(f, 'texto'), category: 'Reflexão', fichaId: x.id })); desenhar(); avisar('Guardado no Caderno.'); },
  async lab(f) { const l = V.lab; await guardar(novo('atlas', 'laboratorio', { title: l.nome, body: txt(f, 'texto'), category: l.grupo, status: 'concluído', recordType: 'lab-response', recreational: !!l.livre })); V.lab = null; desenhar(); avisar('Resposta guardada.'); },
  async relacionar(f, d) { await mudar(d.x, { links: f.getAll('l') }); sujo = false; dlg.close(); desenhar(); },
  async criarCofre(f) {
    if (f.get('senha') !== f.get('outra')) throw new Error('As duas frases-senha não são iguais.');
    const { recoveryKey } = await createVault(f.get('senha')); await carregar();
    abrir(`<header><h2>Guarde esta chave</h2></header><p>Se você esquecer a frase-senha, só este código abre o cofre. Ele não aparece de novo.</p><p id="chave-rec">${esc(recoveryKey)}</p><div class="botoes"><button class="botao" data-a="baixarChave">Baixar em um arquivo</button><button class="botao vazado" data-a="copiar">Copiar</button></div><footer><button class="link" data-a="guardei">Já guardei a chave</button></footer>`); sujo = true;
  },
  async destrancar(f) { await unlockVault(f.get('senha')); await carregar(); desenhar(); },
  async recuperarCofre(f) { await recoverVault(f.get('chave')); await changeVaultPassphrase(f.get('senha')); await carregar(); sujo = false; dlg.close(); desenhar(); avisar('Cofre aberto com a nova frase-senha.'); },
  async trocarSenha(f, d, el) { await changeVaultPassphrase(f.get('senha')); el.reset(); avisar('Frase-senha trocada.'); },
  async entrar(f) { await signIn(txt(f, 'email'), f.get('senha')); location.hash = '#/config'; sincronizar(true); },
  async novaSenha(f, d, el) { await updatePassword(f.get('senha')); el.reset(); avisar('Senha atualizada.'); }
};

/* ---------- campos que respondem na hora ---------- */
const entradas = {
  q(v) { entradas.f('q', v); }, cat(v) { entradas.f('cat', v); }, sit(v) { entradas.f('sit', v); },
  f(k, v) { const [e, s] = onde(); (V.filtros[`${e}/${s}`] ||= { q: '', cat: '', sit: '' })[k] = v; $('#lista').innerHTML = T.listaFiltrada(e, s); },
  busca(v) { V.busca = v; $('#lista').innerHTML = T.fichasFiltradas(); }, global(v) { V.busca = v; $('#lista').innerHTML = T.resultados(); },
  mesArquivo(v) { if (v) { V.mesArquivo = v; desenhar(); } }, nivel(v) { V.nivel = v; }, duracao(v) { V.duracao = v; },
  relq(v) { $$('.rel label').forEach(l => { l.hidden = !simples(l.textContent).includes(simples(v)); }); },
  async situacao(v, el) { await mudar(el.dataset.x, { status: v, ...(reg(el.dataset.x).section === 'descobertas' && { explored: v === 'concluído' }) }); desenhar(); },
  async importar(v, el) {
    const f = el.files[0]; el.value = ''; if (!f) return; let d;
    try { d = JSON.parse(await f.text()); } catch { throw new Error('Este arquivo não é uma cópia de segurança.'); }
    if (d?.format !== 'universo-2027-backup' || !Array.isArray(d.records) || !Array.isArray(d.settings)) throw new Error('Este arquivo não é uma cópia da Bibliotheca.');
    /* um cofre diferente apagaria a chave dos registros trancados que já estão aqui */
    const dele = d.settings.find(s => s.key === 'cryptoVault')?.value, daqui = await getSetting('cryptoVault');
    d.settings = d.settings.filter(s => s.key !== 'supabase');
    if (daqui && dele && dele.createdAt !== daqui.createdAt) {
      if ([...E.regs, ...E.lixo].some(r => r.encrypted)) throw new Error('A cópia usa outro cofre. Abra-a em um aparelho onde você ainda não guardou nada trancado.');
    } else if (daqui && dele) d.settings = d.settings.filter(s => s.key !== 'cryptoVault');
    if (!confirm(`Trazer ${d.records.length} registros? Os que já existem aqui serão atualizados pela cópia.`)) return;
    if (dele && dele.createdAt !== daqui?.createdAt) lockVault();
    await importAll(d); await carregar(); desenhar(); avisar(`${d.records.length} registros trazidos.`);
  },
  async importarCsv(v, el) {
    const f = el.files[0]; el.value = ''; if (!f) return;
    const m = lerCsv((await f.text()).replace(/^\ufeff/, '')), c = m.shift() || []; let n = 0;
    for (const l of m) {
      const o = Object.fromEntries(c.map((k, i) => [k, (l[i] || '').replace(/^'(?=[=+\-@\t])/, '')]));
      if (!o.id || !DEP[o.environment]?.[o.section] || !o.title || privado(o)) continue;
      await guardar({ ...novo(o.environment, o.section), ...reg(o.id), ...o, favorite: o.favorite === 'true', date: o.date || null, time: o.time || null }); n++;
    }
    desenhar(); avisar(n ? `${n} registros trazidos.` : 'Não encontrei registros nessa planilha.');
  }
};
function lerCsv(t) {
  const ls = []; let l = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (x === '"') { if (q && t[i + 1] === '"') { c += '"'; i++; } else q = !q; } else if (x === ',' && !q) { l.push(c); c = ''; } else if ((x === '\n' || x === '\r') && !q) { if (x === '\r' && t[i + 1] === '\n') i++; l.push(c); if (l.some(Boolean)) ls.push(l); l = []; c = ''; } else c += x; }
  l.push(c); if (l.some(Boolean)) ls.push(l); return ls;
}

/* ---------- eventos ---------- */
let ocupado = false;
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b || ocupado) { if (e.target === dlg) fechar(); return; }
  const f = acoes[b.dataset.a]; if (!f) return; ocupado = true;
  const foco = b.dataset; try { await f(foco); } catch (x) { erro(x); } finally { ocupado = false; }
  if (!b.isConnected && !dlg.open) $$(`[data-a="${foco.a}"]`).find(x => x.dataset.x === foco.x && x.dataset.d === foco.d && x.dataset.n === foco.n)?.focus({ preventScroll: true });
});
document.addEventListener('submit', async e => {
  const f = e.target; if (!f.dataset.f) return; e.preventDefault(); if (ocupado) return; ocupado = true;
  const b = $('.botao:not([type=button])', f), t = b?.textContent; if (b) b.disabled = true;
  try { await formularios[f.dataset.f](new FormData(f), f.dataset, f); } catch (x) { erro(x); } finally { ocupado = false; if (b) { b.disabled = false; b.textContent = t; } }
});
document.addEventListener('input', e => { const t = e.target; if (dlg.contains(t) && !t.dataset.i) sujo = true; if (t.dataset.i && t.type === 'search') entradas[t.dataset.i](t.value, t); });
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.r) { if (R.girando) { desenhar(); return; } R[t.dataset.r] = t.type === 'checkbox' ? t.checked : t.value; renovar(); desenhar(); return; }
  if (t.dataset.i && t.type !== 'search') try { await entradas[t.dataset.i](t.value, t); } catch (x) { erro(x); }
});
dlg.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
addEventListener('hashchange', ir);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; const i = $('#instalar'); if (i) i.hidden = false; });

/* ---------- nuvem (só quando configurada em config.js) ---------- */
async function sincronizar(mostrar) {
  if (!NUVEM.ligada || !navigator.onLine) return;
  if (!await currentSession().catch(() => null)) return;
  try { const r = await syncNow(); NUVEM.msg = `Enviados: ${r.pushed}. Recebidos: ${r.pulled}. Conflitos: ${r.conflicts}.${r.errors.length ? ' Erros: ' + r.errors.join('; ') : ''}`; await carregar(); if (mostrar || r.pulled) if (!dlg.open && !document.activeElement?.matches('input,textarea')) desenhar(); }
  catch (e) { NUVEM.msg = e.message; if (mostrar) desenhar(); }
}
let espera; addEventListener('universo-record-change', () => { clearTimeout(espera); espera = setTimeout(sincronizar, 1500); });
addEventListener('online', () => sincronizar());
addEventListener('pageshow', async e => { if (e.persisted) { await carregar(); desenhar(); } });
addEventListener('pagehide', () => lockVault());

/* botão Voltar do Android: fecha a janela, volta de tela ou devolve false para sair */
window.voltar = () => { if (dlg.open) { fechar(); return true; } const [a, b] = rota(); if (!a) return false; const r = a === 'r' && reg(b); location.hash = r ? `#/${r.environment}/${r.section}` : a === 'ficha' ? '#/atlas/descobertas' : '#/'; return true; };

try {
  NUVEM.ligada = SUPABASE_URL.startsWith('https://');
  await carregar(); await ir(); navigator.storage?.persist?.().catch(() => {}); sincronizar();
} catch (e) { console.error(e); tela.innerHTML = '<div class="leitura"><h1>Não consegui abrir seus registros</h1><p>Feche outras abas da Bibliotheca e tente de novo. Em janela anônima, o navegador pode bloquear o armazenamento.</p></div>'; }
if (!APP && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('service-worker.js').catch(console.error);
