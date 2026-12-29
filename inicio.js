'use strict';
(async () => {
  try {
    S = await ler();
    if (!S) {
      S = novoEstado();
      /* primeira vez: aproveita o que havia no Atlas antigo, sem apagar o original */
      try { const v = JSON.parse(localStorage.getItem('atlas.v1') || 'null'); if (v) { Object.assign(S, limparAtlas(v)); antigo = S.fav.length + Object.keys(S.st).length + S.diary.length + S.vocab.length + S.ideas.length > 0; } } catch (e) { console.error(e); }
    }
  } catch (e) { console.error(e); $('#tela').innerHTML = '<h1>Não consegui abrir seus dados</h1><p>Feche outras abas do app e tente de novo. Em janela anônima, o navegador pode bloquear o armazenamento.</p>'; return; }
  desenhar();
  ['124px Allura', '40px Playfair', 'italic 38px Playfair', '28px Outfit'].forEach(f => document.fonts?.load(f).catch(() => {}));
  if (!APP && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(console.error);
})();
/* botão Voltar do Android: fecha a janela, volta de tela ou devolve false para sair */
window.voltar = () => {
  if ($('#dlg').open) { fechar(); return true; }
  if (!S?.perfil || rota()[0] === 'hoje') return false;
  const [r, , sec] = rota();
  location.hash = r === 'descoberta' ? '#acervo' : r === 'materia' ? '#materias' : r === SECOES[sec][1] ? '#hoje' : '#' + SECOES[sec][1];
  return true;
};
