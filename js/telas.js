// Telas. Cada função devolve o HTML de uma tela; as ações ficam em app.js.
import { DEP, MUNDOS, SITUACOES, AREAS_SEC } from './departamentos.js';
import { ATLAS_AREAS, LAB_GROUPS } from './catalogs.js';
import { TRILHAS, DESAFIOS } from './acervo.js';
import { E, esc, simples, plural, iso, dia, somar, segunda, data, quando, reg, regs, abertos, privado, doDia, ocorre, feito, andamento, FICHAS, ficha, meu, explorada, proprias, fotoOk, nomeDep } from './nucleo.js';
import { telaSorteador } from './sorteador.js';

export const V = { filtros: {}, dia: iso(), mes: iso().slice(0, 7), semana: segunda(iso()), area: '', busca: '', lab: null, cartao: null, mesArquivo: iso().slice(0, 7), dica: {} };
const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const foto = d => `background-image:url(fotos/${d.foto}.webp);background-position:${d.pos || '50% 50%'}`;
const vazio = (t, p, b = '') => `<div class="vazio"><svg aria-hidden="true"><use href="#flor"/></svg><h3>${t}</h3><p>${p}</p>${b}</div>`;
const titulo = (t, extra = '') => `<div class="titulo"><h2>${t}</h2>${extra}</div>`;
const barra = r => { const a = andamento(r); return a ? `<span class="barra" role="img" aria-label="${a[0]} de ${a[1]} etapas"><i style="width:${a[0] / a[1] * 100}%"></i></span>` : ''; };
const opcoes = (l, v) => l.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}"${String(a) === String(v ?? '') ? ' selected' : ''}>${esc(b)}</option>`; }).join('');
const maiuscula = s => s ? s[0].toUpperCase() + s.slice(1) : '';

/* ---------- peças ---------- */
export function linha(r, { d, dep } = {}) {
  if (r.trancado) return '';
  const p = r.date && !d ? quando(r.date) + (r.repeat ? ' · repete' : '') : '', a = andamento(r), ok = feito(r, d || iso());
  const meta = [dep && nomeDep(r), r.category, r.type !== r.category && r.type, p, r.time, a && `${a[0]} de ${a[1]} etapas`, !d && !ok && r.status !== 'em andamento' && r.status].filter(Boolean).map(esc).join(' · ');
  return `<article class="reg${ok && r.environment === 'planner' ? ' feito' : ''}">${fotoOk(r.photo) ? `<a class="reg-foto" href="#/r/${esc(r.id)}" tabindex="-1" aria-hidden="true"><img src="${r.photo}" alt=""></a>` : ''}
  <a class="reg-texto" href="#/r/${esc(r.id)}"><h3>${esc(r.title)}</h3>${r.body ? `<p>${esc(r.body.slice(0, 220))}</p>` : ''}${meta ? `<small>${meta}</small>` : ''}${barra(r)}</a>
  ${['diario', 'vocabulario', 'glossario', 'laboratorio'].includes(r.section) ? '' : `<button class="redondo" data-a="marcar" data-x="${esc(r.id)}" data-d="${d || iso()}" aria-pressed="${ok}" aria-label="${ok ? 'Desmarcar' : 'Concluir'} ${esc(r.title)}"><svg><use href="#certo"/></svg></button>`}
  <button class="redondo" data-a="favoritar" data-x="${esc(r.id)}" aria-pressed="${!!r.favorite}" aria-label="Favoritar ${esc(r.title)}"><svg><use href="#coracao"/></svg></button></article>`;
}
const lista = (l, o) => l.length ? `<div class="regs">${l.map(r => linha(r, o)).join('')}</div>` : '';
const cartaoFoto = (href, d, legenda, extra = '') => `<a class="buque" href="${href}"><span class="buque-foto"><span style="${foto(d)}"></span></span><strong>${esc(legenda)}</strong>${extra ? `<em>${esc(extra)}</em>` : ''}</a>`;
export const cartaoFicha = f => `<a class="ficha${explorada(f) ? ' vista' : ''}" href="#/ficha/${esc(f.id)}"><small>${esc(f.subcategory || f.type)}</small><h3>${esc(f.title)}</h3><p>${esc(f.summary)}</p><small>${esc(f.difficulty)}${f.estimatedMinutes ? ` · ${f.estimatedMinutes} min` : ''}${explorada(f) ? ' · explorada' : ''}</small></a>`;
const filtro = k => V.filtros[k] ||= { q: '', cat: '', sit: '' };
export function listaFiltrada(env, sec) {
  const f = filtro(`${env}/${sec}`), d = DEP[env][sec], q = simples(f.q);
  let l = abertos(env, sec).filter(r => (!q || simples([r.title, r.body, r.category, r.type, ...Object.values(r.extra || {})].join(' ')).includes(q)) && (!f.cat || r.category === f.cat || r.type === f.cat) && (!f.sit || (f.sit === 'fav' ? r.favorite : r.status === f.sit)));
  if (!l.length) return abertos(env, sec).length ? '<p class="nada">Nada encontrado com esse filtro.</p>' : vazio('Ainda há espaço para começar.', 'Seu primeiro registro aparece aqui.', `<button class="botao" data-a="novo">${esc(d.novo)}</button>`);
  if (d.letras) {
    l.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')); const g = {};
    l.forEach(r => (g[(simples(r.title)[0] || '#').toUpperCase()] ||= []).push(r));
    return Object.entries(g).map(([k, v]) => `<section class="letra"><h2>${esc(k)}</h2><div class="verbetes">${v.map(r => `<a class="verbete" href="#/r/${esc(r.id)}"><h3>${esc(r.title)}</h3><p>${esc(r.body)}</p>${r.extra?.exemplo ? `<p><i>${esc(r.extra.exemplo)}</i></p>` : ''}</a>`).join('')}</div></section>`).join('');
  }
  if (sec === 'experiencias') return `<div class="buques">${l.map(r => `<a class="buque" href="#/r/${esc(r.id)}"><span class="buque-foto">${fotoOk(r.photo) ? `<img src="${r.photo}" alt="">` : `<span style="${foto(d)}"></span>`}</span><strong>${esc(r.title)}</strong><em>${r.date ? quando(r.date) : esc(r.category)}</em></a>`).join('')}</div>`;
  if (sec === 'estante') {
    const g = [['Agora', r => ['lendo', 'assistindo', 'estudando', 'explorando', 'em andamento'].includes(r.status)], ['Para depois', r => ['não explorado', 'planejado', 'pausado', 'revisitar'].includes(r.status)], ['Terminados', r => r.status === 'concluído']];
    return g.map(([t, c]) => { const x = l.filter(c); return x.length ? titulo(t, `<span>${x.length}</span>`) + lista(x) : ''; }).join('');
  }
  if (sec === 'diario') l.sort((a, b) => (b.date || b.createdAt).localeCompare(a.date || a.createdAt));
  return lista(l.sort((a, b) => sec === 'diario' ? 0 : (a.status === 'concluído') - (b.status === 'concluído')));
}
function painelLista(env, sec) {
  const f = filtro(`${env}/${sec}`), l = abertos(env, sec), cats = [...new Set(l.flatMap(r => [r.category, DEP[env][sec].tipos && r.type]).filter(Boolean))], sits = [...new Set(l.map(r => r.status).filter(Boolean))];
  return `${l.length > 3 ? `<div class="filtros"><input type="search" data-i="q" value="${esc(f.q)}" placeholder="Procurar aqui" aria-label="Procurar neste departamento">${cats.length > 1 ? `<select data-i="cat" aria-label="Categoria"><option value="">Todas as categorias</option>${opcoes(cats, f.cat)}</select>` : ''}<select data-i="sit" aria-label="Situação"><option value="">Qualquer situação</option><option value="fav"${f.sit === 'fav' ? ' selected' : ''}>Favoritos</option>${opcoes(sits.map(s => [s, maiuscula(s)]), f.sit)}</select></div>` : ''}<div id="lista">${listaFiltrada(env, sec)}</div>`;
}
const cofre = () => E.cofre.exists
  ? `<section class="cofre"><svg aria-hidden="true"><use href="#chave"/></svg><h2>Este departamento está trancado.</h2><p>Digite sua frase-senha para ler e escrever. Ele se tranca de novo quando você fecha o app.</p><form data-f="destrancar"><label>Frase-senha<input type="password" name="senha" autocomplete="current-password" required></label><button class="botao">Destrancar</button></form><button class="link" data-a="esqueci">Usar a chave de recuperação</button></section>`
  : `<section class="cofre"><svg aria-hidden="true"><use href="#chave"/></svg><h2>Um espaço só seu.</h2><p>Diário, autocuidado, espiritualidade e desenvolvimento ficam embaralhados no aparelho e só abrem com a sua frase-senha. Escolha uma frase longa que você não esqueça.</p><form data-f="criarCofre"><label>Frase-senha, com 12 letras ou mais<input type="password" name="senha" minlength="12" autocomplete="new-password" required></label><label>Repita a frase-senha<input type="password" name="outra" minlength="12" autocomplete="new-password" required></label><button class="botao">Criar meu cofre</button></form></section>`;

