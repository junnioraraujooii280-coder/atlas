// Sorteador: dezoito modalidades, filtros e a roda que gira e perde força.
import { ATLAS_AREAS, DRAW_MODES } from './catalogs.js';
import { TRILHAS, DESAFIOS } from './acervo.js';
import { NIVEIS } from './departamentos.js';
import { FICHAS, abertos, explorada, proprias, embaralhar, sorteio, esc, simples, $ } from './nucleo.js';

export const R = { modo: 'Surpresa total', area: '', nivel: '', tipo: '', min: '', periodo: '', regiao: '', sub: '', sit: '', inedito: true, opcoes: null, giro: 0, girando: false, res: null };
const daFicha = f => ({ id: f.id, title: f.title, area: f.area, type: f.type, difficulty: f.difficulty, min: f.estimatedMinutes, period: f.period, region: f.region, sub: f.subcategory, text: f.summary, question: f.question, href: `#/ficha/${f.id}`, visto: explorada(f), ficha: f.id, status: explorada(f) ? 'concluído' : 'não explorado' });
const doReg = r => ({ id: r.id, title: r.title, area: r.category, type: r.type || (r.section === 'jornadas' ? 'Trilha de aprendizagem' : ''), difficulty: r.difficulty, min: r.estimatedMinutes, period: r.period, region: r.region, sub: r.subcategory, text: r.body, question: r.question, href: `#/r/${r.id}`, visto: r.explored || r.status === 'concluído', status: r.status, sec: r.section });
const naArea = (x, ...t) => t.some(k => simples(x.area).includes(simples(k)));
const MODO = {
  'Livro aleatório': x => x.type === 'Livro', 'Pensador ou personalidade': x => x.type === 'Pensador', 'Conceito ou teoria': x => x.type === 'Conceito',
  'Obra cultural': x => ['Obra cultural', 'Filme', 'Documentário', 'Mito'].includes(x.type), 'Pergunta investigativa': x => !!x.question, 'Desafio intelectual': x => x.type === 'Desafio',
  'Descoberta científica': x => naArea(x, 'biologia', 'física', 'matemática', 'tecnologia', 'medicina') || x.type === 'Descoberta',
  'Exploração histórica': x => naArea(x, 'história', 'arqueologia', 'folclore') || x.type === 'História', 'Experiência artística': x => naArea(x, 'artes visuais', 'cinema', 'literatura'),
  'Repertório sociocultural': x => naArea(x, 'sociologia', 'política', 'história', 'geografia', 'literatura', 'folclore', 'cultura popular'), 'Trilha de aprendizagem': x => x.type === 'Trilha de aprendizagem'
};
export function possiveis() {
  const ok = r => !r.publicationStatus || r.publicationStatus === 'Aprovado';
  let l = [...FICHAS.map(daFicha), ...proprias().filter(r => !r.trancado && ok(r)).map(doReg)];
  if (['Livro aleatório', 'Obra cultural', 'Surpresa total'].includes(R.modo)) l.push(...abertos('atlas', 'estante').filter(ok).map(doReg));
  if (R.modo === 'Desafio intelectual') l.push(...DESAFIOS.map(d => ({ id: d.id, title: d.title, area: 'Matemática e lógica', type: 'Desafio', text: d.question, desafio: d.id })));
  if (R.modo === 'Trilha de aprendizagem') l = [...TRILHAS.map(t => ({ id: t.id, title: t.title, type: 'Trilha de aprendizagem', text: t.goal, href: '#/atlas/jornadas' })), ...abertos('atlas', 'jornadas').filter(ok).filter(r => !r.trilha).map(doReg)];
  if (MODO[R.modo]) l = l.filter(MODO[R.modo]);
  if (['Expansão cultural', 'Fora da zona de conforto'].includes(R.modo)) {
    const n = {}; FICHAS.forEach(f => { n[f.area] ||= 0; if (explorada(f)) n[f.area]++; }); const menor = Math.min(...Object.values(n)); l = l.filter(x => (n[x.area] || 0) === menor);
  }
  const c = (v, x) => !v || simples(x).includes(simples(v.trim()));
  return l.filter(x => (!R.inedito || !x.visto) && (!R.area || x.area === R.area) && (!R.nivel || x.difficulty === R.nivel) && (!R.tipo || x.type === R.tipo) && (!R.min || (x.min && x.min <= +R.min)) && c(R.periodo, x.period) && c(R.regiao, x.region) && c(R.sub, x.sub) && (!R.sit || x.status === R.sit));
}
export const renovar = () => { R.opcoes = embaralhar(possiveis()).slice(0, 10); R.res = null; };
const P = (r, g) => [r * Math.sin(g * Math.PI / 180), -r * Math.cos(g * Math.PI / 180)].map(v => v.toFixed(2)).join(' ');
const curto = t => { if (t.length <= 20) return t; const p = t.slice(0, 19).replace(/[\s,]+\S*$/, '').replace(/([\s,]+(e|a|o|as|os|de|da|do|das|dos|em|que|é|uma?))+$/i, ''); return (p.length > 10 ? p : t.slice(0, 18).trim()) + '…'; };
const TOM = ['var(--roda1)', 'var(--roda2)', 'var(--uva)'];
function roda() {
  const l = R.opcoes, n = l.length, p = 360 / n;
  const fatia = i => n === 1 ? `<circle r="98" style="fill:${TOM[0]}"/>` : `<path d="M0 0L${P(98, i * p - p / 2)}A98 98 0 ${p > 180 ? 1 : 0} 1 ${P(98, i * p + p / 2)}Z" style="fill:${TOM[n % 2 && i === n - 1 ? 2 : i % 2]}"/>`;
  return `<div class="roda"><svg id="disco" viewBox="-104 -104 208 208" aria-hidden="true" style="transform:rotate(${R.giro}deg)">${l.map((_, i) => fatia(i)).join('')}${l.map((x, i) => `<text transform="rotate(${i * p - 90}) translate(90 0)" text-anchor="end" dominant-baseline="middle">${esc(curto(x.title))}</text>`).join('')}</svg><svg class="aro" viewBox="-104 -104 208 208" aria-hidden="true"><circle r="98.5"/><circle r="102" class="fino"/><path class="ponteiro" d="M-7 -104H7L0 -92Z"/></svg><button class="girar" data-a="girar"${R.girando ? ' disabled' : ''}>Girar</button></div>`;
}
const cartao = x => `<article class="sorteado"><small>${esc([x.area || x.type, x.difficulty, x.min && x.min + ' min'].filter(Boolean).join(' · '))}</small><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${x.question ? `<p class="meta">${esc(x.question)}</p>` : ''}<div class="botoes">${x.desafio ? `<button class="botao claro" data-a="desafio" data-x="${x.desafio}">Resolver</button>` : `<a class="botao claro" href="${esc(x.href)}">Abrir</a>`}${x.ficha ? `<button class="botao vazado" data-a="explorar" data-x="${x.ficha}" aria-pressed="${explorada({ title: x.title })}">${explorada({ title: x.title }) ? 'Explorada' : 'Marcar como explorada'}</button>` : ''}</div></article>`;
export const resultado = () => !R.res ? '' : (R.modo === 'Pergunta investigativa' && R.res[0].question ? `<p class="epigrafe">${esc(R.res[0].question)}</p>` : '') + R.res.map((x, i) => (i ? '<p class="conecta">e a conexão é</p>' : '') + cartao(x)).join('') + '<button class="link" data-a="renovar">Trocar os temas da roda</button>';
const sel = (k, t, l) => `<select data-r="${k}" aria-label="${t}"><option value="">${t}</option>${l.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}"${String(a) === String(R[k]) ? ' selected' : ''}>${esc(b)}</option>`; }).join('')}</select>`;
export function telaSorteador() {
  if (!R.opcoes) renovar();
  const n = ['area', 'nivel', 'tipo', 'min', 'periodo', 'regiao', 'sub', 'sit'].filter(k => R[k]).length;
  return `<div class="sorteio"><div>${R.opcoes.length ? roda() : '<div class="vazio"><h3>Nenhum tema cabe nesse sorteio.</h3><p>Mude a modalidade, tire um filtro ou permita repetir o que já explorou.</p></div>'}</div><div><label>O que sortear<select data-r="modo">${DRAW_MODES.map(m => `<option${m === R.modo ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></label><label class="caixa"><input type="checkbox" data-r="inedito"${R.inedito ? ' checked' : ''}> Só o que ainda não explorei</label>
  <details${n ? ' open' : ''}><summary>Filtros${n ? ` (${n})` : ''}</summary><div class="grade-filtros">${sel('area', 'Todas as áreas', ATLAS_AREAS)}${sel('nivel', 'Qualquer nível', NIVEIS)}${sel('tipo', 'Todos os tipos', [...new Set(FICHAS.map(f => f.type))].sort())}${sel('min', 'Sem limite de tempo', [[15, 'Até 15 minutos'], [30, 'Até 30 minutos'], [60, 'Até 1 hora']])}${sel('sit', 'Qualquer situação', ['não explorado', 'explorando', 'concluído', 'revisitar'])}<input data-r="periodo" value="${esc(R.periodo)}" placeholder="Período: séc. XX" aria-label="Período"><input data-r="regiao" value="${esc(R.regiao)}" placeholder="Região: Ásia" aria-label="Região"><input data-r="sub" value="${esc(R.sub)}" placeholder="Subcategoria" aria-label="Subcategoria"></div></details><div id="resultado" aria-live="polite">${R.girando ? '' : resultado()}</div></div></div>`;
}
const VARIOS = { 'Combo interdisciplinar': 3, 'Conexões improváveis': 2, 'Imersão temática': 3 };
export function girar(aoParar) {
  if (R.girando || !R.opcoes?.length) return;
  const n = R.opcoes.length, i = Math.floor(Math.random() * n), x = R.opcoes[i], p = 360 / n; R.res = [x];
  const quer = VARIOS[R.modo];
  if (quer) { const areas = new Set([x.area]); for (const y of embaralhar(possiveis())) { if (R.res.length >= quer) break; if (y.id === x.id) continue; if (R.modo === 'Imersão temática' ? y.area === x.area : !areas.has(y.area)) { R.res.push(y); areas.add(y.area); } } }
  /* seis voltas com atrito: começa rápida e perde força até parar */
  const de = R.giro, atual = ((de % 360) + 360) % 360, folga = (Math.random() - .5) * p * .7, tempo = 6000;
  R.giro = de + 360 * 6 + ((360 - i * p - atual) % 360 + 360) % 360 + folga; R.girando = true;
  $('#resultado').innerHTML = ''; const d = $('#disco'), b = $('.girar'), s = $('.ponteiro'), ate = R.giro, onde = t => de + (ate - de) * (1 - (1 - t) ** 2.6);
  b.disabled = true; d.style.transform = `rotate(${ate}deg)`;
  const g = d.animate(Array.from({ length: 61 }, (_, k) => ({ transform: `rotate(${onde(k / 60)}deg)` })), { duration: tempo });
  let casa = Math.floor((de + p / 2) / p);
  const bater = () => { const q = g.effect.getComputedTiming().progress; if (q === null || !d.isConnected) return; const c = Math.floor((onde(q) + p / 2) / p); if (c !== casa) { casa = c; s.animate([{ transform: 'rotate(-14deg)' }, { transform: 'rotate(0)' }], { duration: 160, easing: 'ease-out' }); } requestAnimationFrame(bater); };
  requestAnimationFrame(bater);
  setTimeout(() => { R.girando = false; aoParar(); }, tempo + 200);
}
