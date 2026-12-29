'use strict';
/* Descobertas, roleta, jornadas, desafios, jardim de conexões e caderno. */
const CURTO = { 'Ciências e Natureza': 'Ciências', 'Linguagem e Literatura': 'Literatura', 'Mitologia e Simbolismo': 'Mitologia', 'Matemática e Raciocínio': 'Matemática', 'Artes e Cultura': 'Artes' };
const curto = a => CURTO[a] || a;
const florDe = a => Math.max(0, AR.indexOf(a));
function atlasVazio() { return { fav: [], st: {}, hist: [], drawn: [], diary: [], vocab: [], ideas: [], chal: {}, notes: {}, rep: 5, daily: null, proprias: [] }; }
const todos = () => IT.concat(S?.proprias || []);
function item(i) { return i ? todos().find(x => x.id === i) : undefined; }
const estado = i => S.st[i] || '';
const registrar = (a, x) => { S.hist.unshift({ t: Date.now(), a, x }); S.hist.length = Math.min(S.hist.length, 200); };
function concluirRef(c) { if (item(c.ref) && estado(c.ref) !== 'c') { S.st[c.ref] = 'c'; registrar('c', item(c.ref).n); } }
const explorado = i => !!S.st[i.id] || S.drawn.includes(i.id);
const sortear = l => l[Math.floor(Math.random() * l.length)];
const embaralhar = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

const CADERNO = {
  diary: { campos: [['a', 'O que descobri'], ['b', 'O que aprendi'], ['c', 'O que me surpreendeu'], ['d', 'O que ainda não compreendi'], ['g', 'O que quero investigar depois']] },
  vocab: { nome: 'palavra', campos: [['w', 'Palavra', 1], ['d', 'Definição'], ['ex', 'Exemplo de uso'], ['et', 'Origem da palavra (opcional)'], ['cl', 'Classe gramatical (opcional)', 1], ['sy', 'Sinônimos (opcional)', 1]] },
  ideas: { nome: 'ideia', campos: [['ti', 'Título', 1], ['ty', 'Tipo: ideia, pergunta, hipótese…', 1], ['tx', 'Texto']] }
};
/* No Atlas, o campo d da palavra é a definição e também a data; a data do registro fica em quando. */
const quando = x => x.quando || (/^\d{4}-\d\d-\d\d$/.test(x.d) ? x.d : '');

function limparAtlas(o) {
  const v = atlasVazio(), txt = (x, n = 20000) => typeof x === 'string' ? x.slice(0, n) : '', arr = x => Array.isArray(x) ? x : [], obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const dia = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) ? x : '';
  v.proprias = arr(o.proprias).filter(x => x && /^p[a-z0-9]+$/.test(x.id) && txt(x.n)).map(x => ({ ...Object.fromEntries(K.map(k => [k, txt(x[k])])), id: x.id, a: AR.includes(x.a) ? x.a : AR[0], t: TP.includes(x.t) ? x.t : 'Conceito', l: [1, 2, 3, 4].includes(x.l) ? x.l : 1, m: Math.min(600, Math.max(5, Math.round(x.m) || 20)) }));
  const ids = new Set([...IT, ...v.proprias].map(i => i.id));
  v.fav = [...new Set(arr(o.fav))].filter(i => ids.has(i)); v.drawn = arr(o.drawn).filter(i => ids.has(i)).slice(0, 100);
  for (const [k, x] of Object.entries(obj(o.st))) if (ids.has(k) && (x === 'i' || x === 'c')) v.st[k] = x;
  for (const [k, x] of Object.entries(obj(o.notes))) if (ids.has(k) && txt(x)) v.notes[k] = txt(x);
  for (const k of Object.keys(obj(o.chal))) if (CH.some(c => c.id === k)) v.chal[k] = 1;
  v.hist = arr(o.hist).filter(h => h && Number.isFinite(h.t)).slice(0, 200).map(h => ({ t: h.t, a: txt(h.a, 20), x: txt(h.x, 300) }));
  for (const t of Object.keys(CADERNO)) v[t] = arr(o[t]).filter(x => x && typeof x === 'object').map(x => {
    const r = { id: txt(x.id, 40).replace(/[^\w-]/g, '') || 'x' + id(), quando: dia(x.quando) || dia(x.d) || (/^x\d{13}$/.test(x.id) ? iso(new Date(+x.id.slice(1))) : iso()) };
    CADERNO[t].campos.forEach(([k]) => { if (txt(x[k]) && !(t === 'diary' && k === 'd' && dia(x.d))) r[k] = txt(x[k]); });
    if (t === 'vocab') { r.rev = dia(x.rev); r.nv = [0, 1, 2, 3, 4, 5].includes(x.nv) ? x.nv : (r.rev ? 2 : 0); if (dia(r.d)) delete r.d; }
    if (ids.has(x.ref)) r.ref = x.ref;
    return r;
  });
  v.rep = [0, 3, 5, 10].includes(o.rep) ? o.rep : 5;
  if (o.daily && dia(o.daily.d) && ids.has(o.daily.id)) v.daily = { d: o.daily.d, id: o.daily.id };
  return v;
}