/* ---------- capa ---------- */
export function inicio() {
  const h = doDia(iso()).filter(r => !feito(r, iso()));
  return `<section class="heroi"><div class="heroi-foto" style="background-image:url(fotos/velas.webp)"></div><div class="heroi-texto"><h1>Há um mundo para viver e outro para descobrir</h1><p>Dois volumes da mesma obra: um jardim para a vida, uma biblioteca para a curiosidade.</p><div class="botoes"><a class="botao claro" href="#/planner/painel">Abrir o Planner</a><a class="botao vazado" href="#/atlas/gabinete">Explorar o Atlas</a></div></div></section>
  <section class="atelie faixa"><div><svg class="marca-g" aria-hidden="true"><use href="#o-logo"/></svg><h2>Bibliotheca<br><i>Artium et Scientiae</i></h2></div><div><p>Aqui, a vida interior, a escrita e os projetos moram num jardim. A curiosidade, as artes e as ciências, numa biblioteca.</p>${h.length ? `<p class="hoje-capa"><b>Para hoje:</b> ${h.slice(0, 3).map(r => `<a href="#/r/${esc(r.id)}">${esc(r.title)}</a>`).join(', ')}${h.length > 3 ? ` e mais ${h.length - 3}` : ''}.</p>` : ''}<a class="seta" href="#/planner/painel">Ver o meu dia <span aria-hidden="true">→</span></a></div></section>
  <div class="grega" aria-hidden="true"></div>
  <section class="faixa"><h2 class="grande">Edição de 2027, em dois volumes</h2><div class="buques tres">${cartaoFoto('#/planner/painel', { foto: 'tapete' }, 'Planner 2027', 'Volume I, o jardim particular')}${cartaoFoto('#/atlas/gabinete', { foto: 'barroco-azul', pos: '50% 60%' }, 'Atlas', 'Volume II, a biblioteca do conhecimento')}${cartaoFoto('#/central/calendario', { foto: 'zodiaco', pos: '70% 40%' }, 'Central', 'Calendário, pesquisa e projetos dos dois')}</div></section>
  <section class="reuniao"><div class="reuniao-texto"><h2 class="grande">A arte de descobrir ao acaso</h2><p>Gire a roda e receba um tema para explorar hoje. São ${FICHAS.length} fichas em vinte áreas do saber, além das suas.</p><a class="botao vazado" href="#/atlas/sorteador">Girar o Sorteador</a></div><div class="reuniao-foto" style="background-image:url(fotos/rosas.webp)"></div></section>
  <section class="notas faixa"><h2>Anote antes que fuja</h2><p>Vai direto para o seu Caderno, no Atlas.</p><form data-f="rapida"><input name="texto" required maxlength="2000" placeholder="Uma ideia, uma palavra, uma pergunta" aria-label="Sua anotação"><button class="botao claro">Guardar</button></form></section>
  <blockquote class="epigrafe">Um livro não se termina; atravessa-se.</blockquote>`;
}

