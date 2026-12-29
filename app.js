'use strict';
/* Atlas: tudo fica salvo só neste aparelho (IndexedDB). */

const CORES = ['#7a4350', '#43536b', '#5b4a6b', '#515b40', '#6b552c', '#7a4c34', '#3c5f5c', '#7d363b'];
const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const TIPOS = ['Tarefa', 'Descoberta', 'Livro', 'Vídeo', 'Filme', 'Artigo', 'Curso', 'Exercício'];
const CONCEITOS = ['Excelente', 'Muito bem', 'No caminho', 'Volto depois'];
const SUGESTOES = ['Inglês', 'Design', 'Programação', 'Desenho', 'Escrita', 'Marketing', 'Italiano', 'Japonês', 'Espanhol', 'Fotografia', 'Investimentos', 'História da Arte'];

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- datas ---------- */
const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const doIso = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const somar = (s, n) => { const d = doIso(s); d.setDate(d.getDate() + n); return iso(d); };
const diaSem = s => (doIso(s).getDay() + 6) % 7;
const segunda = s => somar(s, -diaSem(s));
const entre = (a, b) => Math.round((doIso(b) - doIso(a)) / 864e5);
const dataCurta = s => doIso(s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
const horas = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;

/* ---------- dados ---------- */
let S, semVista = null;
const novoEstado = () => {
  const g = { id: id(), nome: 'Primeira grade', criada: iso(), inicio: segunda(iso()), aulas: [] };
  return { v: 2, ...atlasVazio(), perfil: null, materias: [], grades: [g], gradeAtual: g.id, sessoes: [], timer: null, semestre: { id: id(), nome: '1º semestre', inicio: iso() }, diplomas: [] };
};
const abrirDb = new Promise((ok, erro) => {
  const r = indexedDB.open('atlas', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('dados');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => erro(r.error);
});
const ler = async () => {
  const db = await abrirDb;
  return new Promise((ok, erro) => { const r = db.transaction('dados').objectStore('dados').get('estado'); r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
};
const salvar = async () => {
  try {
    const db = await abrirDb;
    await new Promise((ok, erro) => {
      const t = db.transaction('dados', 'readwrite');
      t.objectStore('dados').put(S, 'estado');
      t.oncomplete = ok; t.onerror = t.onabort = () => erro(t.error);
    });
    return true;
  } catch (e) { console.error(e); avisar('Não consegui salvar. Faça um backup e veja o espaço do aparelho.'); return false; }
};
const mudou = msg => { salvar(); desenhar(); if (msg) avisar(msg); };

/* Confere um backup antes de usar: só passa o que tem o formato esperado. */
const validar = d => {
  const txt = (v, n = 5000) => typeof v === 'string' ? v.slice(0, n) : '';
  const lista = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
  const num = (v, a, b, p) => Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : p;
  const data = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(doIso(v)) ? v : iso();
  const foto = v => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v) ? v : '';
  if (!d || ![1, 2].includes(d.v) || !Array.isArray(d.materias) || !Array.isArray(d.grades) || !d.grades.length) throw new Error('formato');
  const base = novoEstado();
  const materias = lista(d.materias).map(m => ({
    id: txt(m.id, 40) || id(), nome: txt(m.nome, 60) || 'Matéria', cor: num(m.cor, 0, CORES.length - 1, 0), professor: txt(m.professor, 80),
    pausada: !!m.pausada, criada: data(m.criada), sossego: m.sossego ? data(m.sossego) : null,
    conteudos: lista(m.conteudos).map(c => ({ id: txt(c.id, 40) || id(), titulo: txt(c.titulo, 200), tipo: TIPOS.includes(c.tipo) ? c.tipo : TIPOS[0], link: txt(c.link, 2000), ref: txt(c.ref, 40), feito: !!c.feito, sem: txt(c.sem, 40) })),
    notas: lista(m.notas).map(n => ({ id: txt(n.id, 40) || id(), texto: txt(n.texto, 50000), foto: foto(n.foto), data: data(n.data) }))
  }));
  const tem = new Set(materias.map(m => m.id));
  const grades = lista(d.grades).map(g => ({
    id: txt(g.id, 40) || id(), nome: txt(g.nome, 60) || 'Grade', criada: data(g.criada), inicio: segunda(data(g.inicio)),
    aulas: lista(g.aulas).filter(a => tem.has(a.mat)).map(a => ({ id: txt(a.id, 40) || id(), sem: a.sem === 1 ? 1 : 0, dia: num(a.dia, 0, 6, 0), mat: a.mat, hora: /^\d\d:\d\d$/.test(a.hora) ? a.hora : '', dur: num(a.dur, 5, 600, 45) }))
  }));
  if (!grades.length) throw new Error('formato');
  const p = d.perfil, s = d.semestre || {};
  return {
    v: 2, ...limparAtlas(d), materias, grades, gradeAtual: grades.some(g => g.id === d.gradeAtual) ? d.gradeAtual : grades[0].id,
    perfil: p ? { nome: txt(p.nome, 60), faculdade: txt(p.faculdade, 60), curso: txt(p.curso, 60), foto: foto(p.foto), matricula: txt(p.matricula, 20), desde: data(p.desde) } : null,
    sessoes: lista(d.sessoes).filter(x => tem.has(x.mat)).map(x => ({ id: txt(x.id, 40) || id(), mat: x.mat, data: data(x.data), min: num(x.min, 1, 1440, 1), sem: txt(x.sem, 40) })),
    timer: null, semestre: { id: txt(s.id, 40) || base.semestre.id, nome: txt(s.nome, 60) || base.semestre.nome, inicio: data(s.inicio) },
    diplomas: lista(d.diplomas).map(x => ({ id: txt(x.id, 40) || id(), nome: txt(x.nome, 60), inicio: data(x.inicio), fim: data(x.fim), total: num(x.total, 0, 1e7, 0), materias: lista(x.materias).map(m => ({ nome: txt(m.nome, 60), min: num(m.min, 0, 1e7, 0), feitos: num(m.feitos, 0, 1e5, 0), conceito: CONCEITOS.includes(m.conceito) ? m.conceito : CONCEITOS[2] })) }))
  };
};

/* ---------- consultas ---------- */
const mat = i => S.materias.find(m => m.id === i);
const ativas = () => S.materias.filter(m => !m.pausada);
const grade = () => S.grades.find(g => g.id === S.gradeAtual);
const semanaDe = dia => ((Math.floor(entre(grade().inicio, dia) / 7) % 2) + 2) % 2;
const aulasDe = (sem, dia) => grade().aulas.filter(a => a.sem === sem && a.dia === dia).sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
const proximo = m => m.conteudos.find(c => !c.feito);
const minutos = f => S.sessoes.filter(f).reduce((t, s) => t + s.min, 0);
const doSem = s => s.sem === S.semestre.id;
const paradas = () => ativas().filter(m => {
  const ult = S.sessoes.filter(s => s.mat === m.id).reduce((u, s) => s.data > u ? s.data : u, m.criada);
  return entre(ult, iso()) >= 14 && (!m.sossego || m.sossego <= iso());
});
const sequencia = () => {
  const dias = new Set(S.sessoes.map(s => s.data));
  let d = iso(), n = 0;
  if (!dias.has(d)) d = somar(d, -1);
  while (dias.has(d)) { n++; d = somar(d, -1); }
  return n;
};
const linkOk = u => { try { const x = new URL(u); return ['http:', 'https:'].includes(x.protocol) ? x.href : ''; } catch { return ''; } };

/* ---------- peças ---------- */
const TR = {
  descobrir: '<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>', caderno: '<path d="M6 3h13v18H6zM6 3v18M3.500 7H8M3.500 12H8M3.500 17H8M11 8h5"/>',
  percurso: '<path d="M12 3l2.600 5.600 6 .700-4.500 4.100 1.300 6L12 16.400 6.600 19.400l1.300-6L3.400 9.300l6-.700z"/>',
  hoje: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M9 15l2 2 4-4"/>', estudar: '<path d="M12 21v-8M12 18q-5 0-6-4 5-.500 6 4M12 17q4 0 5-3.500-4-.500-5 3.500M12 13C6 12 6 6 7 4l2.500 2L12 3l2.500 3L17 4c1 2 1 8-5 9z"/>',
  grade: '<path d="M4 4h16v16H4zM4 9h16M4 14.500h16M10 4v16"/>', progresso: '<path d="M12 3l2.600 5.600 6 .700-4.500 4.100 1.300 6L12 16.400 6.600 19.400l1.300-6L3.400 9.300l6-.700z"/>',
  eu: '<path d="M3 5h18v14H3zM14 10h4M14 14h4"/><circle cx="8.500" cy="10.500" r="2"/><path d="M5.500 16c.500-3 5.500-3 6 0"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  volta: '<path d="M15 5l-7 7 7 7"/>', lapis: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', cima: '<path d="M12 19V5M6 11l6-6 6 6"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${TR[n]}</svg>`;
const pasta = (m, o = {}) => {
  const tag = o.link ? 'a' : 'div';
  return `<${tag} class="pasta ${o.classe || ''} ${m.pausada ? 'pausada' : ''}" ${o.link ? `href="#m/${esc(m.id)}" data-nome="${esc(m.nome.toLowerCase())}"` : ''}><span class="arco"><span>${Flor.ramo(m.cor)}</span></span><span class="etq">${esc(m.nome) || 'Nome da matéria'}</span>${o.info ? `<span class="info">${o.info}</span>` : ''}</${tag}>`;
};
const topo = (t, sub, dir = '') => `<header class="topo"><div>${sub ? `<p class="suave">${sub}</p>` : ''}<h1>${t}</h1></div>${dir}</header>`;
const jan = t => `<div class="jan-topo"><h2>${t}</h2><button type="button" class="ic" data-a="fechar" aria-label="Fechar">${ic('x')}</button></div>`;
const opcoes = (l, v) => l.map(([k, n]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('');
const abrir = html => { const d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; };
const fechar = () => $('#dlg').close();
let tAviso;
const avisar = t => { const a = $('#aviso'); a.textContent = t; if (a.showPopover) { if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); } a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => { a.classList.remove('on'); a.hidePopover?.(); }, 3200); };
let aoConfirmar;
const confirmar = (titulo, texto, botao, fn) => { aoConfirmar = fn; abrir(`<div class="jan">${jan(titulo)}<p>${texto}</p><div class="linha"><button class="bt perigo" data-a="sim">${botao}</button><button class="bt" data-a="fechar">Cancelar</button></div></div>`); };

/* ---------- telas ---------- */
const telas = {
  hoje() {
    const h = iso(), sem = semanaDe(h), aulas = aulasDe(sem, diaSem(h)).filter(a => !mat(a.mat).pausada);
    const hora = new Date().getHours(), oi = hora < 5 ? 'Boa noite' : hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
    const par = paradas()[0];
    const seg = segunda(h);
    const cartoes = aulas.map(a => {
      const m = mat(a.mat), p = proximo(m), feito = minutos(s => s.mat === m.id && s.data === h);
      return `<article class="cartao aula">${pasta(m, { classe: 'mini' })}<div class="cresce">
        <h2><a href="#m/${esc(m.id)}" style="text-decoration:none">${esc(m.nome)}</a></h2>
        <p class="peq suave">${a.hora ? esc(a.hora) + ', ' : ''}${horas(a.dur)}${feito ? ` <span class="selo">${horas(feito)} hoje</span>` : ''}</p></div><div class="corpo">
        ${p ? `<p class="passo">Próximo passo: <strong>${esc(p.titulo)}</strong></p>` : `<form class="linha passo" data-f="passo" data-x="${esc(m.id)}"><input class="entrada cresce" name="titulo" maxlength="200" required aria-label="Próximo passo de ${esc(m.nome)}" placeholder="Qual é o menor primeiro passo?"><button class="bt">Definir</button></form>`}
        <div class="linha"><button class="bt ${feito ? '' : 'pri'}" data-a="iniciar" data-x="${esc(m.id)}">Começar a estudar</button><button class="bt leve" data-a="registrar" data-x="${esc(m.id)}" data-min="${a.dur}">Já estudei</button></div></div></article>`;
    }).join('');
    const vazio = !S.materias.length
      ? `<div class="vazio"><h2>Nada plantado por aqui ainda</h2><p>Escolha uma descoberta e leve para os estudos, ou crie uma matéria sua.</p><div class="linha"><a class="bt pri" href="#roleta">Girar a roleta</a><button class="bt" data-a="materia">Criar matéria</button></div></div>`
      : !grade().aulas.length
        ? `<div class="vazio"><h2>Falta montar a grade</h2><p>Posso distribuir suas matérias em duas semanas, com até duas por dia. Depois você muda o que quiser.</p><div class="linha"><button class="bt pri" data-a="montar">Montar para mim</button><a class="bt" href="#grade">Montar do meu jeito</a></div></div>`
        : `<div class="vazio"><h2>Dia livre</h2><p>Nada marcado para hoje. Descanse ou abra a matéria que der vontade.</p><a class="bt" href="#materias">Ver matérias</a></div>`;
    return `<header class="capa"><p>${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}, semana ${'AB'[sem]}</p><h1>${oi}, ${esc(S.perfil.nome.split(' ')[0])}</h1><p class="cursiva">${aulas.length ? 'o que vai florescer hoje?' : 'um dia livre para florescer'}</p></header>` +
      `<div class="pilha">${cartoes || vazio}</div>` +
      (par ? `<section class="sec recado"><h3>${esc(par.nome)} está quietinha há um tempo</h3><p>Tudo bem, grades mudam. O que combina mais com você agora?</p><div class="linha"><a class="bt" href="#grade">Trocar de dia</a><button class="bt" data-a="pausar" data-x="${esc(par.id)}">Pausar</button><button class="bt leve" data-a="sossego" data-x="${esc(par.id)}">Deixar como está</button></div></section>` : '') +
      blocoDescobertas() +
      `<section class="sec"><h2>Sua semana</h2><div class="carimbos">${DIAS.map((d, i) => { const dt = somar(seg, i), ok = S.sessoes.some(s => s.data === dt); return `<div class="${ok ? 'sim' : ''} ${dt === h ? 'hoje' : ''}"><i aria-label="${ok ? 'Estudou' : 'Sem estudo'}">${ok ? `<svg class="flor" viewBox="-34 -34 68 68" aria-hidden="true">${Flor.cabeca(i, FLORES[i].cor, FLORES[i].miolo, FLORES[i].luz)}</svg>` : ''}</i>${d.slice(0, 3)}</div>`; }).join('')}</div></section>`;
  },

  materias() {
    const card = m => pasta(m, { link: 1, info: m.pausada ? 'Pausada' : m.conteudos.length ? `${m.conteudos.filter(c => c.feito).length} de ${m.conteudos.length}` : '' });
    const p = S.materias.filter(m => m.pausada);
    return topo('Matérias', '', `<button class="bt pri" data-a="materia">${ic('mais')}Nova</button>`) +
      (S.materias.length > 5 ? `<input class="entrada" id="busca" type="search" placeholder="Buscar matéria" aria-label="Buscar matéria" style="margin-bottom:22px">` : '') +
      (S.materias.length ? `<div class="pastas">${ativas().map(card).join('')}</div>` : `<div class="vazio"><h2>Seu jardim ainda está vazio</h2><p>Cada matéria ganha uma flor e guarda conteúdos, anotações e fotos.</p></div>`) +
      (p.length ? `<section class="sec"><h2>Pausadas</h2><div class="pastas">${p.map(card).join('')}</div></section>` : '');
  },

  materia(x) {
    const m = mat(x);
    if (!m) { location.hash = '#materias'; return ''; }
    const p = proximo(m), feitos = m.conteudos.filter(c => c.feito).length;
    const itens = [...m.conteudos.filter(c => !c.feito), ...m.conteudos.filter(c => c.feito)];
    return `<a class="bt leve" href="#materias" style="margin:-10px 0 10px -8px">${ic('volta')}Matérias</a>
      <div class="linha" style="align-items:flex-end;flex-wrap:nowrap;margin-bottom:18px">${pasta(m, { classe: 'mini' })}<div class="cresce"><h1>${esc(m.nome)}</h1>${m.professor ? `<p class="suave">com ${esc(m.professor)}</p>` : ''}</div><button class="ic" data-a="materia" data-x="${esc(x)}" aria-label="Editar matéria">${ic('lapis')}</button></div>
      <p class="suave">${horas(minutos(s => s.mat === x))} de estudo${m.conteudos.length ? `, ${feitos} de ${m.conteudos.length} conteúdos` : ''}</p>
      <div class="linha" style="margin-top:14px">${m.pausada ? `<button class="bt pri" data-a="pausar" data-x="${esc(x)}">Retomar matéria</button>` : `<button class="bt pri" data-a="iniciar" data-x="${esc(x)}">Começar a estudar</button><button class="bt" data-a="registrar" data-x="${esc(x)}" data-min="45">Já estudei</button>`}</div>
      <section class="sec"><h2>O que estudar</h2>
        <form class="linha" data-f="conteudo" data-x="${esc(x)}" style="margin-bottom:12px"><input class="entrada cresce" name="titulo" required maxlength="200" aria-label="Novo conteúdo" placeholder="${m.conteudos.length ? 'Livro, vídeo, tarefa…' : 'Qual é o menor primeiro passo?'}"><button class="bt">Adicionar</button></form>
        ${itens.length ? `<ul class="lista">${itens.map(c => `<li class="${c.feito ? 'feito' : ''}"><button class="marcar" role="checkbox" aria-checked="${c.feito}" aria-label="Concluir ${esc(c.titulo)}" data-a="feito" data-x="${esc(x)}" data-y="${esc(c.id)}"><i>${ic('ok')}</i></button><div class="cresce"><span class="tit">${esc(c.titulo)}</span><p class="peq suave">${c.tipo}${linkOk(c.link) ? ` <a href="${esc(linkOk(c.link))}" target="_blank" rel="noopener noreferrer">Abrir link</a>` : ''}${item(c.ref) ? ` <a href="#d/${esc(c.ref)}">Ver descoberta</a>` : ''}${c === p ? ' <span class="selo">Próximo passo</span>' : ''}</p></div>${!c.feito && c !== p ? `<button class="ic" data-a="primeiro" data-x="${esc(x)}" data-y="${esc(c.id)}" aria-label="Tornar próximo passo" title="Tornar próximo passo">${ic('cima')}</button>` : ''}<button class="ic" data-a="conteudo" data-x="${esc(x)}" data-y="${esc(c.id)}" aria-label="Editar conteúdo">${ic('lapis')}</button></li>`).join('')}</ul>` : ''}
      </section>
      <section class="sec"><div class="topo" style="margin-bottom:12px"><h2>Caderno</h2><button class="bt" data-a="nota" data-x="${esc(x)}">${ic('mais')}Anotar</button></div>
        ${m.notas.length ? `<div class="notas">${m.notas.map(n => `<button class="nota" data-a="nota" data-x="${esc(x)}" data-y="${esc(n.id)}">${n.foto ? `<img src="${esc(n.foto)}" alt="">` : ''}${n.texto ? `<span>${esc(n.texto)}</span>` : '<span></span>'}<small>${dataCurta(n.data)}</small></button>`).join('')}</div>` : '<p class="suave">Guarde aqui resumos, ideias e fotos do caderno de papel.</p>'}
      </section>`;
  },

  grade() {
    const h = iso(), atual = semanaDe(h), sem = semVista ?? atual, g = grade();
    return topo('Grade', esc(g.nome), `<button class="bt" data-a="versoes">Versões</button>`) +
      `<div class="linha" style="margin-bottom:16px"><div class="abas">${[0, 1].map(i => `<button data-a="sem" data-x="${i}" aria-pressed="${i === sem}">Semana ${'AB'[i]}</button>`).join('')}</div><span class="peq suave">Esta é a semana ${'AB'[atual]}</span></div>` +
      (S.materias.length ? '' : '<p class="suave" style="margin-bottom:14px">Crie uma matéria para poder colocá-la na grade.</p>') +
      `<div class="dias">${DIAS.map((d, i) => `<section class="dia ${sem === atual && i === diaSem(h) ? 'hoje' : ''}"><h3>${d.slice(0, 3)}</h3><div>${aulasDe(sem, i).map(a => { const m = mat(a.mat); return `<button class="bloco" style="--c:${CORES[m.cor]}" data-a="aula" data-x="${esc(a.id)}">${esc(m.nome)}<small>${a.hora ? esc(a.hora) + ', ' : ''}${horas(a.dur)}${m.pausada ? ', pausada' : ''}</small></button>`; }).join('')}</div><button class="ic" data-a="aula" data-dia="${i}" aria-label="Adicionar na ${d.toLowerCase()}" ${S.materias.length ? '' : 'disabled'}>${ic('mais')}</button></section>`).join('')}</div>` +
      `<div class="linha" style="margin-top:16px">${ativas().length ? `<button class="bt" data-a="montar">Montar para mim</button>` : ''}<button class="bt leve" data-a="inverter">Trocar A e B desta semana</button></div>`;
  },

  progresso() {
    const seg = segunda(iso()), n = sequencia();
    return topo('Progresso', esc(S.semestre.nome) + ', desde ' + dataCurta(S.semestre.inicio)) +
      `<div class="numeros"><p><strong>${horas(minutos(s => s.data >= seg))}</strong>nesta semana</p><p><strong>${horas(minutos(doSem))}</strong>no semestre</p><p><strong>${n} ${n === 1 ? 'dia' : 'dias'}</strong>em sequência</p></div>` +
      blocoAreas() + `<h2 style="margin:44px 0 14px">Matérias</h2>` +
      (S.materias.length ? `<div class="cartao pilha" style="gap:18px">${S.materias.map(m => { const t = m.conteudos.length, f = m.conteudos.filter(c => c.feito).length; return `<div><div class="linha" style="justify-content:space-between;margin-bottom:6px"><h3>${esc(m.nome)}</h3><span class="peq suave">${horas(minutos(s => s.mat === m.id && doSem(s)))}${t ? `, ${f} de ${t} conteúdos` : ''}</span></div><div class="barra" style="--c:${CORES[m.cor]}" role="progressbar" aria-label="${esc(m.nome)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${t ? Math.round(f / t * 100) : 0}"><b style="width:${t ? f / t * 100 : 0}%"></b></div></div>`; }).join('')}</div>` : '<p class="suave">As matérias aparecem aqui assim que você criar a primeira.</p>') +
      `<section class="sec"><h2>Diplomas</h2>${S.diplomas.length ? `<ul class="lista" style="margin-bottom:14px">${S.diplomas.map(d => `<li><div class="cresce" style="padding:6px 8px"><h3>${esc(d.nome)}</h3><p class="peq suave">${horas(d.total)} de estudo</p></div><button class="bt" data-a="diploma" data-x="${esc(d.id)}">Ver</button></li>`).join('')}</ul>` : '<p class="suave" style="margin-bottom:14px">Ao encerrar o semestre, você recebe um boletim e um diploma.</p>'}
      <button class="bt" data-a="encerrar" ${S.sessoes.some(doSem) ? '' : 'disabled'}>Encerrar semestre</button></section>`;
  },

  eu() {
    const p = S.perfil;
    return topo('Carteirinha', '', `<button class="bt" data-a="perfil">Editar</button>`) +
      `<div class="carteira"><header>${esc(p.faculdade)}</header><div class="corpo"><button class="retrato" data-a="perfil" aria-label="Trocar foto">${p.foto ? `<img src="${esc(p.foto)}" alt="Sua foto">` : '<span>Pôr foto</span>'}</button><dl><div><dt>Estudante</dt><dd>${esc(p.nome)}</dd></div><div><dt>Curso</dt><dd>${esc(p.curso)}</dd></div><div><dt>Matrícula</dt><dd>${esc(p.matricula)}</dd></div><div><dt>Desde</dt><dd>${dataCurta(p.desde)} de ${p.desde.slice(0, 4)}</dd></div></dl></div><div class="codigo" aria-hidden="true"></div></div>
      <section class="sec"><h2>Seus dados</h2><p style="max-width:60ch;margin-bottom:14px">Tudo fica guardado só neste aparelho. Baixe um backup de vez em quando, ou para levar tudo a outro aparelho.</p><div class="linha"><button class="bt" data-a="exportar">Baixar backup</button><button class="bt" data-a="importar">Trazer dados</button>${instalar ? '<button class="bt pri" data-a="instalar">Instalar o app</button>' : ''}</div></section>`;
  },

  boas() {
    return `<form class="boas" data-f="matricula"><header class="capa"><h1>Atlas</h1><p class="cursiva">biblioteca de descobertas</p></header>${avisoAntigo()}<p style="font-size:1.1rem">Descubra temas novos, monte a sua própria faculdade e estude no seu ritmo. Vamos fazer sua matrícula?</p>
      <label class="campo">Seu nome<input name="nome" required maxlength="60" autocomplete="given-name"></label>
      <label class="campo">Nome da sua faculdade<input name="faculdade" maxlength="60" placeholder="Atlas"></label>
      <fieldset class="sug"><legend>O que você já quer estudar? (opcional)</legend>${SUGESTOES.map(s => `<label><input type="checkbox" name="mats" value="${s}"><span>${s}</span></label>`).join('')}</fieldset>
      <label class="campo">Outras matérias, separadas por vírgula<input name="outras" maxlength="300" placeholder="Cerâmica, vinhos, astronomia"></label>
      <label class="opc"><input type="checkbox" name="montar" checked>Montar uma grade inicial para mim</label>
      <div class="linha"><button class="bt pri">Fazer matrícula</button><button type="button" class="bt leve" data-a="importar">Já tenho um backup</button></div></form>`;
  }
};

const SECOES = {
  hoje: ['Hoje', 'hoje', []],
  descobrir: ['Descobrir', 'roleta', [['roleta', 'Roleta'], ['acervo', 'Acervo'], ['jornadas', 'Jornadas'], ['desafios', 'Desafios'], ['jardim', 'Jardim']]],
  estudar: ['Estudar', 'materias', [['materias', 'Matérias'], ['grade', 'Grade']]],
  caderno: ['Caderno', 'diario', [['diario', 'Diário'], ['palavras', 'Palavras'], ['ideias', 'Ideias']]],
  percurso: ['Percurso', 'progresso', [['progresso', 'Progresso'], ['colecao', 'Coleção'], ['eu', 'Carteirinha']]]
};
/* endereços do Atlas antigo continuam funcionando */
const ANTIGAS = { gabinete: 'hoje', lab: 'desafios', caderno: 'diario', mapa: 'jardim', percurso: 'progresso', item: 'd' };
const rota = () => {
  let [r, x] = location.hash.replace(/^#\/?/, '').split('/');
  r = location.hash.startsWith('#/') && ANTIGAS[r] || r;
  if (r === 'm') return ['materia', x, 'estudar', 'materias'];
  if (r === 'd') return ['descoberta', x, 'descobrir', 'acervo'];
  const s = Object.keys(SECOES).find(k => k === r && k === 'hoje' || SECOES[k][2].some(t => t[0] === r));
  return s ? [r, x, s, r] : ['hoje', '', 'hoje', 'hoje'];
};
const desenhar = () => {
  const [r, x, sec, aba] = S.perfil ? rota() : ['boas'];
  document.body.classList.toggle('novo', !S.perfil);
  $('#nav').hidden = !S.perfil;
  $('#nav').innerHTML = '<div class="marca">Atlas</div>' + Object.entries(SECOES).map(([k, v]) => `<a href="#${v[1]}" ${k === sec ? 'aria-current="page"' : ''}><span>${ic(k)}</span>${v[0]}</a>`).join('');
  const abas = sec && SECOES[sec][2];
  $('#tela').innerHTML = (abas?.length ? `<div class="sub">${abas.map(([k, n]) => `<a href="#${k}" ${k === aba ? 'aria-current="true"' : ''}>${n}</a>`).join('')}</div>` : '') + telas[r](x) + `<div class="jardim">${Flor.traco()}${Flor.traco()}</div>`;
  relogio(true);
};
const relogio = tudo => {
  const c = $('#cronometro'), t = S.timer, m = t && mat(t.mat);
  c.hidden = !m;
  if (!m) return;
  if (tudo) c.innerHTML = `<div class="cresce"><p class="peq">${esc(m.nome)}</p><time></time></div><button class="bt pri" data-a="parar">Terminar</button>`;
  const s = Math.max(0, Math.floor((Date.now() - t.inicio) / 1000));
  c.querySelector('time').textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(n => String(n).padStart(2, '0')).join(':');
};

/* ---------- janelas ---------- */
const janSessao = (m, min, doTimer) => {
  const p = proximo(m);
  abrir(`<form data-f="sessao" data-x="${esc(m.id)}" data-timer="${doTimer ? 1 : ''}">${jan(esc(m.nome))}<label class="campo">Minutos estudados<input type="number" inputmode="numeric" name="min" min="1" max="1440" required value="${min}"></label>${p ? `<label class="opc"><input type="checkbox" name="feito" value="${esc(p.id)}">Concluí: ${esc(p.titulo)}</label>` : ''}<div class="linha"><button class="bt pri">Salvar estudo</button>${doTimer ? '<button type="button" class="bt leve" data-a="descartar">Descartar</button>' : ''}</div></form>`);
};
const montarGrade = () => {
  const l = ativas(), k = Math.min(2, l.length), aulas = [];
  let n = 0;
  for (let sem = 0; sem < 2; sem++) for (let dia = 0; dia < 5; dia++) for (let j = 0; j < k; j++) aulas.push({ id: id(), sem, dia, mat: l[n++ % l.length].id, hora: '', dur: 45 });
  return aulas;
};
const novaVersao = (nome, aulas) => { const g = { id: id(), nome, criada: iso(), inicio: grade().inicio, aulas }; S.grades.push(g); S.gradeAtual = g.id; };
const pegarFoto = async (arq, lado) => {
  const img = await createImageBitmap(arq), e = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * e)); c.height = Math.max(1, Math.round(img.height * e));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .82);
};
/* No app Android quem salva é o próprio celular (plugin Arquivos); no site, o navegador. */
const APP = !!window.Capacitor?.isNativePlatform?.();
const baixar = async (blob, nome) => {
  if (APP) {
    const dados = await new Promise((ok, erro) => { const l = new FileReader(); l.onload = () => ok(l.result.split(',')[1]); l.onerror = erro; l.readAsDataURL(blob); });
    try { return (await window.Capacitor.nativePromise('Arquivos', 'salvar', { nome, tipo: blob.type, dados })).salvo; } catch (e) { console.error(e); avisar('Não consegui salvar o arquivo. Tente de novo.'); return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); return true;
};
const criarMateria = (nome, cor) => ({ id: id(), nome, cor, professor: '', pausada: false, criada: iso(), sossego: null, conteudos: [], notas: [] });

const faixa = new Image(); faixa.src = 'imagens/faixa.webp';
const pintarDiploma = d => {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1130;
  const x = c.getContext('2d'), sf = 'Playfair,Georgia,serif', ss = 'Outfit,sans-serif', tx = (t, y, tam, f = sf, larg = 1280) => { x.font = `${tam}px ${f}`; while (x.measureText(t).width > larg && tam > 18) x.font = `${--tam}px ${f}`; x.fillText(t, 800, y); };
  x.fillStyle = '#f2ebdd'; x.fillRect(0, 0, 1600, 1130);
  if (faixa.complete && faixa.naturalWidth) { const h = faixa.naturalWidth * 190 / 1520; x.drawImage(faixa, 0, faixa.naturalHeight * .3, faixa.naturalWidth, h, 40, 40, 1520, 190); }
  x.strokeStyle = '#96734e'; x.lineWidth = 2; x.strokeRect(28, 28, 1544, 1074); x.strokeRect(40, 40, 1520, 1050);
  x.fillStyle = '#2f2d21'; x.textAlign = 'center';
  tx(S.perfil.faculdade, 300, 40); tx('Diploma', 420, 120); tx('Certificamos que', 490, 28, ss); tx(S.perfil.nome, 595, 124, `Allura,${sf}`);
  tx(`concluiu ${d.nome}, com ${horas(d.total)} de estudo dedicado a`, 688, 28, ss);
  const nomes = d.materias.map(m => m.nome), linhas = [''];
  x.font = `italic 38px ${sf}`;
  nomes.forEach((n, i) => { const p = n + (i < nomes.length - 1 ? ', ' : ''); if (x.measureText(linhas.at(-1) + p).width > 1250) linhas.push(''); linhas[linhas.length - 1] += p; });
  linhas.slice(0, 3).forEach((l, i) => x.fillText(i === 2 && linhas.length > 3 ? l.trim() + ' e mais' : l.trim(), 800, 752 + i * 50, 1300));
  x.save(); x.translate(800, 980); x.scale(2.5, 2.5); x.lineWidth = .5; x.strokeStyle = '#713b49';
  for (let i = 0; i < 8; i++) { const p = new Path2D(Flor.petala(31, 14, 1)); x.fillStyle = i % 2 ? '#c9959c' : '#a85c69'; x.fill(p); x.stroke(p); x.rotate(Math.PI / 4); }
  x.fillStyle = '#d9a441'; x.beginPath(); x.arc(0, 0, 6.5, 0, 7); x.fill(); x.stroke(); x.restore();
  x.fillStyle = '#2f2d21'; x.font = `25px ${ss}`;
  x.fillText(`${dataCurta(d.inicio)} a ${dataCurta(d.fim)} de ${d.fim.slice(0, 4)}`, 360, 990); x.fillText(`Matrícula ${S.perfil.matricula}`, 1240, 990);
  return c;
};

/* ---------- ações ---------- */
const acoes = {
  fechar, sim() { const f = aoConfirmar; fechar(); f(); },
  sem(d) { semVista = +d.x; desenhar(); },
  iniciar(d) {
    if (S.timer) return avisar(S.timer.mat === d.x ? 'O cronômetro já está contando.' : 'Termine o estudo atual antes de começar outro.');
    S.timer = { mat: d.x, inicio: Date.now() }; mudou('Bom estudo!');
  },
  parar() { janSessao(mat(S.timer.mat), Math.min(1440, Math.max(1, Math.round((Date.now() - S.timer.inicio) / 6e4))), true); },
  descartar() { S.timer = null; fechar(); mudou('Estudo descartado.'); },
  registrar(d) { janSessao(mat(d.x), d.min); },
  pausar(d) { const m = mat(d.x); m.pausada = !m.pausada; if (!m.pausada) m.sossego = somar(iso(), 14); mudou(m.pausada ? 'Matéria pausada. Ela te espera.' : 'Matéria de volta!'); },
  sossego(d) { mat(d.x).sossego = somar(iso(), 14); mudou(); },
  feito(d) { const c = mat(d.x).conteudos.find(c => c.id === d.y); c.feito = !c.feito; c.sem = c.feito ? S.semestre.id : ''; if (c.feito) concluirRef(c); mudou(); },
  primeiro(d) { const l = mat(d.x).conteudos, i = l.findIndex(c => c.id === d.y); l.unshift(...l.splice(i, 1)); mudou('Próximo passo definido.'); },
  materia(d) {
    const m = mat(d.x) || { nome: '', cor: S.materias.length % CORES.length, professor: '' };
    abrir(`<form data-f="materia" data-x="${esc(d.x || '')}">${jan(d.x ? 'Editar matéria' : 'Nova matéria')}<div style="width:120px;margin:auto;text-align:center" id="previa">${pasta({ ...m, pausada: false })}</div>
      <label class="campo">Nome<input name="nome" required maxlength="60" value="${esc(m.nome)}"></label>
      <fieldset class="cores"><legend>Flor da matéria</legend>${FLORES.map((f, i) => `<label title="${f.nome}"><input type="radio" name="cor" value="${i}" aria-label="${f.nome}" ${i === m.cor ? 'checked' : ''}><i>${Flor.ramo(i)}</i></label>`).join('')}</fieldset>
      <label class="campo">Professor, canal ou curso (opcional)<input name="professor" maxlength="80" value="${esc(m.professor)}"></label>
      <div class="linha"><button class="bt pri">${d.x ? 'Salvar' : 'Criar matéria'}</button>${d.x ? `${m.pausada ? '' : `<button type="button" class="bt" data-a="pausarJan" data-x="${esc(d.x)}">Pausar</button>`}<button type="button" class="bt leve perigo" data-a="apagarMateria" data-x="${esc(d.x)}">Apagar</button>` : ''}</div></form>`);
  },
  pausarJan(d) { fechar(); acoes.pausar(d); },
  apagarMateria(d) {
    confirmar('Apagar matéria?', `${esc(mat(d.x).nome)} some com os conteúdos, as anotações e as horas registradas. Se for só uma pausa, você pode pausar a matéria.`, 'Apagar de vez', () => {
      S.materias = S.materias.filter(m => m.id !== d.x); S.sessoes = S.sessoes.filter(s => s.mat !== d.x);
      S.grades.forEach(g => g.aulas = g.aulas.filter(a => a.mat !== d.x)); if (S.timer?.mat === d.x) S.timer = null;
      mudou('Matéria apagada.');
    });
  },
  conteudo(d) {
    const c = mat(d.x).conteudos.find(c => c.id === d.y);
    abrir(`<form data-f="editarConteudo" data-x="${esc(d.x)}" data-y="${esc(d.y)}">${jan('Editar conteúdo')}<label class="campo">Título<input name="titulo" required maxlength="200" value="${esc(c.titulo)}"></label><label class="campo">Tipo<select name="tipo">${opcoes(TIPOS.map(t => [t, t]), c.tipo)}</select></label><label class="campo">Link (opcional)<input name="link" type="url" maxlength="2000" placeholder="https://" value="${esc(c.link)}"></label><div class="linha"><button class="bt pri">Salvar</button><button type="button" class="bt leve perigo" data-a="apagarConteudo" data-x="${esc(d.x)}" data-y="${esc(d.y)}">Apagar</button></div></form>`);
  },
  apagarConteudo(d) { const m = mat(d.x); m.conteudos = m.conteudos.filter(c => c.id !== d.y); fechar(); mudou('Conteúdo apagado.'); },
  nota(d) {
    const n = mat(d.x).notas.find(n => n.id === d.y);
    abrir(`<form data-f="nota" data-x="${esc(d.x)}" data-y="${esc(d.y || '')}">${jan(n ? 'Anotação' : 'Nova anotação')}${n?.foto ? `<img class="foto-nota" src="${esc(n.foto)}" alt="Foto da anotação"><label class="opc"><input type="checkbox" name="semfoto">Remover foto</label>` : ''}<label class="campo">Texto<textarea name="texto" maxlength="50000">${esc(n?.texto)}</textarea></label><label class="campo">${n?.foto ? 'Trocar foto' : 'Foto (opcional)'}<input type="file" name="foto" accept="image/*"></label><div class="linha"><button class="bt pri">Salvar</button>${n ? `<button type="button" class="bt leve perigo" data-a="apagarNota" data-x="${esc(d.x)}" data-y="${esc(d.y)}">Apagar</button>` : ''}</div></form>`);
  },
  apagarNota(d) { confirmar('Apagar anotação?', 'Ela não poderá ser recuperada.', 'Apagar', () => { const m = mat(d.x); m.notas = m.notas.filter(n => n.id !== d.y); mudou('Anotação apagada.'); }); },
  aula(d) {
    const a = grade().aulas.find(a => a.id === d.x) || { mat: '', dia: d.dia, sem: semVista ?? semanaDe(iso()), hora: '', dur: 45 };
    abrir(`<form data-f="aula" data-x="${esc(d.x || '')}">${jan(d.x ? 'Mudar na grade' : 'Colocar na grade')}<label class="campo">Matéria<select name="mat">${opcoes(S.materias.filter(m => !m.pausada || m.id === a.mat).map(m => [m.id, m.nome]), a.mat)}</select></label><div class="dois"><label class="campo">Dia<select name="dia">${opcoes(DIAS.map((n, i) => [i, n]), a.dia)}</select></label><label class="campo">Semana<select name="sem">${opcoes([[0, 'A'], [1, 'B'], ...(d.x ? [] : [[2, 'A e B']])], a.sem)}</select></label><label class="campo">Horário (opcional)<input type="time" name="hora" value="${esc(a.hora)}"></label><label class="campo">Minutos<input type="number" inputmode="numeric" name="dur" min="5" max="600" required value="${a.dur}"></label></div><div class="linha"><button class="bt pri">Salvar</button>${d.x ? `<button type="button" class="bt leve perigo" data-a="tirarAula" data-x="${esc(d.x)}">Tirar da grade</button>` : ''}</div></form>`);
  },
  tirarAula(d) { const g = grade(); g.aulas = g.aulas.filter(a => a.id !== d.x); fechar(); mudou('Tirada da grade.'); },
  montar() {
    if (!ativas().length) return;
    if (grade().aulas.length) { novaVersao(`Grade ${S.grades.length + 1}`, montarGrade()); mudou('Nova grade montada. A anterior está em Versões.'); }
    else { grade().aulas = montarGrade(); mudou('Grade montada. Toque em uma matéria para mudar.'); }
  },
  inverter() { const g = grade(); g.inicio = somar(g.inicio, 7); semVista = null; mudou('Semanas trocadas.'); },
  versoes() {
    abrir(`<div class="jan">${jan('Versões da grade')}<p>Vai mudar a rotina? Crie uma cópia e mexa à vontade. A versão antiga continua guardada.</p><ul class="lista">${S.grades.map(g => `<li><div class="cresce" style="padding:6px 8px"><h3>${esc(g.nome)}</h3><p class="peq suave">criada em ${dataCurta(g.criada)}</p></div>${g.id === S.gradeAtual ? '<span class="selo" style="margin-right:8px">Em uso</span>' : `<button class="bt" data-a="usar" data-x="${esc(g.id)}">Usar</button><button class="ic" data-a="apagarGrade" data-x="${esc(g.id)}" aria-label="Apagar ${esc(g.nome)}">${ic('x')}</button>`}</li>`).join('')}</ul><form data-f="versao" style="padding:0"><label class="campo">Nome da nova versão<input name="nome" required maxlength="60" placeholder="Rotina de férias"></label><button class="bt pri">Criar cópia da grade atual</button></form></div>`);
  },
  usar(d) { S.gradeAtual = d.x; fechar(); mudou('Grade trocada.'); },
  apagarGrade(d) { confirmar('Apagar esta versão?', `${esc(S.grades.find(g => g.id === d.x).nome)} não poderá ser recuperada.`, 'Apagar', () => { S.grades = S.grades.filter(g => g.id !== d.x); mudou('Versão apagada.'); }); },
  encerrar() {
    const l = S.materias.filter(m => S.sessoes.some(s => s.mat === m.id && doSem(s)));
    abrir(`<form data-f="encerrar">${jan('Seu boletim')}<p>Como foi cada matéria, na sua opinião? Só entram as que você estudou neste semestre.</p>${l.map(m => `<label class="campo">${esc(m.nome)} (${horas(minutos(s => s.mat === m.id && doSem(s)))})<select name="${esc(m.id)}">${opcoes(CONCEITOS.map(c => [c, c]), CONCEITOS[1])}</select></label>`).join('')}<label class="campo">Nome do próximo semestre<input name="proximo" required maxlength="60" value="${S.diplomas.length + 2}º semestre"></label><button class="bt pri">Encerrar e receber diploma</button></form>`);
  },
  diploma(d) {
    const x = S.diplomas.find(k => k.id === d.x);
    abrir(`<div class="jan">${jan(esc(x.nome))}<img class="foto-nota" alt="Diploma de ${esc(S.perfil.nome)}" src="${pintarDiploma(x).toDataURL('image/png')}"><ul class="lista">${x.materias.map(m => `<li style="padding:10px 14px"><div class="cresce"><h3>${esc(m.nome)}</h3><p class="peq suave">${horas(m.min)}, ${m.feitos} ${m.feitos === 1 ? 'conteúdo' : 'conteúdos'}</p></div><strong>${esc(m.conceito)}</strong></li>`).join('')}</ul><button class="bt pri" data-a="baixarDiploma" data-x="${esc(x.id)}">Baixar diploma</button></div>`);
  },
  baixarDiploma(d) { pintarDiploma(S.diplomas.find(k => k.id === d.x)).toBlob(b => baixar(b, 'diploma.png')); },
  perfil() {
    const p = S.perfil;
    abrir(`<form data-f="perfil">${jan('Editar carteirinha')}<label class="campo">Nome<input name="nome" required maxlength="60" value="${esc(p.nome)}"></label><label class="campo">Faculdade<input name="faculdade" required maxlength="60" value="${esc(p.faculdade)}"></label><label class="campo">Curso<input name="curso" required maxlength="60" value="${esc(p.curso)}"></label><label class="campo">Foto<input type="file" name="foto" accept="image/*"></label><button class="bt pri">Salvar</button></form>`);
  },
  async exportar() { if (await baixar(new Blob([JSON.stringify({ ...S, timer: null })], { type: 'application/json' }), `atlas-${iso()}.json`)) avisar('Backup salvo. Guarde em um lugar seguro.'); }
};

/* ---------- formulários ---------- */
const formularios = {
  async matricula(f) {
    const outras = f.get('outras').split(',').map(s => s.trim().slice(0, 60)).filter(Boolean), vistos = new Set();
    [...f.getAll('mats'), ...outras].forEach(n => { const k = n.toLowerCase(); if (!vistos.has(k)) { vistos.add(k); S.materias.push(criarMateria(n, S.materias.length % CORES.length)); } });
    S.perfil = { nome: f.get('nome').trim(), faculdade: f.get('faculdade').trim() || 'Atlas', curso: 'Tudo que me interessa', foto: '', matricula: new Date().getFullYear() + String(Math.floor(Math.random() * 9000) + 1000), desde: iso() };
    if (f.get('montar') && S.materias.length) grade().aulas = montarGrade();
    navigator.storage?.persist?.().catch(() => {});
    location.hash = '#hoje'; mudou('Matrícula feita!'); scrollTo(0, 0);
  },
  passo(f, d) { mat(d.x).conteudos.unshift({ id: id(), titulo: f.get('titulo').trim(), tipo: TIPOS[0], link: '', feito: false, sem: '', ref: '' }); mudou(); },
  conteudo(f, d) { mat(d.x).conteudos.push({ id: id(), titulo: f.get('titulo').trim(), tipo: TIPOS[0], link: '', feito: false, sem: '', ref: '' }); mudou(); $('[data-f=conteudo] input').focus(); },
  editarConteudo(f, d) { Object.assign(mat(d.x).conteudos.find(c => c.id === d.y), { titulo: f.get('titulo').trim(), tipo: f.get('tipo'), link: linkOk(f.get('link')) }); fechar(); mudou('Salvo.'); },
  materia(f, d) {
    const v = { nome: f.get('nome').trim(), cor: +f.get('cor'), professor: f.get('professor').trim() };
    if (d.x) Object.assign(mat(d.x), v); else { const m = { ...criarMateria('', 0), ...v }; S.materias.push(m); location.hash = '#m/' + m.id; }
    fechar(); mudou(d.x ? 'Salvo.' : 'Matéria criada.');
  },
  async nota(f, d) {
    const m = mat(d.x), n = m.notas.find(n => n.id === d.y), arq = f.get('foto'), texto = f.get('texto').trim();
    let foto = f.get('semfoto') ? '' : n?.foto || '';
    if (arq?.size) { try { foto = await pegarFoto(arq, 1200); } catch { return avisar('Não consegui abrir essa foto. Tente uma em JPG ou PNG.'); } }
    if (!texto && !foto) return avisar('Escreva algo ou escolha uma foto.');
    if (n) Object.assign(n, { texto, foto }); else m.notas.unshift({ id: id(), texto, foto, data: iso() });
    fechar(); mudou('Anotação salva.');
  },
  aula(f, d) {
    const g = grade(), v = { mat: f.get('mat'), dia: +f.get('dia'), hora: f.get('hora'), dur: +f.get('dur') }, sem = +f.get('sem');
    if (d.x) Object.assign(g.aulas.find(a => a.id === d.x), v, { sem }); else (sem === 2 ? [0, 1] : [sem]).forEach(s => g.aulas.push({ id: id(), ...v, sem: s }));
    fechar(); mudou('Grade atualizada.');
  },
  versao(f) { novaVersao(f.get('nome').trim(), grade().aulas.map(a => ({ ...a, id: id() }))); fechar(); mudou('Nova versão em uso.'); },
  sessao(f, d) {
    S.sessoes.push({ id: id(), mat: d.x, data: d.timer && S.timer ? iso(new Date(S.timer.inicio)) : iso(), min: +f.get('min'), sem: S.semestre.id });
    const c = mat(d.x).conteudos.find(c => c.id === f.get('feito')); if (c) { c.feito = true; c.sem = S.semestre.id; concluirRef(c); }
    if (d.timer) S.timer = null;
    fechar(); mudou('Estudo registrado. Mandou bem!');
  },
  encerrar(f) {
    const ms = S.materias.filter(m => f.has(m.id)).map(m => ({ nome: m.nome, min: minutos(s => s.mat === m.id && doSem(s)), feitos: m.conteudos.filter(c => c.feito && c.sem === S.semestre.id).length, conceito: f.get(m.id) }));
    const x = { id: id(), nome: S.semestre.nome, inicio: S.semestre.inicio, fim: iso(), total: ms.reduce((t, m) => t + m.min, 0), materias: ms };
    S.diplomas.unshift(x); S.semestre = { id: id(), nome: f.get('proximo').trim(), inicio: iso() };
    mudou('Parabéns pela formatura!'); acoes.diploma({ x: x.id });
  },
  async perfil(f) {
    const arq = f.get('foto'); let foto = S.perfil.foto;
    if (arq?.size) { try { foto = await pegarFoto(arq, 500); } catch { return avisar('Não consegui abrir essa foto. Tente uma em JPG ou PNG.'); } }
    Object.assign(S.perfil, { nome: f.get('nome').trim(), faculdade: f.get('faculdade').trim(), curso: f.get('curso').trim(), foto }); fechar(); mudou('Carteirinha atualizada.');
  }
};

/* ---------- eventos ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && acoes[b.dataset.a]) acoes[b.dataset.a](b.dataset); });
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-f]'); if (!f) return;
  e.preventDefault();
  for (const i of f.querySelectorAll('input[required]:not([type=number])')) if (!i.value.trim()) { i.value = ''; i.reportValidity(); return; }
  if (f.dataset.enviando) return;
  f.dataset.enviando = 1;
  Promise.resolve(formularios[f.dataset.f](new FormData(f), f.dataset)).finally(() => delete f.dataset.enviando);
});
document.addEventListener('input', e => {
  if (e.target.id === 'busca') { const q = e.target.value.trim().toLowerCase(); document.querySelectorAll('.pasta[data-nome]').forEach(p => p.hidden = !p.dataset.nome.includes(q)); }
  const f = e.target.closest('[data-f=materia]');
  if (f) { const v = new FormData(f); $('#previa').innerHTML = pasta({ nome: v.get('nome'), cor: +v.get('cor') }); }
});
document.addEventListener('keydown', e => { const b = e.target.closest?.('g[role=button]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
addEventListener('hashchange', () => { if ($('#dlg').open) fechar(); semVista = null; desenhar(); scrollTo(0, 0); });
let diaVisto = iso();
setInterval(() => S?.timer && relogio(), 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && diaVisto !== iso()) { diaVisto = iso(); if (!$('#dlg').open) desenhar(); } });