/* ---------- peças ---------- */
const arco = n => `<span class="arco"><span>${Flor.ramo(n)}</span></span>`;
const cartaoItem = i => `<a class="desc" href="#d/${esc(i.id)}"><span class="mini">${arco(florDe(i.a))}</span><span class="cresce"><span class="peq suave">${esc(curto(i.a))}, ${esc(i.t.toLowerCase())}</span><strong>${esc(i.n)}</strong><span class="resumo">${esc(i.i)}</span><span class="peq suave">${NV[i.l - 1]}, ${i.m} min${estado(i.id) ? ` <span class="selo">${estado(i.id) === 'c' ? 'Concluída' : 'Iniciada'}</span>` : ''}${S.fav.includes(i.id) ? ' <span class="selo">Favorita</span>' : ''}</span></span></a>`;
const listaItens = l => `<div class="descs">${l.map(cartaoItem).join('')}</div>`;
const cabeca = (n, tam = 44, viva = true) => `<svg class="flor ${viva ? '' : 'broto'}" style="width:${tam}px;height:${tam}px" viewBox="-34 -34 68 68" aria-hidden="true">${viva ? Flor.cabeca(n, FLORES[n].cor, FLORES[n].miolo, FLORES[n].luz) : Flor.cabeca(n, 'none', 'none', 'none')}</svg>`;
const doDia = () => {
  if (S.daily?.d === iso() && item(S.daily.id)) return item(S.daily.id);
  let n = 0; for (const c of iso()) n = (n * 31 + c.charCodeAt(0)) % 1000003;
  return IT[n % IT.length];
};
const passosFeitos = j => j.s.filter(s => estado(s) === 'c').length;
function blocoDescobertas() {
  const d = doDia(), j = JR.find(j => j.s.some(s => estado(s)) && passosFeitos(j) < j.s.length), prox = j && item(j.s.find(s => estado(s) !== 'c'));
  return `<section class="sec"><div class="topo" style="margin-bottom:14px"><h2>Descoberta do dia</h2><button class="bt leve" data-a="outra">Trocar</button></div>${cartaoItem(d)}<p class="pergunta">${esc(d.q)}</p></section>` +
    (j ? `<section class="sec"><h2>Continue a jornada</h2><div class="cartao"><h3>${esc(j.n)}</h3><p class="suave" style="margin:4px 0 12px">${passosFeitos(j)} de ${j.s.length} etapas</p><a class="bt" href="#d/${esc(prox.id)}">Próxima: ${esc(prox.n)}</a></div></section>` : '');
}
const barraArea = a => { const l = todos().filter(i => i.a === a), n = l.filter(explorado).length; return `<div><div class="linha" style="justify-content:space-between;margin-bottom:6px"><h3>${esc(a)}</h3><span class="peq suave">${n} de ${l.length}</span></div><div class="barra" style="--c:${CORES[florDe(a)]}" role="progressbar" aria-label="${esc(a)}" aria-valuemin="0" aria-valuemax="${l.length}" aria-valuenow="${n}"><b style="width:${n / l.length * 100}%"></b></div></div>`; };
function blocoAreas() {
  const c = Object.values(S.st).filter(x => x === 'c').length;
  return `<h2 style="margin:16px 0 14px">Descobertas</h2><p class="suave" style="margin-bottom:14px">${todos().filter(explorado).length} exploradas, ${c} concluídas, ${Object.keys(S.chal).length} de ${CH.length} desafios e ${S.vocab.length} ${S.vocab.length === 1 ? 'palavra' : 'palavras'}.</p><div class="cartao pilha" style="gap:18px">${AR.map(barraArea).join('')}</div>`;
}
let instalar = null, antigo = null;
function avisoAntigo() {
  if (!antigo) return '';
  return `<div class="recado"><h3>Suas descobertas vieram junto</h3><p>Encontrei o que você já tinha no Atlas: ${S.fav.length} favoritas, ${Object.keys(S.st).length} descobertas iniciadas ou concluídas e ${S.diary.length + S.vocab.length + S.ideas.length} registros no caderno. Está tudo guardado.</p></div>`;
}