/* ---------- planner ---------- */
const quadro = (h, corpo, acao = '') => `<section class="quadro">${titulo(h, acao)}${corpo}</section>`;
const departamentos = (env, fora) => `<div class="buques">${Object.entries(DEP[env]).filter(([k]) => !fora.includes(k)).map(([k, d]) => { const n = regs(env, k).length; return cartaoFoto(`#/${env}/${k}`, d, d.curto || d.nome, n ? plural(n, 'registro', 'registros') : ''); }).join('')}</div>`;
const habitosDia = d => abertos('planner', 'habitos').map(r => `<button class="habito" data-a="marcar" data-x="${esc(r.id)}" data-d="${d}" aria-pressed="${feito(r, d)}">${esc(r.title)}</button>`).join('');
const rapido = (d, t) => `<form class="linha-form" data-f="agendar" data-d="${d}"><input name="titulo" required maxlength="140" placeholder="${t}" aria-label="${t}"><input name="hora" type="time" aria-label="Horário"><button class="botao">Incluir</button></form>`;
function painel() {
  const h = iso(), hoje = doDia(h), hab = habitosDia(h);
  const antes = abertos('planner').filter(r => r.date && r.date < h && !r.repeat && ['rotina', 'estudos', 'projetos'].includes(r.section) && r.status !== 'concluído').sort((a, b) => b.date.localeCompare(a.date));
  return `<p class="frase">Você não precisa fazer tudo hoje. Escolha o que merece sua atenção; o restante pode esperar.</p><div class="duas">${quadro(`Hoje, ${data(h)}`, (lista(hoje, { d: h, dep: 1 }) || '<p class="nada">Nada marcado para hoje.</p>') + rapido(h, 'Incluir algo'))}${quadro('Hábitos de hoje', hab ? `<div class="habitos-dia">${hab}</div>` : '<p class="nada">Nenhum hábito ainda.</p>', `<a class="link" href="#/planner/habitos">Ver a semana</a>`)}</div>
  ${antes.length ? quadro('Ficou de antes', lista(antes.slice(0, 5), { dep: 1 })) : ''}${titulo('Seus departamentos')}${departamentos('planner', ['painel'])}`;
}
function rotina() {
  const s = V.semana, dias = Array.from({ length: 7 }, (_, i) => somar(s, i)), l = doDia(V.dia), sem = abertos('planner', 'rotina').filter(r => !r.date);
  return `<div class="semana-topo"><button class="redondo" data-a="semana" data-n="-7" aria-label="Semana anterior"><svg><use href="#esq"/></svg></button><h2>${data(s, { day: 'numeric', month: 'short' })} a ${data(dias[6], { day: 'numeric', month: 'short' })}</h2><button class="redondo" data-a="semana" data-n="7" aria-label="Próxima semana"><svg><use href="#dir"/></svg></button></div>
  <div class="semana">${dias.map(d => { const n = doDia(d).length; return `<button data-a="dia" data-d="${d}" aria-pressed="${d === V.dia}" class="${d === iso() ? 'hoje' : ''}"><small>${data(d, { weekday: 'short' }).replace('.', '')}</small><b>${+d.slice(8)}</b><i>${n || ''}</i></button>`; }).join('')}</div>
  ${quadro(maiuscula(data(V.dia, { weekday: 'long', day: 'numeric', month: 'long' })), (lista(l, { d: V.dia, dep: 1 }) || '<p class="nada">Dia livre.</p>') + rapido(V.dia, 'Incluir neste dia'))}${sem.length ? quadro('Sem data', lista(sem)) : ''}`;
}
function habitos() {
  const l = abertos('planner', 'habitos'), dias = Array.from({ length: 7 }, (_, i) => somar(V.semana, i)), h = iso();
  return `<div class="semana-topo"><button class="redondo" data-a="semana" data-n="-7" aria-label="Semana anterior"><svg><use href="#esq"/></svg></button><h2>${data(dias[0], { day: 'numeric', month: 'short' })} a ${data(dias[6], { day: 'numeric', month: 'short' })}</h2><button class="redondo" data-a="semana" data-n="7" aria-label="Próxima semana"><svg><use href="#dir"/></svg></button></div>
  ${l.length ? `<div class="tabela-habitos"><div class="cab"><span></span>${dias.map(d => `<span class="${d === h ? 'hoje' : ''}">${data(d, { weekday: 'narrow' })}<b>${+d.slice(8)}</b></span>`).join('')}</div>${l.map(r => `<div><a href="#/r/${esc(r.id)}">${esc(r.title)}<small>${(r.doneDates || []).filter(d => d.startsWith(h.slice(0, 7))).length} neste mês</small></a>${dias.map(d => `<button data-a="marcar" data-x="${esc(r.id)}" data-d="${d}" aria-pressed="${feito(r, d)}" aria-label="${esc(r.title)}, ${data(d)}"${d > h ? ' disabled' : ''}><svg><use href="#flor"/></svg></button>`).join('')}</div>`).join('')}</div><p class="nada">Marque quando acontecer. Dia vazio não conta contra você.</p>` : vazio('Que gesto você quer repetir?', 'Beber água, ler dez páginas, ligar para alguém.', '<button class="botao" data-a="novo">Novo hábito</button>')}`;
}
const perguntas = d => { const n = (V.dica[d.nome] ?? dia(iso()).getDate()) % d.perguntas.length; return `<section class="pergunta"><small>Para começar a escrever</small><p>${esc(d.perguntas[n])}</p><div class="botoes"><button class="botao" data-a="responder" data-x="${esc(d.perguntas[n])}">Escrever sobre isso</button><button class="link" data-a="outraPergunta" data-x="${esc(d.nome)}">Outra pergunta</button></div></section>`; };
function arquivo() {
  const m = V.mesArquivo, em = r => (r.date || iso(new Date(r.createdAt || r.updatedAt))).slice(0, 7) === m, l = abertos().filter(em), c = {}, hab = abertos('planner', 'habitos').reduce((n, r) => n + (r.doneDates || []).filter(d => d.startsWith(m)).length, 0);
  l.forEach(r => { c[nomeDep(r)] = (c[nomeDep(r)] || 0) + 1; });
  return `<div class="filtros"><label>Mês<input type="month" data-i="mesArquivo" value="${m}"></label><button class="botao vazado" data-a="imprimir">Imprimir ou salvar em PDF</button></div>
  ${quadro(maiuscula(data(m + '-01', { month: 'long', year: 'numeric' })), l.length || hab ? `<ul class="contagem">${Object.entries(c).map(([k, n]) => `<li><b>${n}</b>${esc(k)}</li>`).join('')}${hab ? `<li><b>${hab}</b>hábitos marcados</li>` : ''}</ul>${lista(l, { dep: 1 })}` : '<p class="nada">Nenhum registro neste mês.</p>')}
  ${quadro('Lixeira', E.lixo.length ? `<div class="regs">${E.lixo.map(r => `<article class="reg"><div class="reg-texto"><h3>${esc(r.title)}</h3><small>${esc(nomeDep(r))}</small></div><button class="link" data-a="recuperar" data-x="${esc(r.id)}">Recuperar</button></article>`).join('')}</div>` : '<p class="nada">A lixeira está vazia.</p>')}`;
}

