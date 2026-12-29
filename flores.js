'use strict';
/* Flores desenhadas em SVG. Cada matéria tem a sua. */
const FLORES = [
  { nome: 'Cosmos', cor: '#e3a9b4', luz: '#f6d9dc', miolo: '#d9a441', fundo: '#efdcd8' },
  { nome: 'Anêmona', cor: '#8fa6c9', luz: '#d3deee', miolo: '#2f3345', fundo: '#dde2e8' },
  { nome: 'Lavanda', cor: '#9d8bbd', luz: '#cfc3e0', miolo: '#6f5c93', fundo: '#e2dbe6' },
  { nome: 'Eucalipto', cor: '#93a585', luz: '#c6d1b8', miolo: '#6d7f60', fundo: '#dfe3d3' },
  { nome: 'Margarida', cor: '#fbf6e8', luz: '#ffffff', miolo: '#dfae3a', fundo: '#e9dcae' },
  { nome: 'Rosa', cor: '#e2a184', luz: '#f7d9c6', miolo: '#c97a5e', fundo: '#f2dcca' },
  { nome: 'Hortênsia', cor: '#93b7b8', luz: '#d6e6e3', miolo: '#f3ead0', fundo: '#d9e5e0' },
  { nome: 'Papoula', cor: '#c8605a', luz: '#e79a8c', miolo: '#2f2a26', fundo: '#ecd3cb' }
];
const Flor = (() => {
  const TRACO = '#3d3a2c', n = v => +v.toFixed(1);
  const petala = (l, w, entalhe) => entalhe
    ? `M0 0C${n(-w * .5)} ${n(-l * .3)} ${n(-w)} ${n(-l * .75)} ${n(-w * .62)} ${n(-l * .97)}Q${n(-w * .4)} ${n(-l * 1.05)} ${n(-w * .22)} ${n(-l * .96)}Q0 ${n(-l * 1.08)} ${n(w * .22)} ${n(-l * .96)}Q${n(w * .4)} ${n(-l * 1.05)} ${n(w * .62)} ${n(-l * .97)}C${n(w)} ${n(-l * .75)} ${n(w * .5)} ${n(-l * .3)} 0 0Z`
    : `M0 0C${n(-w * .9)} ${n(-l * .25)} ${n(-w * 1.1)} ${n(-l)} 0 ${n(-l)}C${n(w * 1.1)} ${n(-l)} ${n(w * .9)} ${n(-l * .25)} 0 0Z`;
  const volta = (q, f, ini = 0) => Array.from({ length: q }, (_, i) => `<g transform="rotate(${n(ini + i * 360 / q)})">${f(i)}</g>`).join('');
  const veio = (l, w) => `<path class="v" d="M0 ${n(-l * .3)}V${n(-l * .82)}M${n(-w * .18)} ${n(-l * .36)}Q${n(-w * .38)} ${n(-l * .6)} ${n(-w * .34)} ${n(-l * .78)}M${n(w * .18)} ${n(-l * .36)}Q${n(w * .38)} ${n(-l * .6)} ${n(w * .34)} ${n(-l * .78)}"/>`;
  const pontos = (q, r, t, cor) => Array.from({ length: q }, (_, i) => { const a = i * 2.4, d = r * Math.sqrt((i + .5) / q); return `<circle cx="${n(Math.cos(a) * d)}" cy="${n(Math.sin(a) * d)}" r="${t}" fill="${cor}"/>`; }).join('');

  /* cabeça da flor, com raio perto de 30; p e m são o preenchimento da pétala e do miolo */
  const cabeca = (t, p, m, luz) => {
    if (t === 0) return volta(8, () => `<path fill="${p}" d="${petala(31, 14, 1)}"/>${veio(31, 14)}`) + `<circle r="6" fill="${m}"/>` + pontos(16, 6.5, .9, TRACO);
    if (t === 1) return volta(6, () => `<path fill="${p}" d="${petala(29, 17)}"/>${veio(29, 15)}`, 30) + volta(5, () => `<path fill="${p}" d="${petala(22, 13)}"/>${veio(22, 11)}`) + volta(20, i => `<path class="v" d="M0 -5V${i % 2 ? -11 : -9.500}"/><circle cy="${i % 2 ? -11.500 : -10}" r="1" fill="${m}"/>`) + `<circle r="5.500" fill="${m}"/>`;
    if (t === 2) return Array.from({ length: 9 }, (_, i) => { const y = 24 - i * 6.2, w = 9 - i * .65; return [-1, 1, 0].map(s => `<path fill="${s ? p : luz}" transform="translate(${n(s * w * .55)} ${n(y)}) rotate(${s * 42})" d="${petala(10 - i * .4, 4.5)}"/>`).join(''); }).join('');
    if (t === 3) return Array.from({ length: 5 }, (_, i) => { const y = 22 - i * 11, r = 13 - i * 1.6; return [-1, 1].map(s => `<g transform="translate(0 ${y}) rotate(${s * 62})"><path fill="${i % 2 ? p : luz}" d="${petala(r * 1.7, r * .85)}"/><path class="v" d="M0 0V${n(-r * 1.35)}"/></g>`).join(''); }).join('') + `<path fill="${p}" transform="translate(0 -24)" d="${petala(14, 5)}"/><path class="v" d="M0 28V-26"/>`;
    if (t === 4) return volta(17, () => `<path fill="${p}" d="${petala(30, 5.2)}"/><path class="v" d="M0 -13V-25"/>`) + `<circle r="8" fill="${m}"/>` + pontos(26, 7, .7, '#9a6f1c');
    if (t === 5) return [[6, 31, 21, 0], [6, 27, 18, 32], [5, 21, 16, 8], [5, 15, 12, 45], [3, 10, 9, 10]].map(([q, l, w, a], k) => volta(q, () => `<path fill="${k % 2 ? luz : p}" d="${petala(l, w, k === 0)}"/>`, a)).join('') + `<path class="v" d="M-4 1Q0 -5 4 0Q3 5 -1 4Q-3 2 0 0"/>`;
    if (t === 6) return [[0, 0], ...Array.from({ length: 6 }, (_, i) => [12 * Math.cos(i * 1.047), 12 * Math.sin(i * 1.047)]), ...Array.from({ length: 11 }, (_, i) => [23 * Math.cos(i * .571), 23 * Math.sin(i * .571)])].reverse().map(([x, y], i) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${i * 37})">${volta(4, () => `<path fill="${i % 3 ? p : luz}" d="${petala(8.500, 5)}"/>`)}<circle r="1.200" fill="${m}"/></g>`).join('');
    return volta(4, () => `<path fill="${p}" d="${petala(31, 22, 1)}"/>${veio(29, 20)}`, 45) + volta(3, () => `<path fill="${p}" d="${petala(22, 17, 1)}"/>${veio(20, 14)}`, 10) + volta(18, () => `<path class="v" d="M0 -6V-11"/><circle cy="-11.500" r="1.100" fill="${m}"/>`) + `<circle r="6" fill="${m}"/>`;
  };
  const folha = (x, y, a, l, cor) => `<g transform="translate(${x} ${y}) rotate(${a})"><path fill="${cor}" d="${petala(l, l * .27)}"/><path class="v" d="M0 0V${n(-l * .85)}"/></g>`;
  const poe = (h, x, y, e, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${e})">${h}</g>`;

  /* raminho para a janela em arco (120 x 150) */
  const ramo = t => {
    const f = FLORES[t], h = cabeca(t, f.cor, f.miolo, f.luz), alto = t === 2 || t === 3, v1 = '#8b9a72', v2 = '#a7b28f';
    return `<svg class="flor" viewBox="0 0 120 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="120" height="150" fill="${f.fundo}"/>
      <g class="haste"><path d="M58 152Q64 110 60 62M58 152Q46 118 30 96M60 152Q78 122 92 90"/></g>
      ${folha(60, 128, 58, 26, v1)}${folha(56, 134, -52, 28, v2)}${folha(61, 108, -38, 20, v1)}${folha(76, 122, 70, 18, v2)}${folha(42, 114, -75, 17, v1)}
      ${alto ? poe(h, 31, 82, .72, -20) + poe(h, 91, 78, .72, 18) + poe(h, 60, 62, 1.12) : poe(h, 28, 94, .5, -20) + poe(h, 94, 88, .56, 24) + poe(h, 60, 56, 1.12, 8)}</svg>`;
  };
  /* canteiro só em traço, para os cantos da página */
  const traco = (cor = '#e9dfd0') => {
    const c = t => cabeca(t, cor, cor, cor);
    return `<svg class="traco" viewBox="0 0 190 210" aria-hidden="true"><g class="haste"><path d="M66 212Q74 150 62 72M80 212Q104 160 132 122M50 212Q40 170 22 146M96 212Q130 190 164 184"/></g>${folha(68, 160, -48, 34, cor)}${folha(72, 140, 40, 30, cor)}${folha(104, 160, 70, 26, cor)}${folha(44, 178, -70, 24, cor)}${poe(c(0), 62, 62, 1.55, 10)}${poe(c(0), 134, 118, 1.15, -16)}${poe(c(4), 24, 142, .72)}${poe(c(0), 162, 180, .6, 30)}</svg>`;
  };
  return { cabeca, ramo, traco, petala, folha };
})();