/* ---------- roleta ---------- */
const MODOS = MODES.filter(m => m[0] !== 'Descoberta individual');
const R = { m: 0, f: { a: '', l: '', min: '', r: '', n: '' }, giro: 0, res: null, msg: '', girando: false, aberto: false };
const A = { q: '', a: '', t: '' }, PISTAS = {}, SOLUCAO = {};
let areaSel = '', buscaCad = '';
const escolher = () => {
  const [, passa, quer, tipo] = MODOS[R.m], f = R.f; R.msg = ''; R.res = null;
  if (tipo === 'ch') { R.res = { ch: sortear(CH) }; registrar('sorteio', R.res.ch.n); return; }
  if (tipo === 'j') { R.res = { j: sortear(JR) }; registrar('sorteio', R.res.j.n); return; }
  let l = todos().filter(i => passa(i) && (!f.a || i.a === f.a) && (!f.l || i.l === +f.l) && (!f.min || i.m <= +f.min) && (!f.r || i.r === f.r) && (f.n !== 'novo' || !explorado(i)) && (f.n !== 'feito' || S.st[i.id]));
  const rec = S.drawn.slice(0, S.rep), menos = l.filter(i => !rec.includes(i.id)); if (menos.length >= quer) l = menos;
  l = embaralhar(l); let r = [];
  if (tipo === 'dist') { const u = new Set(); for (const i of l) if (!u.has(i.a) && r.length < quer) { u.add(i.a); r.push(i); } }
  else if (tipo === 'same') { const g = AR.filter(a => l.filter(i => i.a === a).length >= quer); if (g.length) { const a = sortear(g); r = l.filter(i => i.a === a).slice(0, quer); } }
  else r = l.slice(0, quer);
  if (r.length < quer) { R.msg = 'Nenhuma descoberta combina com esse modo e esses filtros. Tire um filtro e gire de novo.'; return; }
  R.res = { l: r, q: tipo === 'q' };
  r.forEach(i => { S.drawn = [i.id, ...S.drawn.filter(x => x !== i.id)].slice(0, 100); registrar('sorteio', i.n); });
};
const resultado = () => {
  if (R.girando) return ''; if (R.msg) return `<div class="vazio"><p>${esc(R.msg)}</p></div>`;
  const r = R.res; if (!r) return '';
  if (r.ch) return `<div class="cartao"><p class="peq suave">Desafio</p><h2>${esc(r.ch.n)}</h2><p style="margin:8px 0 14px">${esc(r.ch.q)}</p><a class="bt pri" href="#desafios">Resolver</a></div>`;
  if (r.j) return `<div class="cartao"><p class="peq suave">Jornada</p><h2>${esc(r.j.n)}</h2><p style="margin:8px 0 14px">${esc(r.j.o)}</p><a class="bt pri" href="#jornadas">Ver jornada</a></div>`;
  return (r.q ? `<p class="pergunta" style="margin:0 0 18px">${esc(r.l[0].q)}</p>` : '') + listaItens(r.l);
};
const roda = () => {
  const P = (r, g) => [r * Math.sin(g * Math.PI / 180), -r * Math.cos(g * Math.PI / 180)].map(v => v.toFixed(1)).join(' ');
  return `<div class="roda"><svg id="disco" class="flor" viewBox="-104 -104 208 208" aria-hidden="true" style="transform:rotate(${R.giro}deg)">${AR.map((a, i) => `<path d="M0 0L${P(97, i * 45 - 22.5)}A97 97 0 0 1 ${P(97, i * 45 + 22.5)}Z" fill="${FLORES[i].fundo}"/><g transform="rotate(${i * 45}) translate(0 -65) scale(.68)">${Flor.cabeca(i, FLORES[i].cor, FLORES[i].miolo, FLORES[i].luz)}</g>`).join('')}</svg><svg class="flor aro" viewBox="-104 -104 208 208" aria-hidden="true"><circle r="101" fill="none"/><path class="seta" d="M-7 -103H7L0 -88Z"/></svg><button class="bt pri" data-a="girar" ${R.girando ? 'disabled' : ''}>${R.girando ? '...' : 'Girar'}</button></div>`;
};
const sel = (nome, l, v, todas, rot) => `<select class="entrada" data-r="${nome}" aria-label="${rot}">${todas ? `<option value="">${todas}</option>` : ''}${opcoes(l, v)}</select>`;
const regioes = () => [...new Set(todos().map(i => i.r).filter(Boolean))].sort((a, b) => a.localeCompare(b)).map(x => [x, x]);