/* ---------- atlas ---------- */
const doDiaFicha = () => FICHAS[Math.floor(dia(iso()).getTime() / 864e5) % FICHAS.length];
function gabinete() {
  const f = doDiaFicha(), v = FICHAS.filter(explorada).length, j = abertos('atlas', 'jornadas').filter(r => r.status !== 'concluído');
  return `<section class="destaque"><div><small>Descoberta do dia · ${esc(f.area)}</small><h2 class="grande">${esc(f.title)}</h2><p>${esc(f.summary)}</p><a class="botao claro" href="#/ficha/${f.id}">Ler a ficha</a></div></section>
  <ul class="contagem"><li><b>${v}</b>de ${FICHAS.length} fichas exploradas</li><li><b>${regs('atlas', 'vocabulario').length}</b>palavras guardadas</li><li><b>${regs('atlas', 'estante').length}</b>itens na estante</li><li><b>${paraRever().length}</b>para rever hoje</li></ul>
  ${j.length ? quadro('Jornadas em andamento', lista(j.slice(0, 3))) : ''}${titulo('Galerias')}${departamentos('atlas', ['gabinete', 'ajuda'])}`;
}
export function fichasFiltradas() {
  const q = simples(V.busca), l = FICHAS.filter(f => (!V.area || f.area === V.area) && (!q || simples([f.title, f.summary, f.area, f.subcategory, f.region].join(' ')).includes(q))), m = proprias().filter(r => (!V.area || r.category === V.area) && (!q || simples(r.title + r.body).includes(q)));
  return (m.length ? titulo('Suas descobertas') + lista(m) : '') + (l.length ? `${titulo(V.area ? esc(V.area) : 'Todo o acervo', `<span>${plural(l.length, 'ficha', 'fichas')}</span>`)}<div class="fichas">${l.map(cartaoFicha).join('')}</div>` : m.length ? '' : '<p class="nada">Nada encontrado.</p>');
}
const descobertas = () => `<div class="filtros"><input type="search" data-i="busca" value="${esc(V.busca)}" placeholder="Procurar no acervo" aria-label="Procurar no acervo"></div><details class="areas"${V.area ? '' : ' open'}><summary>Vinte áreas para percorrer</summary><div>${ATLAS_AREAS.map((a, i) => { const l = FICHAS.filter(f => f.area === a); return `<button data-a="area" data-n="${i}" aria-pressed="${V.area === a}"><b>${i + 1}</b><span>${esc(a)}</span><small>${l.filter(explorada).length}/${l.length}</small></button>`; }).join('')}</div></details><div id="lista">${fichasFiltradas()}</div>`;
export function telaFicha(id) {
  const f = ficha(id); if (!f) return naoAchei();
  const r = meu(f), v = explorada(f), n = regs('atlas', 'caderno').filter(x => x.fichaId === f.id), outras = FICHAS.filter(x => x.area === f.area && x.id !== f.id).slice(0, 3);
  return `<article class="leitura"><a class="link" href="#/atlas/descobertas">← Descobertas</a><small class="sobre">${esc(f.area)}</small><h1>${esc(f.title)}</h1><p class="meta">${[f.type, f.difficulty, f.estimatedMinutes && f.estimatedMinutes + ' min', f.period, f.region].filter(Boolean).map(esc).join(' · ')}</p><p class="abre">${esc(f.summary)}</p>${f.details ? `<p>${esc(f.details)}</p>` : ''}${f.why ? `<h2>Por que importa</h2><p>${esc(f.why)}</p>` : ''}
  <div class="botoes"><button class="botao" data-a="explorar" data-x="${f.id}" aria-pressed="${v}">${v ? 'Explorada' : 'Marcar como explorada'}</button><button class="botao vazado" data-a="favFicha" data-x="${f.id}" aria-pressed="${!!r?.favorite}">${r?.favorite ? 'Nos favoritos' : 'Favoritar'}</button><button class="botao vazado" data-a="revisitar" data-x="${f.id}" aria-pressed="${r?.status === 'revisitar'}">${r?.status === 'revisitar' ? 'Marcada para rever' : 'Rever depois'}</button></div>
  <section class="pergunta"><small>Pergunta para investigar</small><p>${esc(f.question)}</p><form data-f="anotarFicha" data-x="${f.id}"><textarea name="texto" rows="4" required placeholder="Desenvolva suas ideias" aria-label="Sua resposta"></textarea><button class="botao">Guardar no Caderno</button></form></section>
  ${n.length ? titulo('Suas anotações') + lista(n) : ''}${f.activity ? `<h2>Experimente</h2><p>${esc(f.activity)}</p>` : ''}<h2>Para aprofundar</h2><p>${esc(f.references)}</p>${f.evidence ? `<p class="meta">${esc(f.evidence)}</p>` : ''}</article>${outras.length ? `<div class="mais">${titulo('Na mesma área')}<div class="fichas">${outras.map(cartaoFicha).join('')}</div></div>` : ''}`;
}
function jornadas() {
  const l = abertos('atlas', 'jornadas'), usadas = new Set(l.map(r => r.trilha));
  return `${l.length ? painelLista('atlas', 'jornadas') : ''}${titulo('Percursos prontos')}<div class="fichas">${TRILHAS.filter(t => !usadas.has(t.id)).map(t => `<article class="ficha"><small>${plural(t.items.length, 'parada', 'paradas')}</small><h3>${esc(t.title)}</h3><p>${esc(t.goal)}</p><button class="botao vazado" data-a="comecar" data-x="${t.id}">Começar</button></article>`).join('')}</div>`;
}
function laboratorio() {
  const l = V.lab, h = abertos('atlas', 'laboratorio');
  return `<div class="filtros"><label>Intensidade<select data-i="nivel">${opcoes(['Leve', 'Intermediária', 'Desafiadora'], V.nivel)}</select></label><label>Duração<select data-i="duracao">${opcoes(['5 minutos', '15 minutos', '30 minutos', 'Flexível'], V.duracao)}</select></label><button class="botao" data-a="lab">Sortear atividade</button><button class="botao vazado" data-a="lab" data-x="ferias">Minha mente precisa de férias</button></div>
  ${l ? `<section class="pergunta" id="atividade"><small>${esc(l.grupo)}${l.desafio ? '' : ` · ${esc(V.nivel || 'Leve')} · ${esc(V.duracao || '5 minutos')}`}</small><h2>${esc(l.nome)}</h2><p>${esc(l.texto)}</p>${l.desafio ? `${l.desafio.hints.slice(0, l.pistas).map(p => `<p class="pista">Pista: ${esc(p)}</p>`).join('')}${l.resposta ? `<p class="resposta">${esc(l.desafio.answer)}</p><p class="meta">Erro comum: ${esc(l.desafio.mistake)}</p>` : `<div class="botoes">${l.pistas < l.desafio.hints.length ? '<button class="link" data-a="pista">Ver uma pista</button>' : ''}<button class="link" data-a="resposta">Ver a resposta</button></div>`}` : ''}<form data-f="lab"><textarea name="texto" rows="5"${l.livre ? '' : ' required'} placeholder="Desenvolva suas ideias" aria-label="Sua resposta">${esc(l.rascunho || '')}</textarea><button class="botao">Guardar resposta</button></form></section>` : ''}
  <div class="grupos">${LAB_GROUPS.map(g => `<section><h2>${esc(g.group)}</h2><div class="fitas">${g.items.map(x => `<button data-a="lab" data-x="${esc(x)}">${esc(x)}</button>`).join('')}</div></section>`).join('')}<section><h2>Desafios com resposta</h2><div class="fitas">${DESAFIOS.map(x => `<button data-a="lab" data-x="${x.id}">${esc(x.title)}</button>`).join('')}</div></section></div>${h.length ? titulo('Suas respostas') + lista(h) : ''}`;
}
export const paraRever = () => abertos('atlas').filter(r => ['vocabulario', 'glossario'].includes(r.section) && r.body && (r.review?.next || '') <= iso());
function revisoes() {
  const l = paraRever(), r = reg(V.cartao?.id) || l[0], fav = abertos().filter(x => x.favorite), rev = abertos().filter(x => x.status === 'revisitar');
  return `${r && l.includes(r) ? `<section class="pergunta cartao"><small>${plural(l.length, 'cartão', 'cartões')} para hoje · ${esc(nomeDep(r))}</small><h2>${esc(r.title)}</h2>${V.cartao?.aberto ? `<p>${esc(r.body)}</p>${r.extra?.exemplo ? `<p><i>${esc(r.extra.exemplo)}</i></p>` : ''}<div class="botoes"><button class="botao" data-a="lembrei" data-x="${esc(r.id)}">Lembrei</button><button class="botao vazado" data-a="esquecida" data-x="${esc(r.id)}">Ainda não</button></div>` : '<button class="botao" data-a="virar" data-x="' + esc(r.id) + '">Virar o cartão</button>'}</section>` : vazio(regs('atlas', 'vocabulario').length ? 'Nada para rever hoje.' : 'Os cartões nascem do Vocabulário.', 'Palavras e conceitos voltam em intervalos cada vez maiores, até ficarem na memória.', '<a class="botao" href="#/atlas/vocabulario">Abrir o Vocabulário</a>')}
  ${rev.length ? titulo('Para revisitar') + lista(rev, { dep: 1 }) : ''}${fav.length ? titulo('Favoritos') + lista(fav, { dep: 1 }) : ''}`;
}
function calendario() {
  const m = V.mes, ini = segunda(m + '-01'), semanas = Math.ceil(((dia(m + '-01').getDay() + 6) % 7 + new Date(+m.slice(0, 4), +m.slice(5), 0).getDate()) / 7);
  const sel = V.dia, l = doDia(sel);
  return `<div class="semana-topo"><button class="redondo" data-a="mes" data-n="-1" aria-label="Mês anterior"><svg><use href="#esq"/></svg></button><h2>${maiuscula(data(m + '-01', { month: 'long', year: 'numeric' }))}</h2><button class="redondo" data-a="mes" data-n="1" aria-label="Próximo mês"><svg><use href="#dir"/></svg></button></div>
  <div class="mes"><div class="mes-cab" aria-hidden="true">${['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(x => `<span>${x}</span>`).join('')}</div>${Array.from({ length: semanas * 7 }, (_, i) => { const d = somar(ini, i), x = doDia(d); return `<button data-a="dia" data-d="${d}" aria-pressed="${d === sel}" aria-label="${data(d)}${x.length ? ', ' + plural(x.length, 'registro', 'registros') : ''}" class="${d.slice(0, 7) !== m ? 'fora' : ''}${d === iso() ? ' hoje' : ''}"><b>${+d.slice(8)}</b>${x.slice(0, 2).map(r => `<span>${esc(r.title)}</span>`).join('')}${x.length ? `<i>${x.length}</i>` : ''}</button>`; }).join('')}</div>
  ${quadro(maiuscula(data(sel, { weekday: 'long', day: 'numeric', month: 'long' })), (lista(l, { d: sel, dep: 1 }) || '<p class="nada">Nada neste dia.</p>') + rapido(sel, 'Incluir neste dia'))}${E.regs.some(r => r.trancado) ? '<p class="nada">Os registros do cofre só aparecem com ele destrancado.</p>' : ''}`;
}
function ajuda() {
  return `<div class="leitura"><p class="abre">São dois volumes e uma mesa em comum. O Planner cuida do que você vive; o Atlas, do que você descobre; a Central junta os dois.</p><h2>Onde fica o que você escreve</h2><p>Tudo fica guardado neste aparelho. Em Configurações você baixa uma cópia de segurança e pode abri-la em outro celular ou computador.</p><h2>O que é o cofre</h2><p>Diário, Autocuidado, Espiritualidade e Desenvolvimento só abrem com a sua frase-senha. Sem ela e sem a chave de recuperação, ninguém consegue abrir, nem quem fez o site.</p><h2>De onde vêm os sorteios</h2><p>Do acervo de ${FICHAS.length} fichas, da sua Estante, das Jornadas e das descobertas que você criar.</p></div>${titulo('Atlas')}<dl class="mapa">${Object.values(DEP.atlas).map(d => `<div><dt>${d.nome}</dt><dd>${d.desc}</dd></div>`).join('')}</dl>${titulo('Planner')}<dl class="mapa">${Object.values(DEP.planner).map(d => `<div><dt>${d.nome}</dt><dd>${d.desc}</dd></div>`).join('')}</dl>`;
}

