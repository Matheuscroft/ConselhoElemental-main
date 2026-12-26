/**
 * Sigilos arcanos: grade 24x24, area viva 20. Tudo e <path d>, sem <circle> (o circulo e dois arcos).
 * `ornamento` (moldura, cantoneiras, gemas, runas; traco 1px) e desenhado primeiro e some em size <= 16;
 * `traco` e a forma principal (unico por sigilo); `nucleo` so e preenchido no estado ativo, com brilho.
 * Comandos usados: M m L l H h V v A a Z (o teste de limites le so estes). Pontos sao 'h.01' (ponta redonda).
 */
export interface Sigilo { traco: string; nucleo?: string; ornamento?: string }

/** Circulo r8 em (12,12). */
const C8 = 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16Z';
/** Aneis de calendario e tabua base da familia temporal. */
const TABUA = 'M4.5 6h15v14h-15Z M8.5 3.5v4 M15.5 3.5v4';
/** Estrela de 4 pontas centrada em (12,12). */
const ESTRELA = 'M12 7.5 13.3 10.7 16.5 12 13.3 13.3 12 16.5 10.7 13.3 7.5 12 10.7 10.7Z';
/** Cantoneiras nos 4 cantos da grade. */
const CANT = 'M3.6 3.6h.01 M20.4 3.6h.01 M20.4 20.4h.01 M3.6 20.4h.01';
/** Arco duplo: circulo r9.8 inteiro. */
const ANEL = 'M12 2.2a9.8 9.8 0 1 0 0 19.6 9.8 9.8 0 1 0 0-19.6Z';
/** Fio duplo da familia temporal. */
const FIO_TABUA = 'M4.5 10h15';