Object.assign(telas, {
  roleta() {
    const n = Object.values(R.f).filter(Boolean).length;
    return `<div class="dupla"><div>${topo('Roleta', '')}${roda()}</div><div class="lado"><label class="campo">O que sortear${sel('m', MODOS.map((m, i) => [i, m[0]]), R.m, '', 'Modo')}</label>
      <details class="filtros" ${R.aberto || n ? 'open' : ''}><summary>Filtros${n ? ` (${n})` : ''}</summary><div class="dois">${sel('f.a', AR.map(a => [a, a]), R.f.a, 'Todas as áreas', 'Área')}${sel('f.l', NV.map((x, i) => [i + 1, x]), R.f.l, 'Todos os níveis', 'Nível')}${sel('f.min', [10, 20, 30, 45, 60].map(x => [x, `até ${x} min`]), R.f.min, 'Qualquer tempo', 'Tempo')}${sel('f.r', regioes(), R.f.r, 'Todas as regiões', 'Região')}${sel('f.n', [['novo', 'Só inéditas'], ['feito', 'Só já exploradas']], R.f.n, 'Inéditas e exploradas', 'Exploração')}${sel('rep', [[0, 'Pode repetir'], [3, 'Evitar as últimas 3'], [5, 'Evitar as últimas 5'], [10, 'Evitar as últimas 10']], S.rep, '', 'Repetição')}</div></details>
      <div id="resultado" aria-live="polite">${resultado()}</div></div></div>`;
  },
  acervo() {
    return topo('Acervo', '', `<button class="bt pri" data-a="criar">${ic('mais')}Criar</button>`) +
      `<div class="pilha" style="margin-bottom:22px"><input class="entrada" type="search" data-r="q" value="${esc(A.q)}" placeholder="Buscar tema, autor ou livro" aria-label="Buscar no acervo"><div class="dois">${sel('a', AR.map(a => [a, a]), A.a, 'Todas as áreas', 'Área')}${sel('t', TP.map(a => [a, a]), A.t, 'Todos os tipos', 'Tipo')}</div></div><div id="achados">${achados()}</div>`;
  },
  jornadas: () => topo('Jornadas', '') + `<p class="suave" style="margin:-10px 0 26px;max-width:60ch">Caminhos prontos, do mais simples ao mais exigente. Cada etapa concluída floresce.</p><div class="pilha" style="gap:22px">${JR.map(j => `<article class="cartao"><h2>${esc(j.n)}</h2><p class="suave" style="margin:5px 0 12px">${esc(j.o)}</p><ol class="etapas">${j.s.map(s => { const i = item(s), ok = estado(s) === 'c'; return `<li><a href="#d/${esc(s)}">${cabeca(florDe(i.a), 40, ok)}<span class="cresce">${esc(i.n)}<small>${NV[i.l - 1]}, ${i.m} min${ok ? ', concluída' : ''}</small></span></a></li>`; }).join('')}</ol><button class="bt" data-a="levarJornada" data-x="${j.id}">Levar para os estudos</button></article>`).join('')}</div>`,
  desafios: () => topo('Desafios', '') + `<p class="suave" style="margin:-10px 0 26px;max-width:60ch">Tente primeiro, peça uma pista e só então veja a resposta. Não há nota.</p><div class="pilha" style="gap:18px">${CH.map(c => {
    const n = PISTAS[c.id] || 0, s = SOLUCAO[c.id];
    return `<article class="cartao" id="c-${c.id}"><p class="peq suave">${esc(c.t)}${S.chal[c.id] ? ' <span class="selo">Feito</span>' : ''}</p><h2>${esc(c.n)}</h2><p style="margin:8px 0 12px">${esc(c.q)}</p>${c.h.slice(0, n).map((h, k) => `<p class="dica"><strong>Pista ${k + 1}:</strong> ${esc(h)}</p>`).join('')}${s ? `<p class="dica"><strong>Resposta:</strong> ${esc(c.s)}</p><p class="dica"><strong>Erro comum:</strong> ${esc(c.er)}</p>` : ''}<div class="linha">${!s && n < c.h.length ? `<button class="bt" data-a="pista" data-x="${c.id}">Pedir pista</button>` : ''}${s ? '' : `<button class="bt" data-a="solucao" data-x="${c.id}">Ver resposta</button>`}<button class="bt ${S.chal[c.id] ? 'leve' : 'pri'}" data-a="resolvi" data-x="${c.id}">${S.chal[c.id] ? 'Desmarcar' : 'Já fiz'}</button></div></article>`;
  }).join('')}</div>`,
  jardim() {
    const p = i => [185 + 118 * Math.sin(i * Math.PI / 4), 172 - 118 * Math.cos(i * Math.PI / 4)], lig = ED.filter(e => !areaSel || e[0] === areaSel || e[1] === areaSel);
    const linhas = ED.map(e => { const [a, b] = [p(florDe(e[0])), p(florDe(e[1]))], on = !areaSel || lig.includes(e), m = [(a[0] + b[0]) / 2 * .6 + 185 * .4, (a[1] + b[1]) / 2 * .6 + 172 * .4]; return `<path class="fio ${e[2] === 'documentada' ? '' : 'exp'} ${on ? '' : 'off'}" d="M${a.map(v => v.toFixed(1)).join(' ')}Q${m.map(v => v.toFixed(1)).join(' ')} ${b.map(v => v.toFixed(1)).join(' ')}"/>`; }).join('');
    const flores = AR.map((a, i) => { const [x, y] = p(i), l = todos().filter(k => k.a === a), e = .72 + .38 * l.filter(explorado).length / l.length; return `<g role="button" tabindex="0" aria-pressed="${a === areaSel}" aria-label="${esc(a)}" data-a="area" data-x="${esc(a)}" class="${areaSel && a !== areaSel && !lig.some(k => k.includes(a)) ? 'off' : ''}"><circle class="alvo" cx="${x}" cy="${y}" r="40"/><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${e.toFixed(2)})">${Flor.cabeca(i, FLORES[i].cor, FLORES[i].miolo, FLORES[i].luz)}</g><text x="${x.toFixed(1)}" y="${(y + 47).toFixed(1)}">${curto(a)}</text></g>`; }).join('');
    return `<div class="dupla"><div>${topo('Jardim', '')}<p class="suave" style="margin:-10px 0 8px">Toque em uma flor para ver com o que ela se liga. Quanto mais você explora, mais ela cresce.</p><svg class="flor mapa" viewBox="0 0 370 350">${linhas}${flores}</svg></div>
      <div>${areaSel ? `<div class="topo" style="margin-bottom:12px"><h2>${esc(areaSel)}</h2><button class="bt leve" data-a="area" data-x="">Ver todas</button></div>` : '<h2 style="margin-bottom:12px">Ligações</h2>'}<ul class="lista ligas">${lig.map(e => `<li><div><h3>${esc(curto(e[0]))} e ${esc(curto(e[1]))}</h3><p>${esc(e[3])}</p><p class="peq suave">${e[2] === 'documentada' ? 'Relação documentada, linha cheia' : 'Caminho sugerido de estudo, linha tracejada'}</p></div></li>`).join('')}</ul></div></div>${areaSel ? `<section class="sec"><h2>Descobertas em ${esc(areaSel)}</h2>${listaItens(todos().filter(i => i.a === areaSel))}</section>` : ''}`;
  },
  descoberta(x) {
    const i = item(x);
    if (!i) return `<div class="vazio"><h2>Descoberta não encontrada</h2><a class="bt" href="#acervo">Ver o acervo</a></div>`;
    const s = estado(x), est = S.materias.find(m => m.conteudos.some(c => c.ref === x)), rel = todos().filter(k => k.a === i.a && k.id !== x).sort((p, q) => Math.abs(p.l - i.l) - Math.abs(q.l - i.l)).slice(0, 3), viz = ED.filter(e => e.includes(i.a));
    const parte = (t, v) => v ? `<h2>${t}</h2><p>${esc(v)}</p>` : '';
    return `<article class="ficha"><header><div class="retabulo">${arco(florDe(i.a))}</div><div class="cresce"><p class="suave">${esc(i.a)}, ${esc((i.s || i.t).toLowerCase())}</p><h1>${esc(i.n)}</h1><p class="suave peq" style="margin-top:8px">${[NV[i.l - 1], i.m + ' min', i.r, i.p].filter(Boolean).map(esc).join(' | ')}</p>${i.k ? `<p class="peq" style="margin-top:6px"><span class="selo">${esc(i.k)}</span></p>` : ''}</div></header>
      <div class="linha acoes">${est ? `<a class="bt" href="#m/${esc(est.id)}">Está em ${esc(est.nome)}</a>` : `<button class="bt pri" data-a="levar" data-x="${esc(x)}">Levar para os estudos</button>`}<button class="bt ${s === 'c' ? 'pri' : ''}" data-a="marcar" data-x="${esc(x)}" data-y="c" aria-pressed="${s === 'c'}">${s === 'c' ? 'Concluída' : 'Concluir'}</button><button class="bt ${s === 'i' ? 'pri' : ''}" data-a="marcar" data-x="${esc(x)}" data-y="i" aria-pressed="${s === 'i'}">${s === 'i' ? 'Iniciada' : 'Iniciar'}</button><button class="bt" data-a="favoritar" data-x="${esc(x)}" aria-pressed="${S.fav.includes(x)}">${S.fav.includes(x) ? 'Tirar das favoritas' : 'Favoritar'}</button>${x[0] === 'p' && S.proprias.includes(i) ? `<button class="bt leve" data-a="criar" data-x="${esc(x)}">Editar</button>` : ''}</div>
      <div class="prosa"><p class="abre">${esc(i.i)}</p>${parte('Contexto', i.e)}${parte('Por que importa', i.w)}${i.q ? `<p class="pergunta">${esc(i.q)}</p>` : ''}${parte('Para experimentar', i.v)}${i.f ? `<h2>Para ir mais fundo</h2><ul>${i.f.split(';').map(f => `<li>${esc(f.trim().replace(/\.$/, ''))}</li>`).join('')}</ul>` : ''}
      <h2>Minha anotação</h2><form data-f="anotar" data-x="${esc(x)}" style="display:grid;gap:12px"><textarea class="entrada" name="t" rows="4" aria-label="Minha anotação" placeholder="O que ficou dessa descoberta?">${esc(S.notes[x])}</textarea><div class="linha"><button class="bt">Salvar anotação</button><button class="bt leve" name="ideia" value="1">Salvar também em Ideias</button></div></form></div></article>
      ${viz.length ? `<section class="sec"><h2>Conversa com outras áreas</h2><ul class="lista ligas">${viz.slice(0, 3).map(e => `<li><div><h3>${esc(curto(e[0] === i.a ? e[1] : e[0]))}</h3><p>${esc(e[3])}</p></div></li>`).join('')}</ul></section>` : ''}
      ${rel.length ? `<section class="sec"><h2>Do mesmo canteiro</h2>${listaItens(rel)}</section>` : ''}`;
  },
  diario: () => topo('Diário', '') + `<form data-f="diario" class="cartao pilha"><fieldset class="sug"><legend>Hoje eu conto o que…</legend>${CADERNO.diary.campos.map(([k, n], i) => `<label><input type="radio" name="k" value="${k}" ${i ? '' : 'checked'}><span>${n.replace('O que ', '')}</span></label>`).join('')}</fieldset><textarea class="entrada" name="t" rows="4" required aria-label="Texto do diário" placeholder="Uma frase já vale."></textarea><div><button class="bt pri">Guardar no diário</button></div></form>` + listaCad('diary'),
  palavras() {
    const p = paraRever().length;
    return topo('Palavras', '', `<button class="bt pri" data-a="registro" data-t="vocab">${ic('mais')}Nova</button>`) + (p ? `<div class="recado" style="margin-bottom:22px"><h3>${p === 1 ? 'Uma palavra pede' : p + ' palavras pedem'} revisão</h3><p>Rever aos poucos, em dias espaçados, ajuda a não esquecer.</p><div><button class="bt" data-a="rever">Revisar agora</button></div></div>` : '') + listaCad('vocab');
  },
  ideias: () => topo('Ideias', '', `<button class="bt pri" data-a="registro" data-t="ideas">${ic('mais')}Nova</button>`) + listaCad('ideas'),
  colecao() {
    const v = { fav: 'favoritou', i: 'iniciou', c: 'concluiu', sorteio: 'sorteou', des: 'resolveu', nota: 'anotou em' }, f = S.fav.map(item).filter(Boolean).reverse(), c = todos().filter(i => estado(i.id) === 'c');
    return topo('Coleção', '') + `<h2 style="margin-bottom:14px">Favoritas</h2>${f.length ? listaItens(f) : '<p class="suave">Favorite uma descoberta para guardá-la aqui.</p>'}<section class="sec"><h2>Concluídas</h2>${c.length ? listaItens(c) : '<p class="suave">As descobertas concluídas aparecem aqui.</p>'}</section>${S.hist.length ? `<section class="sec"><h2>Últimos passos</h2><ul class="lista">${S.hist.slice(0, 15).map(h => `<li><span class="suave peq" style="width:64px">${new Date(h.t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}</span><span class="cresce">Você ${v[h.a] || 'abriu'} ${esc(h.x)}</span></li>`).join('')}</ul></section>` : ''}`;
  }
});
function achados() {
  const n = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), q = n(A.q.trim()), l = todos().filter(i => (!A.a || i.a === A.a) && (!A.t || i.t === A.t) && (!q || n([i.n, i.a, i.s, i.t, i.i, i.e, i.f, i.r].join(' ')).includes(q)));
  return l.length ? `<p class="suave peq" style="margin-bottom:12px">${l.length} ${l.length === 1 ? 'descoberta' : 'descobertas'}</p>${listaItens(l)}` : `<div class="vazio"><h2>Nada encontrado</h2><p>Tente outra palavra ou crie a sua própria descoberta.</p><button class="bt" data-a="criar">Criar descoberta</button></div>`;
}
/* revisão espaçada: 1, 3, 7, 14, 30 e 60 dias */
const PASSOS = [1, 3, 7, 14, 30, 60];
const paraRever = () => S.vocab.filter(x => x.w && (!x.rev || entre(x.rev, iso()) >= PASSOS[x.nv || 0]));
function listaCad(t) {
  const c = CADERNO[t].campos, l = S[t], vz = { diary: 'O que você escrever aparece aqui, do mais novo ao mais antigo.', vocab: 'Guarde palavras novas e o app lembra você de revê-las.', ideas: 'Perguntas, hipóteses e ideias soltas moram aqui.' };
  if (!l.length) return `<p class="suave" style="margin-top:24px">${vz[t]}</p>`;
  return `<div class="pilha" style="margin-top:24px;gap:0">${l.length > 5 ? `<input class="entrada" type="search" data-r="cad" placeholder="Buscar no caderno" aria-label="Buscar no caderno" style="margin-bottom:12px">` : ''}${l.map(x => `<article class="registro"><div class="cresce"><p class="peq suave">${quando(x) ? dataCurta(quando(x)) : ''}${x.ref && item(x.ref) ? `, <a href="#d/${esc(x.ref)}">${esc(item(x.ref).n)}</a>` : ''}</p>${t === 'diary' ? '' : `<h3 class="tit-reg">${esc(x[c[0][0]] || 'Sem título')}</h3>`}${c.slice(t === 'diary' ? 0 : 1).filter(k => x[k[0]]).map(k => `<p>${t === 'ideas' && k[0] === 'tx' ? '' : `<span class="suave">${esc(k[1].replace(/[:(].*/, '').trim())}:</span> `}${esc(x[k[0]])}</p>`).join('')}</div><button class="ic" data-a="registro" data-t="${t}" data-x="${esc(x.id)}" aria-label="Editar registro">${ic('lapis')}</button></article>`).join('')}</div>`;
}
const levarPara = (m, i) => { if (!m.conteudos.some(c => c.ref === i.id)) m.conteudos.push({ id: id(), titulo: i.n.slice(0, 200), tipo: i.t === 'Livro' ? 'Livro' : 'Descoberta', link: '', ref: i.id, feito: estado(i.id) === 'c', sem: '' }); if (!estado(i.id)) { S.st[i.id] = 'i'; registrar('i', i.n); } };

/* ---------- ações ---------- */
Object.assign(acoes, {
  outra() { S.daily = { d: iso(), id: sortear(IT.filter(i => i.id !== doDia().id)).id }; mudou(); },
  girar() {
    if (R.girando) return;
    escolher(); salvar();
    if (R.msg) { $('#resultado').innerHTML = resultado(); return; }
    /* seis voltas com atrito: começa rápida e perde força até parar */
    const alvo = R.res.l ? florDe(R.res.l[0].a) : Math.floor(Math.random() * 8), de = R.giro, atual = ((de % 360) + 360) % 360, tempo = 6000;
    R.giro += 360 * 6 + ((360 - alvo * 45 - atual) % 360 + 360) % 360 + Math.round(Math.random() * 30 - 15);
    R.girando = true; $('#resultado').innerHTML = '';
    const b = $('[data-a=girar]'), d = $('#disco'), seta = $('.roda .seta'); b.disabled = true; b.textContent = '...';
    const ate = R.giro, onde = t => de + (ate - de) * (1 - (1 - t) ** 2.6);
    d.style.transform = `rotate(${ate}deg)`;
    if (d.animate) {
      const giro = d.animate(Array.from({ length: 61 }, (_, i) => ({ transform: `rotate(${onde(i / 60)}deg)` })), { duration: tempo });
      let casa = Math.floor((de + 22.5) / 45);
      const bater = () => {
        const p = giro.effect.getComputedTiming().progress; if (p === null || !d.isConnected) return;
        const c = Math.floor((onde(p) + 22.5) / 45);
        if (c !== casa) { casa = c; seta.animate([{ transform: 'rotate(-20deg)' }, { transform: 'rotate(0)' }], { duration: 180, easing: 'ease-out' }); }
        requestAnimationFrame(bater);
      };
      requestAnimationFrame(bater);
    }
    setTimeout(() => {
      R.girando = false; const c = $('#resultado'), bt = $('[data-a=girar]'); if (!c) return;
      c.innerHTML = resultado(); bt.disabled = false; bt.textContent = 'Girar';
      c.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, tempo + 250);
  },
  pista(d) { PISTAS[d.x] = (PISTAS[d.x] || 0) + 1; desenhar(); },
  solucao(d) { SOLUCAO[d.x] = 1; desenhar(); },
  resolvi(d) { if (S.chal[d.x]) delete S.chal[d.x]; else { S.chal[d.x] = 1; registrar('des', CH.find(c => c.id === d.x).n); } mudou(); },
  area(d) { areaSel = areaSel === d.x ? '' : d.x; desenhar(); },
  favoritar(d) { const k = S.fav.indexOf(d.x); if (k >= 0) S.fav.splice(k, 1); else { S.fav.push(d.x); registrar('fav', item(d.x).n); } mudou(k >= 0 ? 'Saiu das favoritas.' : 'Guardada nas favoritas.'); },
  marcar(d) {
    if (S.st[d.x] === d.y) delete S.st[d.x]; else { S.st[d.x] = d.y; registrar(d.y, item(d.x).n); }
    const ok = S.st[d.x] === 'c'; S.materias.forEach(m => m.conteudos.forEach(c => { if (c.ref === d.x && c.feito !== ok) { c.feito = ok; c.sem = ok ? S.semestre.id : ''; } }));
    mudou(ok ? 'Mais uma descoberta concluída!' : '');
  },
  levar(d) {
    const i = item(d.x), tem = S.materias.some(m => m.nome === i.a);
    abrir(`<form data-f="levar" data-x="${esc(d.x)}">${jan('Levar para os estudos')}<p>${esc(i.n)} entra na lista de uma matéria sua.</p><label class="campo">Matéria<select name="m">${tem ? '' : `<option value="">Criar matéria: ${esc(i.a)}</option>`}${opcoes(ativas().map(m => [m.id, m.nome]), S.materias.find(m => m.nome === i.a)?.id || '')}</select></label><button class="bt pri">Adicionar</button></form>`);
  },
  levarJornada(d) {
    const j = JR.find(k => k.id === d.x); let m = S.materias.find(k => k.nome === j.n);
    if (!m) { m = criarMateria(j.n, florDe(item(j.s[0]).a)); S.materias.push(m); }
    m.pausada = false; j.s.forEach(s => levarPara(m, item(s))); location.hash = '#m/' + m.id; mudou('Jornada virou matéria. Coloque na grade quando quiser.');
  },
  criar(d) {
    const i = S.proprias.find(k => k.id === d.x) || { a: A.a || AR[0], t: 'Conceito', l: 1, m: 20 };
    const c = (n, r, a) => `<label class="campo">${r}${a ? `<textarea name="${n}" maxlength="5000" style="min-height:90px">${esc(i[n])}</textarea>` : `<input name="${n}" maxlength="200" value="${esc(i[n])}">`}</label>`;
    abrir(`<form data-f="criar" data-x="${esc(d.x || '')}">${jan(d.x ? 'Editar descoberta' : 'Nova descoberta')}<label class="campo">Nome<input name="n" required maxlength="200" value="${esc(i.n)}"></label><label class="campo">Em uma frase, o que é?<textarea name="i" required maxlength="2000" style="min-height:80px">${esc(i.i)}</textarea></label><div class="dois"><label class="campo">Área<select name="a">${opcoes(AR.map(a => [a, a]), i.a)}</select></label><label class="campo">Tipo<select name="t">${opcoes(TP.map(a => [a, a]), i.t)}</select></label><label class="campo">Nível<select name="l">${opcoes(NV.map((x, k) => [k + 1, x]), i.l)}</select></label><label class="campo">Minutos<input type="number" name="m" min="5" max="600" required value="${i.m}"></label></div><details class="filtros"><summary>Mais detalhes (opcional)</summary><div class="pilha">${c('e', 'Contexto', 1)}${c('w', 'Por que importa', 1)}${c('f', 'Livros e links, separados por ponto e vírgula')}${c('q', 'Pergunta para refletir')}${c('v', 'Para experimentar')}</div></details><div class="linha"><button class="bt pri">Salvar</button>${d.x ? `<button type="button" class="bt leve perigo" data-a="apagarPropria" data-x="${esc(d.x)}">Apagar</button>` : ''}</div></form>`);
  },
  apagarPropria(d) { confirmar('Apagar descoberta?', `${esc(item(d.x).n)} e a anotação dela não poderão ser recuperadas.`, 'Apagar', () => { S.proprias = S.proprias.filter(i => i.id !== d.x); S.fav = S.fav.filter(i => i !== d.x); S.drawn = S.drawn.filter(i => i !== d.x); delete S.st[d.x]; delete S.notes[d.x]; if (S.daily?.id === d.x) S.daily = null; R.res = null; location.hash = '#acervo'; mudou('Descoberta apagada.'); }); },
  registro(d) {
    const x = S[d.t].find(k => k.id === d.x) || {}, c = CADERNO[d.t].campos.filter(([k]) => d.t !== 'diary' || x[k]);
    abrir(`<form data-f="registro" data-t="${d.t}" data-x="${esc(d.x || '')}">${jan(d.x ? 'Editar' : 'Nova ' + CADERNO[d.t].nome)}${c.map(([k, n, curta], i) => `<label class="campo">${n}${curta ? `<input name="${k}" maxlength="300" value="${esc(x[k] ?? (k === 'ty' ? 'Ideia' : ''))}" ${i ? '' : 'required'}>` : `<textarea name="${k}" maxlength="20000" style="min-height:90px">${esc(x[k])}</textarea>`}</label>`).join('')}<div class="linha"><button class="bt pri">Salvar</button>${d.x ? `<button type="button" class="bt leve perigo" data-a="apagarRegistro" data-t="${d.t}" data-x="${esc(d.x)}">Apagar</button>` : ''}</div></form>`);
  },
  apagarRegistro(d) { confirmar('Apagar registro?', 'Ele não poderá ser recuperado.', 'Apagar', () => { S[d.t] = S[d.t].filter(x => x.id !== d.x); mudou('Registro apagado.'); }); },
  rever() {
    const x = paraRever()[0]; if (!x) { fechar(); return mudou('Tudo revisado por hoje!'); }
    abrir(`<div class="jan">${jan('Revisão')}<p class="suave">Você lembra o que significa?</p><p class="palavra">${esc(x.w)}</p><details class="filtros"><summary>Mostrar significado</summary><p>${esc(x.d || 'Sem definição guardada.')}</p>${x.ex ? `<p class="suave" style="margin-top:8px">${esc(x.ex)}</p>` : ''}</details><div class="linha"><button class="bt pri" data-a="revista" data-x="${esc(x.id)}" data-y="1">Lembrei</button><button class="bt" data-a="revista" data-x="${esc(x.id)}">Ainda não</button></div></div>`);
  },
  revista(d) { const x = S.vocab.find(k => k.id === d.x); x.nv = d.y ? Math.min(5, x.rev ? (x.nv || 0) + 1 : 0) : 0; x.rev = iso(); mudou(); acoes.rever(); },
  importar() { abrir(`<form data-f="importar">${jan('Trazer dados')}<p>Escolha um arquivo de backup ou cole o texto que o Atlas antigo mostra em Percurso, no botão Exportar.</p><label class="campo">Arquivo<input type="file" name="arq" accept=".json,application/json"></label><label class="campo">Ou cole aqui<textarea name="txt"></textarea></label><button class="bt pri">Continuar</button></form>`); },
  async instalar() { const i = instalar; instalar = null; await i.prompt(); desenhar(); }
});

/* ---------- formulários ---------- */
Object.assign(formularios, {
  levar(f, d) {
    const i = item(d.x); let m = mat(f.get('m')); if (!m) { m = criarMateria(i.a, florDe(i.a)); S.materias.push(m); }
    levarPara(m, i); fechar(); mudou(grade().aulas.some(a => a.mat === m.id) ? `Adicionada em ${m.nome}.` : `Adicionada em ${m.nome}. Falta colocar na grade.`);
  },
  anotar(f, d) {
    const t = f.get('t').trim(), i = item(d.x); if (t) S.notes[d.x] = t; else delete S.notes[d.x];
    if (t && f.has('ideia')) S.ideas.unshift({ id: 'x' + id(), quando: iso(), ty: 'Reflexão', ti: i.n, tx: t, ref: d.x });
    registrar('nota', i.n); salvar(); avisar(t && f.has('ideia') ? 'Salva aqui e em Ideias.' : 'Anotação salva.');
  },
  diario(f) { const t = f.get('t').trim(); if (!t) return avisar('Escreva alguma coisa antes de guardar.'); S.diary.unshift({ id: 'x' + id(), quando: iso(), [f.get('k')]: t }); mudou('Guardado no diário.'); },
  registro(f, d) {
    const v = Object.fromEntries(CADERNO[d.t].campos.filter(([k]) => f.has(k)).map(([k]) => [k, f.get(k).trim()])); if (!Object.values(v).some(Boolean)) return avisar('Preencha pelo menos um campo.');
    const x = S[d.t].find(k => k.id === d.x); if (x) Object.assign(x, v); else S[d.t].unshift({ id: 'x' + id(), quando: iso(), ...v, ...(d.t === 'vocab' ? { rev: '', nv: 0 } : {}) });
    fechar(); mudou('Salvo no caderno.');
  },
  criar(f, d) {
    const v = Object.fromEntries(['n', 'i', 'a', 't', 'e', 'w', 'f', 'q', 'v'].map(k => [k, f.get(k).trim()])); v.l = +f.get('l'); v.m = +f.get('m');
    if (!v.i) return avisar('Conte em uma frase o que é.');
    let i = S.proprias.find(k => k.id === d.x); if (i) Object.assign(i, v); else { i = { ...Object.fromEntries(K.map(k => [k, ''])), k: 'Criada por você', ...v, id: 'p' + id() }; S.proprias.unshift(i); }
    fechar(); location.hash = '#d/' + i.id; mudou('Descoberta salva.');
  },
  async importar(f) {
    let o; try { o = JSON.parse(f.get('arq')?.size ? await f.get('arq').text() : f.get('txt')); } catch { return avisar('Não consegui ler esses dados. Confira o arquivo ou o texto.'); }
    let n, velho = false;
    try { if (o && !o.v && Array.isArray(o.fav) && o.st) { velho = true; n = limparAtlas(o); } else { n = validar(o); if (!n.perfil) throw 0; } } catch { return avisar('Esses dados não parecem ser do Atlas.'); }
    const usar = () => { if (velho) { Object.assign(S, n, { proprias: S.proprias }); antigo = true; } else S = n; semVista = null; mudou('Dados trazidos com sucesso.'); };
    if (!S.perfil) { fechar(); return usar(); }
    confirmar('Substituir pelos dados trazidos?', velho ? 'As favoritas, o progresso das descobertas e o caderno deste aparelho serão trocados pelos do Atlas antigo. Matérias e grade continuam.' : 'Tudo o que está neste aparelho agora será trocado pelo backup.', 'Substituir', usar);
  }
});

/* ---------- filtros ---------- */
const aoFiltrar = e => {
  const k = e.target.dataset?.r; if (!k) return; const v = e.target.value;
  if (e.type === 'input') {
    if (k === 'q') { A.q = v; $('#achados').innerHTML = achados(); }
    if (k === 'cad') document.querySelectorAll('.registro').forEach(r => r.hidden = !r.textContent.toLowerCase().includes(v.trim().toLowerCase()));
    return;
  }
  if (k === 'a' || k === 't') { A[k] = v; $('#achados').innerHTML = achados(); }
  else if (k === 'm') R.m = +v; else if (k === 'rep') { S.rep = +v; salvar(); } else if (k.startsWith('f.')) R.f[k.slice(2)] = v;
};
document.addEventListener('input', aoFiltrar); document.addEventListener('change', aoFiltrar);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; if (S?.perfil && rota()[0] === 'eu' && !$('#dlg').open) desenhar(); });