/* ---------- central ---------- */
export function resultados() {
  const q = simples(V.busca.trim()); if (q.length < 2) return '<p class="nada">Digite pelo menos duas letras.</p>';
  const r = abertos().filter(x => simples([x.title, x.body, x.category, x.type, ...Object.values(x.extra || {})].join(' ')).includes(q)), f = FICHAS.filter(x => simples([x.title, x.summary, x.details, x.area, x.subcategory].join(' ')).includes(q));
  return (r.length ? titulo('Seus registros', `<span>${r.length}</span>`) + lista(r, { dep: 1 }) : '') + (f.length ? titulo('No acervo', `<span>${f.length}</span>`) + `<div class="fichas">${f.map(cartaoFicha).join('')}</div>` : '') || '<p class="nada">Nada encontrado.</p>';
}
const pesquisa = () => `<div class="filtros"><input type="search" data-i="global" value="${esc(V.busca)}" placeholder="Título, texto ou categoria" aria-label="Pesquisar em tudo"></div>${E.regs.some(r => r.trancado) ? '<p class="nada">Os registros do cofre só entram na pesquisa com ele destrancado.</p>' : ''}<div id="lista">${resultados()}</div>`;
const juntar = (secs, t, p) => { const g = secs.map(([e, s]) => [e, s, abertos(e, s)]).filter(x => x[2].length); return g.length ? g.map(([e, s, l]) => titulo(DEP[e][s].nome, `<a class="link" href="#/${e}/${s}">Abrir</a>`) + lista(l)).join('') : vazio(t, p); };
export const V_ATIV = { l: [] };
const historico = () => V_ATIV.l.length ? `<div class="regs">${V_ATIV.l.map(a => { const r = reg(a.recordId) || E.lixo.find(x => x.id === a.recordId); return `<article class="reg"><div class="reg-texto"><h3>${a.action === 'delete' ? 'Retirou' : 'Guardou'} ${r ? esc(r.title) : 'um registro'}</h3><small>${esc(nomeDep(a))} · ${new Date(a.createdAt).toLocaleString('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })}</small></div></article>`; }).join('')}</div>` : vazio('Seu histórico começa agora.', 'Cada registro guardado aparece aqui.');
export const V_CONF = { l: [] };
const conflitos = () => V_CONF.l.length ? `<div class="regs">${V_CONF.l.map(c => `<article class="reg"><div class="reg-texto"><h3>${esc(c.local?.title || c.id)}</h3><small>${new Date(c.createdAt).toLocaleString('pt-BR')}</small></div><button class="botao" data-a="conflito" data-x="${esc(c.id)}" data-n="local">Ficar com a minha</button><button class="botao vazado" data-a="conflito" data-x="${esc(c.id)}" data-n="remote">Ficar com a da nuvem</button></article>`).join('')}</div>` : vazio('Nenhum conflito.', 'Eles só aparecem quando você usa a nuvem em mais de um aparelho.');

/* ---------- registro aberto ---------- */
export function telaRegistro(id) {
  const r = reg(id); if (!r) return naoAchei(); if (r.trancado) return `<div class="leitura">${cofre()}</div>`;
  const d = DEP[r.environment]?.[r.section] || { nome: r.section }, a = andamento(r), ligados = (r.links || []).map(reg).filter(x => x && !x.trancado), voltam = abertos().filter(x => (x.links || []).includes(id) && !(r.links || []).includes(x.id));
  return `<article class="leitura"><a class="link" href="#/${esc(r.environment)}/${esc(r.section)}">← ${esc(d.curto || d.nome)}</a><small class="sobre">${esc([r.type, r.category].filter((x, i, l) => x && l.indexOf(x) === i).join(' · ') || d.nome)}</small><h1>${esc(r.title)}</h1><p class="meta">${[r.date && maiuscula(data(r.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })), r.time, { dia: 'todo dia', semana: 'toda semana', mes: 'todo mês' }[r.repeat], r.difficulty, r.estimatedMinutes && r.estimatedMinutes + ' min', r.period, r.region].filter(Boolean).map(esc).join(' · ')}</p>
  ${fotoOk(r.photo) ? `<img class="foto" src="${r.photo}" alt="Foto de ${esc(r.title)}">` : ''}${r.body ? `<p class="corpo-texto">${esc(r.body)}</p>` : ''}${Object.entries(r.extra || {}).filter(x => x[1]).map(([k, v]) => `<h2>${esc((d.extra || []).find(e => e[0] === k)?.[1] || k)}</h2><p class="corpo-texto">${esc(v)}</p>`).join('')}
  ${a ? `<h2>Etapas, ${a[0]} de ${a[1]}</h2>${barra(r)}<ul class="passos">${r.steps.map((s, i) => `<li class="${s.ok ? 'feito' : ''}"><button class="redondo" data-a="passo" data-x="${esc(id)}" data-n="${i}" aria-pressed="${!!s.ok}" aria-label="${s.ok ? 'Desmarcar' : 'Concluir'} ${esc(s.t)}"><svg><use href="#certo"/></svg></button>${s.ficha && ficha(s.ficha) ? `<a href="#/ficha/${esc(s.ficha)}">${esc(s.t)}</a>` : `<span>${esc(s.t)}</span>`}</li>`).join('')}</ul>` : ''}
  ${r.question ? `<h2>Pergunta para investigar</h2><p>${esc(r.question)}</p>` : ''}${r.references ? `<h2>Referências</h2><p>${esc(r.references)}</p>` : ''}
  ${r.section === 'laboratorio' ? '' : `<label class="situacao">Situação<select data-i="situacao" data-x="${esc(id)}">${opcoes([...new Set([...(SITUACOES[r.environment] || SITUACOES.planner), r.status].filter(Boolean))].map(s => [s, maiuscula(s)]), r.status)}</select></label>`}
  <div class="botoes"><button class="botao" data-a="editar" data-x="${esc(id)}">Editar</button><button class="botao vazado" data-a="favoritar" data-x="${esc(id)}" aria-pressed="${!!r.favorite}">${r.favorite ? 'Nos favoritos' : 'Favoritar'}</button><button class="botao vazado" data-a="relacionar" data-x="${esc(id)}">Relacionar</button><button class="link" data-a="remover" data-x="${esc(id)}">Mover para a lixeira</button></div>
  ${ligados.length || voltam.length ? titulo('Relacionados') + lista([...ligados, ...voltam], { dep: 1 }) : ''}</article>`;
}
const naoAchei = () => vazio('Esta página não existe mais.', 'O registro pode estar na lixeira, no Arquivo do Planner.', '<a class="botao" href="#/">Voltar ao início</a>');

/* ---------- mundo ---------- */
export function mundo(env, sec) {
  const d = DEP[env][sec], ids = Object.keys(DEP[env]), tranca = env === 'planner' && privado({ environment: env, section: sec }) && !E.cofre.unlocked;
  const claros = env === 'planner' && privado({ environment: env, section: sec }) && E.cofre.unlocked ? regs(env, sec).filter(r => !r.encrypted).length : 0;
  const especiais = { painel, rotina, habitos, arquivo, gabinete, sorteador: telaSorteador, descobertas, jornadas, laboratorio, revisoes, ajuda, pesquisa, historico, conflitos,
    calendario,
    biblioteca: () => juntar([['atlas', 'estante'], ['atlas', 'caderno'], ['planner', 'literario'], ['planner', 'estudos'], ['atlas', 'descobertas']], 'A biblioteca ainda está vazia.', 'Itens da Estante, do Caderno, da Escrita e dos Estudos aparecem aqui.') };
  if (env === 'central') especiais.projetos = () => juntar([['planner', 'projetos'], ['planner', 'literario'], ['atlas', 'jornadas']], 'Nenhum projeto ainda.', 'Projetos do Planner e jornadas do Atlas aparecem aqui.');
  const corpo = tranca ? cofre() : `${claros ? `<section class="pergunta"><small>Atenção à privacidade</small><p>${plural(claros, 'registro antigo está', 'registros antigos estão')} fora do cofre.</p><button class="botao" data-a="migrar">Guardar no cofre agora</button></section>` : ''}${d.perguntas ? perguntas(d) : ''}${especiais[sec] ? especiais[sec]() : painelLista(env, sec)}`;
  return `<header class="capa"><div class="capa-foto" style="${foto(d)}"></div><div class="capa-texto"><small>${MUNDOS[env].nome} · Capítulo ${ROM[ids.indexOf(sec)]}</small><h1>${d.nome}</h1><p>${d.desc}</p>${d.novo && !tranca ? `<button class="botao claro" data-a="novo">${d.novo}</button>` : ''}</div></header>
  <div class="miolo"><nav class="capitulos" aria-label="Capítulos: ${MUNDOS[env].nome}"><p>${MUNDOS[env].lema}</p>${ids.map(k => `<a href="#/${env}/${k}"${k === sec ? ' aria-current="page"' : ''}>${DEP[env][k].curto || DEP[env][k].nome}</a>`).join('')}</nav><div class="folha" data-sec="${sec}">${corpo}</div></div>`;
}

/* ---------- configurações e conta ---------- */
export const NUVEM = { ligada: false, email: '', msg: '' };
export function configuracoes() {
  const c = E.cofre;
  return `<div class="leitura larga"><small class="sobre">Bibliotheca</small><h1>Configurações</h1><div class="duas">
  ${quadro('Seus dados', `<p>Os registros ficam neste aparelho. Baixe uma cópia de vez em quando e guarde em outro lugar.</p><div class="botoes"><button class="botao" data-a="exportar">Baixar cópia de segurança</button><button class="botao vazado" data-a="csv">Baixar planilha CSV</button></div><label>Abrir uma cópia de segurança (JSON)<input type="file" accept="application/json,.json" data-i="importar"></label><label>Trazer registros de uma planilha CSV<input type="file" accept="text/csv,.csv" data-i="importarCsv"></label><p class="meta">A cópia do site antigo abre aqui. A planilha não inclui o que está no cofre.</p>`)}
  ${quadro('Cofre', !c.exists ? '<p>Ainda não existe. Ele é criado quando você entra no Diário, em Autocuidado, Espiritualidade ou Desenvolvimento.</p><a class="botao vazado" href="#/planner/diario">Criar no Diário</a>' : c.unlocked ? '<p>Destrancado nesta sessão.</p><button class="botao" data-a="trancar">Trancar agora</button><form data-f="trocarSenha"><label>Nova frase-senha<input type="password" name="senha" minlength="12" autocomplete="new-password" required></label><button class="botao vazado">Trocar frase-senha</button></form>' : '<p>Trancado.</p><a class="botao" href="#/planner/diario">Destrancar</a><button class="link" data-a="esqueci">Usar a chave de recuperação</button>')}
  ${quadro('Nuvem', NUVEM.ligada ? `<p>${NUVEM.email ? 'Conectada como ' + esc(NUVEM.email) + '.' : 'Entre na conta para sincronizar entre aparelhos.'}</p><div class="botoes">${NUVEM.email ? '<button class="botao" data-a="sincronizar">Sincronizar agora</button><button class="link" data-a="sair">Encerrar sessão</button>' : '<a class="botao" href="#/conta">Entrar na conta</a>'}</div><p class="meta" role="status">${esc(NUVEM.msg)}</p>` : '<p>A sincronização entre aparelhos ainda não foi ligada neste site. Até lá, use a cópia de segurança para levar seus registros de um aparelho a outro.</p>')}
  ${quadro('Instalar', '<p>No celular, abra o menu do navegador e escolha “Adicionar à tela inicial”. A Bibliotheca funciona sem internet depois da primeira visita.</p><button class="botao" id="instalar" data-a="instalar" hidden>Instalar</button>')}</div></div>`;
}
export const conta = () => `<div class="leitura"><small class="sobre">Acesso</small><h1>Entrar na conta</h1>${NUVEM.ligada ? `<form data-f="entrar"><label>E-mail<input type="email" name="email" autocomplete="username" required></label><label>Senha<input type="password" name="senha" autocomplete="current-password" minlength="8" required></label><button class="botao">Entrar</button><button type="button" class="link" data-a="esqueciConta">Esqueci minha senha</button></form><h2>Depois de abrir o link de recuperação</h2><form data-f="novaSenha"><label>Nova senha<input type="password" name="senha" autocomplete="new-password" minlength="8" required></label><button class="botao vazado">Atualizar senha</button></form><p class="meta" role="status">${esc(NUVEM.msg)}</p>` : '<p>A conta só é necessária para usar a nuvem, que ainda não foi ligada neste site. Tudo funciona sem ela, com os registros guardados neste aparelho.</p><a class="botao" href="#/">Voltar ao início</a>'}</div>`;

/* ---------- formulário ---------- */
export function formulario(env, sec, r, inicial = {}) {
  const d = DEP[env][sec] || {}, x = r || inicial, tem = c => (d.campos || '').split(' ').includes(c), usaArea = AREAS_SEC.has(sec), f = (l, h) => `<label>${l}${h}</label>`;
  return `<form data-f="registro" data-x="${esc(r?.id || '')}" data-env="${env}" data-sec="${sec}"><header><h2>${r ? 'Editar' : esc(d.novo || 'Novo registro')}</h2><button type="button" class="redondo" data-a="fechar" aria-label="Fechar"><svg><use href="#x"/></svg></button></header>
  ${f(d.rotTitulo || 'Título', `<input name="title" required maxlength="140" value="${esc(x.title)}">`)}${f(d.rotCorpo || 'Texto', `<textarea name="body" rows="${['diario', 'literario', 'caderno', 'desenvolvimento'].includes(sec) ? 10 : 4}">${esc(x.body)}</textarea>`)}
  ${(d.extra || []).map(([k, l]) => f(l, `<input name="extra.${k}" value="${esc(x.extra?.[k])}">`)).join('')}
  ${usaArea ? f('Área', `<select name="category"><option value="">Escolha uma área</option>${opcoes([...new Set([...ATLAS_AREAS, x.category].filter(Boolean))], x.category)}</select>`) : d.tipos && sec === 'estante' ? '' : f('Categoria', `<input name="category" list="cats" maxlength="80" value="${esc(x.category)}" placeholder="${esc((d.cats || []).slice(0, 3).join(', '))}"><datalist id="cats">${(d.cats || []).map(c => `<option value="${esc(c)}">`).join('')}</datalist>`)}
  ${d.tipos ? f('Tipo', `<select name="type">${opcoes([['', 'Escolha um tipo'], ...new Set([...d.tipos, x.type].filter(Boolean))], x.type)}</select>`) : ''}
  ${tem('data') ? `<div class="par">${f(d.prazo ? 'Prazo' : 'Data', `<input type="date" name="date" value="${esc(x.date)}">`)}${tem('hora') ? f('Horário', `<input type="time" name="time" value="${esc(x.time)}">`) : ''}</div>` : ''}${tem('repete') ? f('Repetir', `<select name="repeat">${opcoes([['', 'Não repete'], ['dia', 'Todo dia'], ['semana', 'Toda semana'], ['mes', 'Todo mês']], x.repeat)}</select>`) : ''}
  ${tem('passos') ? f('Etapas, uma por linha', `<textarea name="steps" rows="4">${esc((x.steps || []).map(s => s.t).join('\n'))}</textarea>`) : ''}
  ${tem('foto') ? `${f('Foto', '<input type="file" name="photo" accept="image/*">')}${fotoOk(x.photo) ? '<label class="caixa"><input type="checkbox" name="semFoto"> Retirar a foto atual</label>' : ''}` : ''}
  ${d.ficha ? `<details><summary>Detalhes para o Sorteador</summary><div class="par">${f('Nível', `<select name="difficulty">${opcoes([['', 'Não definido'], 'Iniciante', 'Intermediário', 'Avançado'], x.difficulty)}</select>`)}${f('Minutos', `<input type="number" name="estimatedMinutes" min="1" max="10000" value="${esc(x.estimatedMinutes)}">`)}</div><div class="par">${f('Período', `<input name="period" value="${esc(x.period)}">`)}${f('Região', `<input name="region" value="${esc(x.region)}">`)}</div>${f('Subcategoria', `<input name="subcategory" value="${esc(x.subcategory)}">`)}<label class="caixa"><input type="checkbox" name="sorteavel"${!r || r.publicationStatus === 'Aprovado' ? ' checked' : ''}> Pode aparecer no Sorteador</label></details>` : ''}
  <p class="erro" role="alert"></p><footer><button type="button" class="link" data-a="fechar">Cancelar</button><button class="botao">Guardar</button></footer></form>`;
}
