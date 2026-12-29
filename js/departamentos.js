// Mapa dos departamentos: foto de capa, texto, categorias e campos de cada um.
// Os identificadores (planner/rotina, atlas/estante...) são os mesmos da versão anterior.
export const MUNDOS = {
  planner: { nome: 'Planner 2027', lema: 'O mundo que existe para ser vivido' },
  atlas: { nome: 'Atlas', lema: 'O mundo que existe para ser descoberto' },
  central: { nome: 'Central', lema: 'Ferramentas compartilhadas' }
};
export const PRIVADOS = new Set(['diario', 'saude', 'espiritualidade', 'desenvolvimento']);

export const DEP = {
  planner: {
    painel: { nome: 'Painel pessoal', foto: 'velas', pos: '100% 30%', desc: 'Um lugar para começar pelo que importa.' },
    rotina: { nome: 'Organização da rotina', curto: 'Rotina', foto: 'zodiaco', pos: '80% 60%', desc: 'Horários para o essencial, liberdade para o restante.', novo: 'Novo compromisso', cats: ['Compromisso', 'Casa', 'Estudo', 'Trabalho', 'Autocuidado'], campos: 'data hora repete passos' },
    desenvolvimento: { nome: 'Desenvolvimento pessoal', curto: 'Desenvolvimento', foto: 'tarot', pos: '50% 20%', desc: 'Exercícios orientados, reflexões e escrita espontânea.', novo: 'Nova reflexão', cats: ['Exercício', 'Reflexão', 'Conquista', 'Obstáculo superado', 'Escrita espontânea'], campos: 'data', perguntas: ['O que você fez esta semana que a você de um ano atrás acharia difícil?', 'Que limite você precisa colocar, e com quem?', 'Descreva um dia comum em que você se sentiria em paz.', 'Que elogio você tem dificuldade de aceitar? Por quê?', 'O que você continua fazendo só por hábito?', 'Escreva por cinco minutos sem parar e sem corrigir.', 'Qual obstáculo recente mostrou uma força sua?', 'O que você quer aprender a dizer com mais calma?'] },
    estudos: { nome: 'Formação e estudos', curto: 'Estudos', foto: 'livros', desc: 'Disciplinas, materiais, conteúdos e tarefas.', novo: 'Novo estudo', cats: ['Disciplina', 'Conteúdo', 'Tarefa', 'Material', 'Prova'], campos: 'data hora passos foto' },
    projetos: { nome: 'Projetos pessoais', curto: 'Projetos', foto: 'estante', desc: 'Ideias, etapas, prazos e objetivos.', novo: 'Novo projeto', cats: ['Ideia', 'Casa', 'Criativo', 'Profissional', 'Viagem'], campos: 'data passos foto', prazo: 1 },
    literario: { nome: 'Projetos literários', curto: 'Escrita', foto: 'manuscrito', desc: 'Um gabinete para construir histórias e livros.', novo: 'Nova página', cats: ['Ideia', 'Personagem', 'Cenário', 'Pesquisa', 'Capítulo', 'Cena', 'Poema'], campos: 'passos foto' },
    saude: { nome: 'Saúde e autocuidado', curto: 'Autocuidado', foto: 'rosas', pos: '0% 60%', desc: 'Acompanhamento integral, sem metas rígidas.', novo: 'Novo cuidado', cats: ['Bem-estar', 'Alimentação', 'Movimento', 'Sono', 'Consulta'], campos: 'data hora' },
    espiritualidade: { nome: 'Espiritualidade', foto: 'tarot', pos: '50% 90%', desc: 'Práticas, estudos, experiências e referências.', novo: 'Novo registro', cats: ['Prática', 'Estudo', 'Experiência', 'Referência'], campos: 'data foto' },
    habitos: { nome: 'Hábitos e acompanhamento', curto: 'Hábitos', foto: 'velas', pos: '100% 20%', desc: 'Acompanhamento flexível, sem cobrança por sequência perfeita.', novo: 'Novo hábito', cats: ['Corpo', 'Mente', 'Casa', 'Leitura', 'Afeto'], campos: '' },
    experiencias: { nome: 'Experiências e descobertas', curto: 'Experiências', foto: 'rosas', pos: '100% 40%', desc: 'Passeios, descobertas e acontecimentos.', novo: 'Nova experiência', cats: ['Passeio', 'Descoberta', 'Acontecimento', 'Encontro'], campos: 'data foto' },
    diario: { nome: 'Diário pessoal', curto: 'Diário', foto: 'carta', desc: 'Um espaço privado para escrever e guardar memórias.', novo: 'Escrever hoje', cats: ['Dia', 'Memória', 'Sonho', 'Carta'], campos: 'data foto', perguntas: ['O que você quer lembrar de hoje?', 'Que pequena coisa foi bonita hoje?', 'O que ficou por dizer?', 'Como estava o seu corpo hoje?', 'Quem apareceu nos seus pensamentos?', 'O que você deixaria para amanhã?'] },
    arquivo: { nome: 'Arquivo e retrospectivas', curto: 'Arquivo', foto: 'couro', desc: 'O que cada mês guardou, e a lixeira para recuperar o que saiu.' }
  },
  atlas: {
    gabinete: { nome: 'Gabinete', foto: 'barroco-azul', pos: '50% 60%', desc: 'Entre pelas galerias e escolha o caminho que despertar curiosidade.' },
    sorteador: { nome: 'Sorteador', foto: 'celeste-azul', pos: '50% 55%', desc: 'Dezoito modalidades para descobrir sem impor uma sequência.' },
    descobertas: { nome: 'Descobertas', foto: 'estante-azul', desc: 'Um acervo organizado por vinte áreas do conhecimento.', novo: 'Nova descoberta', areas: 1, campos: 'foto', ficha: 1, tipos: ['Conceito', 'Pensador', 'Descoberta', 'História', 'Mito', 'Livro', 'Obra cultural', 'Pergunta investigativa', 'Desafio'] },
    jornadas: { nome: 'Jornadas', foto: 'zodiaco-azul', pos: '70% 40%', desc: 'Percursos próprios, pausáveis e de ritmo livre.', novo: 'Nova jornada', areas: 1, campos: 'passos', ficha: 1, tipos: ['Trilha de aprendizagem'] },
    laboratorio: { nome: 'Laboratório', foto: 'celeste-azul', pos: '50% 0%', desc: 'Investigação, expressão e besteirol.' },
    caderno: { nome: 'Caderno', foto: 'carta-azul', desc: 'Anotações, pesquisas, reflexões e conexões.', novo: 'Nova anotação', cats: ['Ideia', 'Anotação', 'Pesquisa', 'Reflexão', 'Citação', 'Pergunta'], campos: 'data foto' },
    vocabulario: { nome: 'Vocabulário', foto: 'carta-azul', pos: '0% 100%', desc: 'Sua coleção de palavras e expressões.', novo: 'Nova palavra', cats: ['Palavra', 'Expressão', 'Estrangeira'], campos: '', rotTitulo: 'Palavra', rotCorpo: 'Significado', extra: [['sinonimos', 'Sinônimos'], ['exemplo', 'Exemplo de uso']], letras: 1 },
    estante: { nome: 'Estante', foto: 'estante-azul', pos: '100% 100%', desc: 'Livros, filmes, documentários, cursos e outros materiais.', novo: 'Novo item', campos: 'foto', ficha: 1, extra: [['autor', 'Autoria']], tipos: ['Livro', 'Filme', 'Documentário', 'Obra cultural', 'Artigo', 'Curso', 'Podcast'] },
    revisoes: { nome: 'Revisões', foto: 'barroco-azul', pos: '0% 100%', desc: 'Retome palavras, favoritos e o que marcou para revisitar.' },
    calendario: { nome: 'Calendário', foto: 'zodiaco-azul', pos: '70% 40%', desc: 'Uma visão integrada dos registros datados.' },
    glossario: { nome: 'Glossário', foto: 'carta-azul', desc: 'Conceitos, definições e relações entre ideias.', novo: 'Novo conceito', areas: 1, campos: '', rotTitulo: 'Conceito', rotCorpo: 'Definição', extra: [['contexto', 'Contexto ou autoria']], letras: 1 },
    ajuda: { nome: 'Como usar', foto: 'barroco-azul', pos: '50% 20%', desc: 'O que existe em cada canto da Bibliotheca.' }
  },
  central: {
    calendario: { nome: 'Calendário universal', curto: 'Calendário', foto: 'zodiaco', pos: '70% 40%', desc: 'Tudo que tem data, dos dois volumes.' },
    pesquisa: { nome: 'Pesquisa global', curto: 'Pesquisa', foto: 'barroco', pos: '50% 60%', desc: 'Procure nos seus registros e no acervo.' },
    biblioteca: { nome: 'Biblioteca compartilhada', curto: 'Biblioteca', foto: 'estante', desc: 'Leituras, estudos, escrita e descobertas num só lugar.' },
    projetos: { nome: 'Projetos e objetivos', curto: 'Projetos', foto: 'livros', desc: 'Projetos, escrita e jornadas, com o andamento de cada um.' },
    historico: { nome: 'Histórico de atividades', curto: 'Histórico', foto: 'couro', desc: 'O que você guardou, mudou e retirou.' },
    conflitos: { nome: 'Conflitos de sincronização', curto: 'Conflitos', foto: 'tapete', desc: 'Quando duas versões divergem, você escolhe qual fica.' }
  }
};
export const AREAS_SEC = new Set(['descobertas', 'jornadas', 'glossario']);
export const SITUACOES = {
  planner: ['planejado', 'em andamento', 'pausado', 'concluído'],
  atlas: ['não explorado', 'explorando', 'estudando', 'lendo', 'assistindo', 'em andamento', 'pausado', 'revisitar', 'concluído']
};
export const NIVEIS = ['Iniciante', 'Intermediário', 'Avançado'];