export const SIGILOS: Record<string, Sigilo> = {
  // Navegacao
  santuario: {
    traco: `${C8} ${ESTRELA}`,
    nucleo: ESTRELA,
    ornamento: `${CANT} M12 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 1 0 0-12.4Z M12 1.6h.01 M12 22.4h.01 M1.6 12h.01 M22.4 12h.01`,
  },
  // Frontao com duas linhas, capiteis, tres colunas e degrau; gema sobre o vertice.
  pilares: {
    traco: 'M3.5 9.5 12 4l8.5 5.5Z M5.5 12h13 M8 14v5 M12 14v5 M16 14v5 M4.5 21h15',
    nucleo: 'M3.5 9.5 12 4l8.5 5.5Z',
    ornamento: `${CANT} M12 1.4l.9.9-.9.9-.9-.9Z M3 23h18`,
  },
  ciclo: {
    traco: 'M12 4.5a7.5 7.5 0 1 1-7.5 7.5 M2.8 12 4.5 8.6 6.2 12Z M12 12h.01',
    nucleo: 'M2.8 12 4.5 8.6 6.2 12Z',
    ornamento: `${CANT} M12 7a5 5 0 1 1-5 5`,
  },
  explorar: {
    traco: 'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z M12 3.3l1.2 1.2-1.2 1.2-1.2-1.2Z M12 18.3l1.2 1.2-1.2 1.2-1.2-1.2Z M3.3 12l1.2-1.2 1.2 1.2-1.2 1.2Z M18.3 12l1.2-1.2 1.2 1.2-1.2 1.2Z',
    nucleo: 'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z',
    ornamento: `${CANT} M6.5 6.5 8 8 M17.5 6.5 16 8 M17.5 17.5 16 16 M6.5 17.5 8 16`,
  },
  conta: {
    traco: 'M12 3 19.5 7.5v9L12 21 4.5 16.5v-9Z M12 8.5a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z M8.5 17a3.5 3.5 0 0 1 7 0',
    nucleo: 'M12 8.5a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z',
    ornamento: `${CANT} M12 1.5h.01 M12 22.5h.01`,
  },

  // Recursos: silhuetas grandes, fechadas e legiveis a 14px. O nucleo e a area solida (ativo); os vazados
  // (miolo, brilho) usam o sentido contrario de desenho para furar o preenchimento.
  // Chama unica de facetas com miolo vazado (sem escada): dias seguidos como uma so labareda.
  ofensiva: {
    traco: 'M13 2 18 8.5 19.5 14 17 19.5 12 22 7 19.5 4.5 14 7 9.5 9.5 12 10 6Z M12 10.5 15.5 15.5 14.2 19.5H9.8L8.5 15.5Z',
    nucleo: 'M13 2 18 8.5 19.5 14 17 19.5 12 22 7 19.5 4.5 14 7 9.5 9.5 12 10 6Z M12 10.5 8.5 15.5 9.8 19.5H14.2L15.5 15.5Z',
  },
  // Coracao facetado; a faceta do alto esquerdo e o brilho: fica vazada quando o estado e ativo.
  vida: {
    traco: 'M12 21 3 11V7.5L6.5 4H9L12 7 15 4H17.5L21 7.5V11Z M3 11 7.8 12.6 12 7',
    nucleo: 'M12 21 3 11 7.8 12.6 12 7 15 4H17.5L21 7.5V11Z',
  },
  // Raio grosso e centrado no losango: resistencia contida, solido no estado ativo.
  stamina: {
    traco: 'M12 1.5 22 12 12 22.5 2 12Z M14 4.5 7.5 13.2H11.4L10 19.5 16.5 10.8H12.6Z',
    nucleo: 'M14 4.5 7.5 13.2H11.4L10 19.5 16.5 10.8H12.6Z',
  },
  // Taijitu limpo: circulo, curva em S e dois pontos cheios; a metade esquerda enche no estado ativo.
  prana: {
    traco: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18Z M12 3a4.5 4.5 0 0 1 0 9 4.5 4.5 0 0 0 0 9 M12 6.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2Z M12 14.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2Z',
    // O ponto de cima fica DENTRO da parte cheia: entra como furo (sentido contrario);
    // o de baixo fica na parte vazia: entra cheio (mesmo sentido do corpo).
    nucleo: 'M12 3a9 9 0 0 0 0 18 4.5 4.5 0 0 1 0-9 4.5 4.5 0 0 0 0-9Z M12 6.4a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 1 1 0-3.2Z M12 14.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2Z',
  },

  // Acoes (mais limpas: so um acento)
  // Cruz alquimica de bracos iguais, losango central e travessas nas quatro pontas.
  criar: {
    traco: 'M12 4v16 M4 12h16 M12 9.5 14.5 12 12 14.5 9.5 12Z',
    nucleo: 'M12 9.5 14.5 12 12 14.5 9.5 12Z',
    ornamento: 'M10 4h4 M10 20h4 M4 10v4 M20 10v4 M12 2h.01 M12 22h.01 M2 12h.01 M22 12h.01',
  },
  editar: {
    traco: 'M15 4.5 19.5 9 11 17.5 6.5 13Z M6.5 13 11 17.5 4.5 19.5Z M13 20.5h7',
    nucleo: 'M6.5 13 11 17.5 4.5 19.5Z',
    ornamento: 'M19 2.5v3 M17.5 4h3',
  },
  buscar: {
    traco: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 1 0 0-13Z M15.5 15.5 20.5 20.5 M10.5 7.5 11.4 9.6 13.5 10.5 11.4 11.4 10.5 13.5 9.6 11.4 7.5 10.5 9.6 9.6Z',
    nucleo: 'M10.5 7.5 11.4 9.6 13.5 10.5 11.4 11.4 10.5 13.5 9.6 11.4 7.5 10.5 9.6 9.6Z',
    ornamento: 'M10.5 5.7a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 1 0 0-9.6Z',
  },
  filtrar: {
    traco: 'M10.5 3.5v6L5.5 19.5h13l-5-10v-6 M9.5 3.5h5 M8.3 15h7.4',
    nucleo: 'M8.3 15h7.4l2.8 4.5H5.5Z',
    ornamento: 'M4 3.5h3 M17 3.5h3 M12 22h.01',
  },
  concluir: { traco: `${C8} M8.3 12.3 11 15 16 9.3`, ornamento: ANEL },
  iniciar: {
    traco: `${C8} M10 8.5 16 12 10 15.5Z`,
    nucleo: 'M10 8.5 16 12 10 15.5Z',
    ornamento: 'M12 2.2h.01 M21.8 12h.01 M12 21.8h.01 M2.2 12h.01',
  },
  pausar: {
    traco: `${C8} M10 9v6 M14 9v6`,
    ornamento: 'M4 4h.01 M20 4h.01 M4 20h.01 M20 20h.01',
  },
  contador: {
    traco: 'M6 6v12 M10 6v12 M14 6v12 M18 6v12 M3.5 15.5 20.5 8.5',
    ornamento: 'M5 3.5h14 M5 20.5h14',
  },
  calendario: {
    traco: `${TABUA} M9 13h.01 M15 13h.01 M9 17h.01 M15 17h.01`,
    ornamento: `${FIO_TABUA} M8.5 1.8h.01 M15.5 1.8h.01`,
  },
  lua: {
    traco: 'M10 4A8 8 0 1 0 20 14 7.5 7.5 0 0 1 10 4Z M17 5.5 17.6 7 19 7.5 17.6 8 17 9.5 16.4 8 15 7.5 16.4 7Z',
    nucleo: 'M17 5.5 17.6 7 19 7.5 17.6 8 17 9.5 16.4 8 15 7.5 16.4 7Z',
    ornamento: 'M4.5 6.5h.01 M20.5 11h.01 M19 19.5h.01',
  },
  estacoes: {
    traco: `${C8} M12 4v16 M4 12h16 M8 8h.01 M16 8h.01 M8 16h.01 M16 16h.01`,
    ornamento: 'M12 1.5v1.5 M12 21v1.5 M1.5 12H3 M21 12h1.5',
  },

  // Acoes de uso diario (um acento no maximo)
  excluir: {
    traco: 'M4.5 6.5h15 M9.5 6.5V4h5v2.5 M6.5 6.5 7.5 20h9l1-13.5 M10 10.5v6 M14 10.5v6',
    nucleo: 'M6.5 6.5 7.5 20h9l1-13.5Z',
    ornamento: 'M12 1.8h.01',
  },
  relogio: {
    traco: `${C8} M12 8v4 M12 12l3 2`,
    nucleo: 'M12 10.3 13.7 12 12 13.7 10.3 12Z',
    ornamento: 'M12 1.8h.01 M12 22.2h.01',
  },
  desfazer: {
    traco: 'M4 12a8 8 0 1 0 2.4-5.7L4 8.6 M4 4v4.6h4.6',
    ornamento: 'M20.5 12h.01',
  },
  pular: {
    traco: 'M5 6.5 11.5 12 5 17.5Z M12.5 6.5 19 12 12.5 17.5Z',
    nucleo: 'M5 6.5 11.5 12 5 17.5Z M12.5 6.5 19 12 12.5 17.5Z',
    ornamento: 'M21 6.5v11',
  },
  baixar: {
    traco: 'M12 4v7.5 M8.5 11.5 12 15.5 15.5 11.5Z M5 20h14',
    nucleo: 'M8.5 11.5 12 15.5 15.5 11.5Z',
    ornamento: 'M3 22h.01 M21 22h.01',
  },
  compartilhar: {
    traco: 'M6.5 9.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4Z M17.5 3.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4Z M17.5 15.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4Z M8.4 10.9 15.6 7.05 M8.4 13.1 15.6 16.95',
    nucleo: 'M6.5 9.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4Z',
    ornamento: 'M21.5 12h.01',
  },
  lembrete: {
    traco: 'M6 17.5V11a6 6 0 0 1 12 0v6.5 M4.5 17.5h15 M12 20.8h.01',
    nucleo: 'M6 17.5V11a6 6 0 0 1 12 0v6.5Z',
    ornamento: 'M2.5 9v3 M21.5 9v3',
  },
  arrastar: { traco: 'M9 6h.01 M15 6h.01 M9 12h.01 M15 12h.01 M9 18h.01 M15 18h.01' },
  mais: { traco: 'M12 5h.01 M12 12h.01 M12 19h.01' },

  // Glifos de servico: traco simples, sem ornamento nem alquimia (legibilidade antes de beleza)
  chevron: { traco: 'M7 9.5 12 14.5 17 9.5' },
  voltar: { traco: 'M19 12H5 M11 6 5 12 11 18' },
  seta: { traco: 'M5 12h14 M13 6l6 6-6 6' },
  fechar: { traco: 'M6 6 18 18 M18 6 6 18' },

  // Dominios
  // Haltere: 2 anilhas de cada lado, barra no meio.
  treino: {
    traco: 'M2.5 9.5h2.5v5H2.5Z M6 7h3v10H6Z M9 12h6 M15 7h3v10h-3Z M19 9.5h2.5v5H19Z',
    nucleo: 'M6 7h3v10H6Z M15 7h3v10h-3Z',
    ornamento: `${CANT} M12 3.5h.01 M12 20.5h.01`,
  },
  // Figura vitruviana: cabeca, bracos abertos, tronco, pernas, no circulo.
  corpo: {
    traco: `${C8} M12 7.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6Z M7.5 11.7h9 M12 11v4 M9.5 18 12 15 14.5 18`,
    nucleo: 'M12 7.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6Z',
    ornamento: `${CANT} M12 1.6h.01 M12 22.4h.01`,
  },
  livro: {
    traco: 'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M4 19a2 2 0 0 1 2-2h13 M10 3v8l2-2 2 2V3',
    nucleo: 'M10 3v8l2-2 2 2V3Z',
    ornamento: 'M21 6v3 M21 12v3',
  },
  // O ofício: a maleta do trabalho, com o fecho aceso.
  oficio: {
    traco: 'M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2 M4 13h16',
    nucleo: 'M12 12.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6Z',
    ornamento: 'M12 1.8h.01 M3 4.5h.01 M21 4.5h.01',
  },
  // A carreira: os degraus que sobem até a estrela acesa (traço provisório; o desenho final passa por Fábio).
  carreira: {
    traco: 'M3 20H7.5V16H12V12H16.5V8H21 M3 20V21.5H21V8 M17.8 4.4 18.9 2 20 4.4 22.4 5 20 5.6',
    nucleo: 'M18.9 2 19.7 4.2 21.9 5 19.7 5.8 18.9 8 18.1 5.8 15.9 5 18.1 4.2Z',
    ornamento: 'M3 13h.01 M7.5 9.5h.01 M12 6h.01',
  },
  // O negócio próprio: a banca de toldo com a estrela acesa dentro (traço provisório; o desenho final passa por Fábio).
  negocio: {
    traco: 'M4.5 3.5H19.5L22 8.5H2Z M2 8.5A2.5 2.5 0 0 0 7 8.5 2.5 2.5 0 0 0 12 8.5 2.5 2.5 0 0 0 17 8.5 2.5 2.5 0 0 0 22 8.5 M4 11.5V21H20V11.5',
    nucleo: 'M12 11.5 13.2 14.3 16 15.5 13.2 16.7 12 19.5 10.8 16.7 8 15.5 10.8 14.3Z',
    ornamento: 'M6.5 18.2h.01 M17.5 18.2h.01',
  },
  // O diário: o livro aberto com a gota de tinta (traço provisório; o desenho final passa por Fábio).
  diario: {
    traco: 'M12 7.5 8 5H2V18H8L12 20.5 16 18H22V5H16Z M12 13V20.5 M4.5 14.5H8',
    nucleo: 'M12 2 13.6 5.2 12 7.2 10.4 5.2Z',
    ornamento: 'M5 8.6h2.4 M16.6 8.6h2.4 M16.6 11.6h2.4',
  },
  // O repouso: a lua sobre o leito.
  repouso: {
    traco: 'M14.5 3.5a4.5 4.5 0 1 0 4 6.6 3.6 3.6 0 0 1-4-6.6Z M3 12v8 M3 17h18v3 M21 17v-1.5a2.5 2.5 0 0 0-2.5-2.5H8v4',
    nucleo: 'M14.5 3.5a4.5 4.5 0 1 0 4 6.6 3.6 3.6 0 0 1-4-6.6Z',
    ornamento: 'M5 4.5h.01 M8.5 8h.01 M21.5 4h.01',
  },
  // O caldeirão: a panela com o vapor.
  caldeirao: {
    traco: 'M4 11h16 M5.5 11v3a6.5 6.5 0 0 0 13 0v-3 M3 11h1 M20 11h1 M9 20L8 21.5 M15 20L16 21.5',
    nucleo: 'M5.5 11v3a6.5 6.5 0 0 0 13 0v-3Z',
    ornamento: 'M9 3.5L8 5.5L10 7L9 8.5 M15 3.5L14 5.5L16 7L15 8.5 M12 2h.01',
  },
  // A morada: o telhado e a porta, com a faísca da casa em ordem (traço provisório; o desenho final passa por Fábio).
  morada: {
    traco: 'M3 11.5 12 4l9 7.5 M5.5 10v10h13V10 M10 20v-5.5h4V20',
    nucleo: 'M10 20v-5.5h4V20Z',
    ornamento: 'M17.5 5.5h.01 M20 3h.01 M4 4h.01',
  },
  // O jardim: o broto de duas folhas no vaso (traço provisório; o desenho final passa por Fábio).
  jardim: {
    traco: 'M6 15h12 M7.2 15l1.2 6h7.2l1.2-6 M12 15V8.5 M12 11.5C8.6 11.5 6.4 9.6 6 6 9.6 6 12 8 12 11.5Z M12 8.8C12 5.4 14.2 3.2 18 3 18 6.6 15.6 8.8 12 8.8Z',
    nucleo: 'M12 8.8C12 5.4 14.2 3.2 18 3 18 6.6 15.6 8.8 12 8.8Z',
    ornamento: 'M3.5 11.5h.01 M20.5 10.5h.01 M9 2.8h.01',
  },
  // O sopro: três fios de vento que se enrolam, com o do meio aceso (traço provisório; o desenho final passa por Fábio).
  sopro: {
    traco: 'M3 8.6H12.6A2.6 2.6 0 1 0 10 6 M2.4 12.4H18A2.9 2.9 0 1 1 15.1 15.3 M5 16.2H10.6A2.3 2.3 0 1 1 8.3 18.5',
    nucleo: 'M2.4 12.4H18A2.9 2.9 0 1 1 15.1 15.3',
    ornamento: 'M18.6 5.4h.01 M21.4 9h.01 M4.2 20.6h.01',
  },
  // O altar: a mesa de pedra com a chama acesa (traço provisório; o desenho final passa por Fábio).
  altar: {
    traco: 'M4.6 12.4H19.4V14.8H4.6Z M6.8 14.8V20.2 M17.2 14.8V20.2 M5.2 20.2H18.8 M12 12.4V10.4 M12 3.6C13.8 5.4 14.4 6.8 14.4 8 14.4 9.4 13.4 10.4 12 10.4 10.6 10.4 9.6 9.4 9.6 8 9.6 6.8 10.2 5.4 12 3.6Z',
    nucleo: 'M12 3.6C13.8 5.4 14.4 6.8 14.4 8 14.4 9.4 13.4 10.4 12 10.4 10.6 10.4 9.6 9.4 9.6 8 9.6 6.8 10.2 5.4 12 3.6Z',
    ornamento: 'M12 1.6h.01 M5.4 7.6h.01 M18.6 7.6h.01',
  },
  // Os corpos: duas camadas em volta do centro, a estrela do éter (traço provisório; o desenho final passa por Fábio).
  corpos: {
    traco: 'M12 2.6A7.4 9.4 0 1 0 12 21.4 7.4 9.4 0 1 0 12 2.6Z M12 6.2A4.6 5.8 0 1 0 12 17.8 4.6 5.8 0 1 0 12 6.2Z M12 9.4 12.7 11.3 14.6 12 12.7 12.7 12 14.6 11.3 12.7 9.4 12 11.3 11.3Z',
    nucleo: 'M12 9.4 12.7 11.3 14.6 12 12.7 12.7 12 14.6 11.3 12.7 9.4 12 11.3 11.3Z',
    ornamento: 'M2.4 12h.01 M21.6 12h.01 M3.8 5h.01 M20.2 5h.01 M3.8 19h.01 M20.2 19h.01',
  },
  // O bestiário: a pegada, com a almofada acesa (traço provisório; o desenho final passa por Fábio).
  bestiario: {
    traco: 'M12 11.8C9.3 11.8 6.8 14.4 6.8 16.9 6.8 18.8 8.2 19.8 9.7 19.8 10.7 19.8 11.2 19.3 12 19.3 12.8 19.3 13.3 19.8 14.3 19.8 15.8 19.8 17.2 18.8 17.2 16.9 17.2 14.4 14.7 11.8 12 11.8Z M8.9 4.2A1.7 2.3 0 1 0 8.9 8.8 1.7 2.3 0 1 0 8.9 4.2Z M15.1 4.2A1.7 2.3 0 1 0 15.1 8.8 1.7 2.3 0 1 0 15.1 4.2Z M4.7 9A1.5 2 0 1 0 4.7 13 1.5 2 0 1 0 4.7 9Z M19.3 9A1.5 2 0 1 0 19.3 13 1.5 2 0 1 0 19.3 9Z',
    nucleo: 'M12 11.8C9.3 11.8 6.8 14.4 6.8 16.9 6.8 18.8 8.2 19.8 9.7 19.8 10.7 19.8 11.2 19.3 12 19.3 12.8 19.3 13.3 19.8 14.3 19.8 15.8 19.8 17.2 18.8 17.2 16.9 17.2 14.4 14.7 11.8 12 11.8Z',
    ornamento: 'M12 1.8h.01 M2.6 5.6h.01 M21.4 5.6h.01',
  },
  // As listas: o pergaminho aberto entre dois bastões; a primeira linha já foi feita e virou estrela.
  listas: {
    traco: 'M3.5 4h17 M3.5 20h17 M5.8 4v16 M18.2 4v16 M9.2 6.6 10 8.6 12 9.4 10 10.2 9.2 12.2 8.4 10.2 6.4 9.4 8.4 8.6Z M13.8 9.4h2 M8.5 14h7 M8.5 17h4.5',
    nucleo: 'M9.2 6.6 10 8.6 12 9.4 10 10.2 9.2 12.2 8.4 10.2 6.4 9.4 8.4 8.6Z',
    ornamento: 'M1.8 4h.01 M22.2 4h.01 M1.8 20h.01 M22.2 20h.01 M12 1.6h.01 M12 22.4h.01',
  },
  // Os documentos: a ficha com o retrato aceso e as linhas do lado (traço provisório; o desenho final passa por Fábio).
  documentos: {
    traco: 'M3.5 5H20.5V19H3.5Z M8.6 8A2 2 0 1 0 8.6 12 2 2 0 1 0 8.6 8Z M5.6 16.2C5.9 14.2 7 13.4 8.6 13.4 10.2 13.4 11.3 14.2 11.6 16.2 M14 9h3.6 M14 12h3.6 M14 15h2',
    nucleo: 'M8.6 8A2 2 0 1 0 8.6 12 2 2 0 1 0 8.6 8Z',
    ornamento: 'M1.6 5h.01 M22.4 5h.01 M1.6 19h.01 M22.4 19h.01 M12 2.4h.01 M12 21.6h.01',
  },
  // O ateliê: o pincel com a ponta molhada e as faíscas da criação.
  atelie: {
    traco: 'M20.5 3.5 11 13 M9 11.5C6.5 11.5 5 13.3 5 15.5 5 16.8 4.3 18 3.2 18.8 7.2 19.7 11.5 18 11.5 14.5A3 3 0 0 0 9 11.5Z',
    nucleo: 'M9 11.5C6.5 11.5 5 13.3 5 15.5 5 16.8 4.3 18 3.2 18.8 7.2 19.7 11.5 18 11.5 14.5A3 3 0 0 0 9 11.5Z',
    ornamento: 'M17 15h.01 M20 12h.01 M5 5h.01 M8 3h.01',
  },
  // A enfermaria: a cruz de pontas redondas, com o pulso atravessando.
  enfermaria: {
    traco: 'M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6Z M2 12h4.5l1.5-2.5 2 5 1.5-2.5h2.5',
    nucleo: 'M10.5 10.5h3v3h-3Z',
    ornamento: 'M3.5 3.5h.01 M20.5 3.5h.01 M3.5 20.5h.01 M20.5 20.5h.01',
  },
  // Os laços: duas voltas que se cruzam sobre a água.
  lacos: {
    traco: 'M9 5.5a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z M15 5.5a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z M5 20a3.5 2 0 0 1 7 0 3.5 2 0 0 0 7 0',
    nucleo: 'M12 8a5 5 0 0 1 0 5 5 5 0 0 1 0-5Z',
    ornamento: 'M12 2.5h.01 M2.5 20h.01 M21.5 20h.01',
  },
  // A arcádia: a ilha que flutua, com uma árvore só e a lua.
  arcadia: {
    traco: 'M3 14.5H21L18.2 17.2 15.6 17.8 13.4 21 11.4 18.9 8.6 18.6 6 16.9Z M14 14.5V8.5 M11.2 11A3 3 0 0 1 10.6 5.6 3.7 3.7 0 0 1 17.6 5.2 3 3 0 0 1 17 11Z M6.3 4.4A2.7 2.7 0 1 0 8 8.9 3.3 3.3 0 0 1 6.3 4.4Z',
    nucleo: 'M6.3 4.4A2.7 2.7 0 1 0 8 8.9 3.3 3.3 0 0 1 6.3 4.4Z',
    ornamento: 'M20.5 7.5h.01 M3 11.5h.01 M8.5 1.8h.01 M8.5 16.3h5',
  },
  // O liceu: o capelo com a borla.
  liceu: {
    traco: 'M2.5 9 12 4.5 21.5 9 12 13.5Z M6.5 11V16.5C9.5 19.1 14.5 19.1 17.5 16.5V11 M21.5 9v6.5',
    nucleo: 'M12 7.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 1 0 0-2.4Z',
    ornamento: 'M12 2h.01 M4 20.5h.01 M20 20.5h.01',
  },
  // O cofre: a porta com o segredo no meio e os pés.
  cofre: {
    traco: 'M4 4.5h16v14H4Z M12 8a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7Z M12 8v2 M12 13v2 M8.5 11.5h2 M13.5 11.5h2 M6.5 18.5v2 M17.5 18.5v2',
    nucleo: 'M12 8a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7Z',
    ornamento: 'M6 6.5h.01 M18 6.5h.01 M6 16.5h.01 M18 16.5h.01 M12 2h.01',
  },
  // A maré: o sol baixo sobre duas ondas.
  mare: {
    traco: 'M12 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Z M3 14a3 3 0 0 1 4.5 0 3 3 0 0 0 4.5 0 3 3 0 0 1 4.5 0 3 3 0 0 0 4.5 0 M3 19a3 3 0 0 1 4.5 0 3 3 0 0 0 4.5 0 3 3 0 0 1 4.5 0 3 3 0 0 0 4.5 0',
    nucleo: 'M12 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Z',
    ornamento: 'M5.5 6.5h.01 M18.5 6.5h.01 M12 1.8h.01',
  },
  grimorio: {
    traco: 'M12 6.5 4 5.5v13l8 1 8-1v-13Z M12 9 14.5 13h-5Z M12 13v6.5',
    nucleo: 'M12 9 14.5 13h-5Z',
    ornamento: `${CANT} M6.5 9h1.5 M6.5 11.5h1.5 M16 9h1.5 M16 11.5h1.5`,
  },
  ritual: {
    traco: 'M5 20.5h14 M7.5 20.5v-3h9v3 M10.5 17.5v-8h3v8 M12 3.5 13.6 7.5h-3.2Z',
    nucleo: 'M12 3.5 13.6 7.5h-3.2Z',
    ornamento: 'M8.5 4.5 7 3 M15.5 4.5 17 3 M3 22.5h18 M12 1.6h.01',
  },
  invocar: {
    traco: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 1 0 0-17Z M12 5 18.06 15.5H5.94Z M12 19 18.06 8.5H5.94Z',
    ornamento: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Z',
  },
  forja: {
    traco: 'M3.5 9.5h17l-3 3.5H14v3.5l2.5 3h-9l2.5-3V13H8Z M12 3 13.5 6.5h-3Z',
    nucleo: 'M12 3 13.5 6.5h-3Z',
    ornamento: 'M17 5h.01 M19.5 7h.01 M6 5.5h.01 M5 22h14',
  },
  dominios: {
    traco: 'M12 2.5 14.5 5 12 7.5 9.5 5Z M5.5 15l2.5 2.5-2.5 2.5-2.5-2.5Z M18.5 15l2.5 2.5-2.5 2.5-2.5-2.5Z M12 7.5v5.5l-4 3.5 M12 13l4 3.5',
    ornamento: 'M2.5 12.5h.01 M21.5 12.5h.01 M5.5 5.5h.01 M18.5 5.5h.01 M12 22h.01',
  },
  astrolabio: {
    traco: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 1 0 0-17Z M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z M12 12 17.5 6.5',
    ornamento: 'M12 1.5v1.5 M12 21v1.5 M1.5 12H3 M21 12h1.5 M5.6 5.6 6.6 6.6 M18.4 5.6 17.4 6.6 M5.6 18.4 6.6 17.4 M18.4 18.4 17.4 17.4',
  },
  // Duas cartas abertas em leque, com um losango na da frente.
  // Os chakras: o eixo com três centros e a flor no alto.
  chakras: {
    traco: 'M12 8v13 M12 2l2 3-2 3-2-3Z M9.5 11.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0-5 0Z M9.5 17.5a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0-5 0Z',
    nucleo: 'M12 2l2 3-2 3-2-3Z',
    ornamento: 'M6 5h.01 M18 5h.01 M5 11.5h.01 M19 11.5h.01 M6 17.5h.01 M18 17.5h.01',
  },
  oraculo: {
    traco: 'M9 5h9.5v14.5H9Z M9 7.5 4.5 9 8 19.5 M13.75 9 16 12.25 13.75 15.5 11.5 12.25Z',
    nucleo: 'M13.75 9 16 12.25 13.75 15.5 11.5 12.25Z',
    ornamento: 'M13.75 2h.01 M21.5 4h.01 M21.5 20.5h.01 M3 5.5h.01 M4 21h.01',
  },
  // Horizonte com tres colunas: a leitura do que foi registrado.
  panorama: {
    traco: 'M3.5 19.5h17 M6.5 19.5v-6 M12 19.5V8.5 M17.5 19.5V11',
    nucleo: 'M12 19.5V8.5',
    ornamento: 'M3.5 8.5 8 5.5 13 4.5 20.5 3.5 M3 22h18',
  },
  laboratorio: {
    traco: 'M9.5 3h5 M10.5 3v6L5 19.5a1 1 0 0 0 .9 1.5h12.2a1 1 0 0 0 .9-1.5L13.5 9V3 M7.8 15h8.4',
    nucleo: 'M7.8 15h8.4',
  },
  mapa: {
    traco: 'M6 4 8.5 8.5h-5Z M18 15.5 20.5 20h-5Z M10.5 7.5h.01 M13.5 8.5h.01 M14 11.5h.01 M11.5 13.5h.01 M14.5 15.5h.01',
    nucleo: 'M6 4 8.5 8.5h-5Z',
    ornamento: 'M2.5 2.5h19v19h-19Z',
  },
  // Dois picos com bandeira no cume mais alto.
  jornada: {
    traco: 'M3.5 20.5 9.5 11 12.5 15.5 15.5 10 20.5 20.5Z M15.5 10V4 M15.5 4 18.5 5.5 15.5 7',
    nucleo: 'M15.5 4 18.5 5.5 15.5 7Z',
    ornamento: 'M3 22.5h18 M5.5 5h.01 M9 3.5h.01',
  },
  // Zigurate de tres degraus com gema de coroa.
  obra: {
    traco: 'M3.5 20.5h17V17h-17Z M6.5 17v-3.5h11V17 M9.5 13.5V10h5v3.5 M12 2.8l1.6 2.6L12 8l-1.6-2.6Z',
    nucleo: 'M12 2.8l1.6 2.6L12 8l-1.6-2.6Z',
    ornamento: 'M7 5.5 8.5 7 M17 5.5 15.5 7 M12 1.4h.01 M3 22.5h18',
  },
  historico: {
    traco: 'M6.5 4h11L12 12Z M6.5 20h11L12 12Z',
    nucleo: 'M9 20h6l-3-4.5Z',
    ornamento: 'M5 2.5h14 M5 21.5h14',
  },
  configuracoes: {
    traco: 'M12 6.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 1 0 0-11Z M12 2.5v2 M12 19.5v2 M2.5 12h2 M19.5 12h2 M17.3 6.7 18.7 5.3 M17.3 17.3 18.7 18.7 M6.7 17.3 5.3 18.7 M6.7 6.7 5.3 5.3 M12 9.5 14.2 13.3H9.8Z',
    nucleo: 'M12 9.5 14.2 13.3H9.8Z',
    ornamento: 'M12 7.7a4.3 4.3 0 1 0 0 8.6 4.3 4.3 0 1 0 0-8.6Z',
  },
  som: {
    traco: 'M8.5 5 13.5 16h-10Z M7 19h3 M16 8.5a5 5 0 0 1 0 6 M19 6.5a8 8 0 0 1 0 10',
    nucleo: 'M8.5 5 13.5 16h-10Z',
    ornamento: 'M8.5 2.8h.01 M21.5 4.5h.01 M22 11.5h.01 M21.5 18.5h.01',
  },
  vibracao: {
    traco: 'M12 6 17 12 12 18 7 12Z M3 9.5v5 M5.5 8v8 M18.5 8v8 M21 9.5v5',
    nucleo: 'M12 6 17 12 12 18 7 12Z',
    ornamento: 'M1.5 12h.01 M22.5 12h.01 M12 2.5h.01 M12 21.5h.01',
  },
  conquista: {
    traco: 'M12 8a6 6 0 1 0 0 12 6 6 0 1 0 0-12Z M8 3.5 10 9.3 M16 3.5 14 9.3 M12 11 12.9 13.1 15 14 12.9 14.9 12 17 11.1 14.9 9 14 11.1 13.1Z',
    nucleo: 'M12 11 12.9 13.1 15 14 12.9 14.9 12 17 11.1 14.9 9 14 11.1 13.1Z',
    ornamento: 'M12 9.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9Z M12 21.8h.01',
  },
  alerta: {
    traco: 'M12 5 20 19H4Z M12 10.5v3.5 M12 16.5h.01',
    ornamento: 'M12 2.3h.01 M2.5 21.5h.01 M21.5 21.5h.01',
  },

  // Elementos: cristal, chama, gota com onda e espiral de vento, em traco fino (so M L H V A Z).
  fogo: {
    traco: 'M12.5 2.5A10 10 0 0 1 18.5 14.5 6.5 6.5 0 0 1 5.5 14.5 7 7 0 0 1 8.5 8.5 4.5 4.5 0 0 0 11 11.5 9 9 0 0 0 12.5 2.5Z M12 13A6 6 0 0 1 14.6 17.4 2.6 2.6 0 0 1 9.4 17.4 6 6 0 0 1 12 13Z',
    nucleo: 'M12 13A6 6 0 0 1 14.6 17.4 2.6 2.6 0 0 1 9.4 17.4 6 6 0 0 1 12 13Z',
    ornamento: 'M19.5 5.5h.01 M4.5 6h.01 M17 2h.01',
  },
  ar: {
    traco: 'M11.5 10.5A1.75 1.75 0 0 1 11.5 7 3.5 3.5 0 0 1 11.5 14 5.25 5.25 0 0 1 11.5 3.5 7 7 0 0 1 11.5 17.5H4 M7.5 20.5H15',
    nucleo: 'M11.5 7A1.75 1.75 0 0 1 11.5 10.5 1.75 1.75 0 0 1 11.5 7Z',
    ornamento: 'M3 13.5h2.5 M21 4.5h.01 M17.5 20h2.5',
  },
  agua: {
    traco: 'M12 2.5 6.74 12.12A6 6 0 1 0 17.26 12.12Z M6.1 16A4 4 0 0 1 12 16 4 4 0 0 0 17.9 16',
    nucleo: 'M6.1 16A4 4 0 0 1 12 16 4 4 0 0 0 17.9 16 6 6 0 0 1 6.1 16Z',
    ornamento: 'M2.5 20.5h2.5 M19 20.5h2.5',
  },
  terra: {
    traco: 'M12 3 19 7.5 19 16 12 20.5 5 16 5 7.5Z M5 7.5 12 12 19 7.5 M12 12V20.5 M12 7.5 15.5 9.8 M14.5 17.6 19 14.7 M5.5 22.5h13',
    nucleo: 'M12 3 19 7.5 12 12 5 7.5Z M12 12 19 7.5 19 16 12 20.5Z',
    ornamento: 'M3.5 17.5 5 16 M20.5 17.5 19 16',
  },

  // Variantes de rota
  semana: { traco: `${TABUA} M7.5 14h9`, ornamento: `${FIO_TABUA} M7.5 17.5h5` },
  ano: {
    traco: `${TABUA} M8 13h.01 M12 13h.01 M16 13h.01 M8 17h.01 M12 17h.01 M16 17h.01`,
    ornamento: `${FIO_TABUA} M12 2.3h.01 M10.5 22h3`,
  },
  agenda: {
    traco: `${TABUA} M7.5 12h.01 M10 12h6.5 M7.5 16h.01 M10 16h4`,
    ornamento: `${FIO_TABUA} M3 3.5h.01 M21 3.5h.01`,
  },
  treinoSemana: {
    traco: `${TABUA} M12 11.5 14.5 14.5 12 17.5 9.5 14.5Z`,
    nucleo: 'M12 11.5 14.5 14.5 12 17.5 9.5 14.5Z',
    ornamento: `${FIO_TABUA} M4 22h16`,
  },
  painel: {
    traco: 'M4 17a8 8 0 0 1 16 0Z M12 17 16 11.5 M12 17h.01',
    nucleo: 'M4 17a8 8 0 0 1 16 0Z',
    ornamento: 'M12 6v1.5 M5.8 8.8 6.9 9.9 M18.2 8.8 17.1 9.9 M3 12.5h1.5 M19.5 12.5H21 M5 20h14',
  },
  tendencias: {
    traco: 'M4.5 4v16h15 M8 15.5 11.5 11.5 14.5 14 19 8',
    ornamento: 'M7 4.5h3 M7 7h5 M3 22h.01',
  },
  modalidades: {
    traco: 'M2.5 12 5 9.5 7.5 12 5 14.5Z M9.5 12 12 9.5 14.5 12 12 14.5Z M16.5 12 19 9.5 21.5 12 19 14.5Z M4.5 18.5h15',
    ornamento: 'M5 6.5h.01 M12 6.5h.01 M19 6.5h.01 M4.5 21.5h15',
  },
  cassino: {
    traco: 'M12 3.5 20.5 12 12 20.5 3.5 12Z M12 8.5h.01 M12 12h.01 M12 15.5h.01',
    ornamento: 'M12 1.5h.01 M12 22.5h.01 M1.5 12h.01 M22.5 12h.01',
  },
  arquivo: {
    traco: 'M4.5 5h15v4h-15Z M6 9v10.5h12V9 M10 13h4',
    ornamento: 'M3 2.5h18 M8 21.5h8',
  },
  meteoro: {
    traco: 'M16 13.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Z M14 14 5 5 M10.5 16 5.5 11 M16 10.5 11 5.5',
    nucleo: 'M16 13.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Z',
    ornamento: 'M19 4h.01 M21 8.5h.01 M5 20.5h.01 M2.5 17h.01',
  },

  // Estudo livre: as páginas do livro aberto são asas, com a gema no alto.
  livroAlado: {
    traco: 'M12 20.5A9.5 9.5 0 0 0 5 17.8A3 3 0 0 1 3.6 13.6A3 3 0 0 1 2.7 9.4A3 3 0 0 1 2.2 5A13.5 13.5 0 0 1 12 11.5A13.5 13.5 0 0 1 21.8 5A3 3 0 0 1 21.3 9.4A3 3 0 0 1 20.4 13.6A3 3 0 0 1 19 17.8A9.5 9.5 0 0 0 12 20.5Z M12 11.5v9 M12 2.2l1.7 2.5-1.7 2.5-1.7-2.5Z',
    nucleo: 'M12 2.2l1.7 2.5-1.7 2.5-1.7-2.5Z',
    ornamento: 'M6 9.6A10 10 0 0 1 9.8 13 M6.6 13.6A8 8 0 0 1 9.8 16.2 M18 9.6A10 10 0 0 0 14.2 13 M17.4 13.6A8 8 0 0 0 14.2 16.2',
  },
  // Dica: a lanterna acesa.
  lanterna: {
    traco: 'M10.2 4.2a1.8 1.8 0 1 1 3.6 0 M6.5 9 10 5.5h4L17.5 9Z M7.8 9v9 M16.2 9v9 M6 18h12v3H6Z M12 10.8 14 13.8A2.1 2.1 0 1 1 10 13.8Z',
    nucleo: 'M12 10.8 14 13.8A2.1 2.1 0 1 1 10 13.8Z',
    ornamento: 'M3 13.5h1.8 M19.2 13.5H21 M4 8.6 5 9.4 M20 8.6 19 9.4',
  },
  // Tudo em dia: o pergaminho enrolado e lacrado.
  pergaminhoLacrado: {
    traco: 'M5.5 7.5h13 M5.5 16.5h13 M5.5 7.5a1.8 4.5 0 1 0 0 9 1.8 4.5 0 1 0 0-9Z M18.5 7.5a1.8 4.5 0 0 1 0 9 M12 9l2.2 3-2.2 3-2.2-3Z M11 7.5v2.6 M13 7.5v2.6 M11 14v2.5 M13 14v2.5',
    nucleo: 'M12 9l2.2 3-2.2 3-2.2-3Z',
    ornamento: 'M8 4.4h.01 M12 3.4h.01 M16 4.4h.01 M8 19.6h.01 M12 20.6h.01 M16 19.6h.01',
  },
  // Nada pendente no dia: a ampulheta deitada, com a areia em repouso.
  ampulhetaDeitada: {
    traco: 'M3.5 5.5v11 M20.5 5.5v11 M4.6 6.5A8.5 5.4 0 0 1 11.2 11 8.5 5.4 0 0 1 4.6 15.5Z M19.4 6.5A8.5 5.4 0 0 0 12.8 11 8.5 5.4 0 0 0 19.4 15.5Z M2.5 20h19',
    nucleo: 'M4.6 13H10A8.5 5.4 0 0 1 4.6 15.5Z M19.4 13H14A8.5 5.4 0 0 0 19.4 15.5Z',
    ornamento: 'M4.6 13H10 M19.4 13H14 M8 22h8',
  },
  // Personalizar a aparência: o pote de tintura e o pincel.
  tintura: {
    traco: 'M4 13.5h10.5v4.5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3Z M3 13.5h12.5 M9 13.5 14.4 8.1 M14.4 8.1A6 6 0 0 1 21 2.8 6 6 0 0 1 16.2 9.9Z',
    nucleo: 'M14.4 8.1A6 6 0 0 1 21 2.8 6 6 0 0 1 16.2 9.9Z',
    ornamento: 'M5.8 17h6.9 M19 14l1.1 1.6-1.1 1.6-1.1-1.6Z M7 6h.01 M10 4h.01',
  },
  // Laços sem ninguém ainda: a primeira gota na água quieta.
  aguaQuieta: {
    traco: 'M12 2 14.6 6.7A3 3 0 1 1 9.4 6.7Z M2.8 17.8a9.2 3.7 0 1 0 18.4 0 9.2 3.7 0 1 0-18.4 0Z M7.6 17.8a4.4 1.5 0 1 0 8.8 0 4.4 1.5 0 1 0-8.8 0Z',
    nucleo: 'M12 2 14.6 6.7A3 3 0 1 1 9.4 6.7Z',
    ornamento: 'M4.5 11.5h.01 M19.5 11.5h.01',
  },
  // Reflexão: o espelho com a lua dentro.
  espelho: {
    traco: 'M12 2.3a6.2 7 0 1 0 0 14 6.2 7 0 1 0 0-14Z M12 16.3v3.2 M12 19.3l1.2 1.3-1.2 1.3-1.2-1.3Z M13.2 5.8A3.8 3.8 0 1 0 15 11.8 4.6 4.6 0 0 1 13.2 5.8Z',
    nucleo: 'M13.2 5.8A3.8 3.8 0 1 0 15 11.8 4.6 4.6 0 0 1 13.2 5.8Z',
    ornamento: 'M9 17.8h6 M3.6 5h.01 M20.4 5h.01 M3.6 13.6h.01 M20.4 13.6h.01',
  },
  // O costume de sono: a lua que volta todo dia.
  costumeDaNoite: {
    traco: 'M20.4 10.2A8.6 8.6 0 1 1 17 5.1 M17.4 1.9V5.4H13.9 M12.8 7.6A4.7 4.7 0 1 0 16.2 14.3 5.6 5.6 0 0 1 12.8 7.6Z',
    nucleo: 'M12.8 7.6A4.7 4.7 0 1 0 16.2 14.3 5.6 5.6 0 0 1 12.8 7.6Z',
    ornamento: 'M16.4 10h.01',
  },
  // Ponto de partida: o estandarte fincado e o caminho à frente.
  estandarte: {
    traco: 'M6.5 2.5v18.5 M3.5 21h6 M6.5 4H20L16.8 8.6 20 13.2H6.5 M11.4 5.9l1.8 2.7-1.8 2.7-1.8-2.7Z',
    nucleo: 'M11.4 5.9l1.8 2.7-1.8 2.7-1.8-2.7Z',
    ornamento: 'M12.5 21h2 M17 21h1 M20.3 21h.01 M3.4 4h.01 M3.4 13.2h.01',
  },
};
