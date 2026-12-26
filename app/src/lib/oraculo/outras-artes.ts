/**
 * As outras artes do Oráculo (ADR-031, fase 9): runas, I Ching, números e as que a pessoa faz com as mãos e só registra. Como no tarô, é
 * convite à reflexão: não prevê, não dá pontos e não interpreta o que a pessoa viu. Uma consulta por linha (`oracle_entries`, tipo
 * `consulta`). Conteúdo íntimo: nada vai para recado, painel ou Santuário. Puro.
 */
import { acasoDoAparelho, inteiroAte, type Acaso } from './baralho';
import { codigosValidos, escudoDe, figuraPorCodigo } from './figuras-da-terra';
import { RUNAS, hexagramaDe, runaPorId, type Hexagrama } from './runas-e-hexagramas';

export type ArteId = 'runas' | 'iching' | 'geomancia' | 'numeros' | 'pendulo' | 'cartas' | 'borra' | 'mao' | 'livro' | 'espelho' | 'buzios';
export interface Arte { id: ArteId; nome: string; oQue: string; /** O que se escreve, nas artes que só se registram. */ visto?: string; aviso?: string }
/** Textos em rascunho; as fontes estão no levantamento, seção 14. */
export const ARTES: readonly Arte[] = [
  { id: 'runas', nome: 'Runas', oQue: 'Letras dos povos germânicos. O uso como oráculo é em boa parte moderno.' },
  { id: 'iching', nome: 'I Ching', oQue: 'O livro chinês das mutações: três moedas, seis vezes, formam um de 64 hexagramas.' },
  { id: 'geomancia', nome: 'Geomancia', oQue: 'Pontos riscados sem contar, na areia ou no papel, formam uma de 16 figuras. Veio do mundo árabe.', aviso: 'Não use para decidir sobre saúde, remédio ou dinheiro.' },
  { id: 'numeros', nome: 'Números', oQue: 'A numerologia soma datas e letras. Aqui, na conta chamada de pitagórica.' },
  { id: 'pendulo', nome: 'Pêndulo', oQue: 'Um peso num fio. A mão se move sem a gente notar: pode ser um jeito de ouvir o que você já sente.', aviso: 'Não use para decidir sobre saúde, remédio ou dinheiro.' },
  { id: 'cartas', nome: 'Baralho comum e Lenormand', oQue: 'Outras cartas, fora do tarô.', visto: 'Que cartas saíram e o que você viu nelas?' },
  { id: 'borra', nome: 'Borra de café ou chá', oQue: 'Desenhos no fundo da xícara.', visto: 'Que desenhos apareceram?' },
  { id: 'mao', nome: 'Leitura das mãos', oQue: 'As linhas e formas da palma.', visto: 'O que chamou sua atenção?' },
  { id: 'livro', nome: 'Abrir um livro', oQue: 'Uma página ao acaso, de um livro que importa para você.', visto: 'Que trecho apareceu?' },
  { id: 'espelho', nome: 'Espelho, água, chama ou cristal', oQue: 'Olhar com calma uma superfície e notar o que vem.', visto: 'O que você viu ou sentiu?', aviso: 'Poucos minutos e luz suave bastam. Se assustar, pare, acenda a luz e olhe ao redor.' },
  { id: 'buzios', nome: 'Búzios', oQue: 'Oráculo das religiões de matriz africana, jogado por sacerdote.', visto: 'O que você ouviu?', aviso: 'O app não joga búzios: aqui você só guarda o que ouviu na consulta.' },
];
export const artePorId = (id: string | null | undefined) => ARTES.find(arte => arte.id === id);

export interface RunaTirada { runa: string; invertida: boolean }
export const RESPOSTAS_DO_PENDULO = [{ id: 'sim', nome: 'Sim' }, { id: 'nao', nome: 'Não' }, { id: 'sem', nome: 'Sem resposta' }] as const;
export type RespostaDoPendulo = typeof RESPOSTAS_DO_PENDULO[number]['id'];
export interface Numeros { caminho?: number; ano?: number; nome?: number }
export interface Consulta {
  id: string; arte: ArteId; /** `YYYY-MM-DD`. */ dia: string; registradaEm: string; pergunta?: string;
  /** Tirada no app; sem ela, a pessoa jogou e anotou. */ noApp?: true;
  runas?: RunaTirada[]; /** Seis, de baixo para cima: 6 e 9 mudam, 7 e 8 não. */ linhas?: number[]; /** Uma figura da geomancia, ou as quatro mães do escudo, em código. */ figuras?: string[]; /** Só o resultado: a data e o nome não ficam. */ numeros?: Numeros;
  resposta?: RespostaDoPendulo; /** O livro ou a superfície. */ onde?: string; visto?: string; anotacao?: string;
}
export type EntradaDeConsulta = Pick<Consulta, 'arte' | 'dia'> & Partial<Omit<Consulta, 'id' | 'arte' | 'dia' | 'registradaEm'>>;
export const LIMITES_DA_CONSULTA = { pergunta: 300, onde: 80, texto: 4000 } as const;

export const POSICOES_DAS_RUNAS: Readonly<Record<1 | 3, readonly string[]>> = { 1: ['Sua runa'], 3: ['Onde você está', 'O que pede atenção', 'Por onde seguir'] };
/** Sem repetir, como quem tira de um saquinho. Invertidas só se a pessoa quiser (Matheus, 24/12/2026: é leitura moderna); as simétricas, nunca. */
export function tirarRunas(quantas: 1 | 3, comInvertidas = false, acaso: Acaso = acasoDoAparelho): RunaTirada[] {
  const saco = [...RUNAS];
  return Array.from({ length: quantas }, () => { const [runa] = saco.splice(inteiroAte(saco.length, acaso), 1); return { runa: runa.id, invertida: comInvertidas && !runa.simetrica && inteiroAte(2, acaso) === 1 }; });
}
/** Três moedas por linha: cara vale 3 e coroa, 2. */
export const jogarMoedas = (acaso: Acaso = acasoDoAparelho): number[] => Array.from({ length: 6 }, () => [0, 0, 0].reduce(soma => soma + 2 + inteiroAte(2, acaso), 0));
export interface LeituraDoIChing { hexagrama: Hexagrama; /** De 1 a 6, de baixo para cima. */ mutaveis: number[]; /** Para onde vai, se alguma linha muda. */ seguinte?: Hexagrama }
export function lerLinhas(linhas: readonly number[]): LeituraDoIChing {
  const mutaveis = linhas.flatMap((valor, i) => valor === 6 || valor === 9 ? [i + 1] : []);
  return { hexagrama: hexagramaDe(linhas.map(valor => valor % 2 === 1)), mutaveis, ...(mutaveis.length ? { seguinte: hexagramaDe(linhas.map(valor => valor === 6 || valor === 7)) } : {}) };
}

/** Soma os algarismos até um só; 11, 22 e 33 ficam, como é costume. */
export function reduzir(valor: number): number {
  let atual = valor;
  while (atual > 9 && ![11, 22, 33].includes(atual)) atual = [...String(atual)].reduce((soma, algarismo) => soma + Number(algarismo), 0);
  return atual;
}
const partes = (data: string) => /^\d{4}-\d{2}-\d{2}$/.test(data) ? data.split('-').map(Number) as [number, number, number] : null;
export const caminhoDeVida = (nascimento: string) => { const p = partes(nascimento); return p ? reduzir(reduzir(p[2]) + reduzir(p[1]) + reduzir(p[0])) : undefined; };
export const anoPessoal = (nascimento: string, ano: number) => { const p = partes(nascimento); return p ? reduzir(reduzir(p[2]) + reduzir(p[1]) + reduzir(ano)) : undefined; };
/** A de 1, B de 2… I de 9, J de 1 outra vez. Acentos não contam. */
export function numeroDoNome(nome: string): number | undefined {
  const letras = nome.normalize('NFD').replace(/[^a-z]/gi, '').toUpperCase();
  return letras ? reduzir([...letras].reduce((soma, letra) => soma + (letra.charCodeAt(0) - 65) % 9 + 1, 0)) : undefined;
}
export const SENTIDO_DO_NUMERO: Readonly<Record<number, string>> = {
  1: 'começo, iniciativa', 2: 'par, escuta', 3: 'expressão, criação', 4: 'base, trabalho', 5: 'mudança, liberdade', 6: 'cuidado, casa', 7: 'estudo, silêncio', 8: 'força, matéria', 9: 'conclusão, partilha',
  11: 'intuição', 22: 'construção grande', 33: 'cuidado de muitos',
};

const DIA = /^\d{4}-\d{2}-\d{2}$/, NUMEROS = Object.keys(SENTIDO_DO_NUMERO).map(Number);
const objeto = (valor: unknown): valor is Record<string, unknown> => !!valor && typeof valor === 'object' && !Array.isArray(valor);
const curto = (valor: unknown, limite: number) => valor === undefined || typeof valor === 'string' && valor.length <= limite;
const runasValidas = (valor: unknown) => Array.isArray(valor) && [1, 3].includes(valor.length) && new Set(valor.map(item => item?.runa)).size === valor.length
  && valor.every(item => objeto(item) && !!runaPorId(String(item.runa)) && typeof item.invertida === 'boolean' && !(item.invertida && runaPorId(String(item.runa))!.simetrica));
const numerosValidos = (valor: unknown) => objeto(valor) && Object.keys(valor).length > 0 && Object.entries(valor).every(([chave, numero]) => ['caminho', 'ano', 'nome'].includes(chave) && NUMEROS.includes(numero as number));

/** O que cada arte precisa para valer. Devolve o que falta, ou nada. */
function falta(entrada: Omit<EntradaDeConsulta, 'arte'> & { arte: unknown }): string {
  const arte = artePorId(String(entrada.arte));
  if (!arte) return 'Escolha uma arte.';
  if (arte.id === 'runas') return runasValidas(entrada.runas) ? '' : 'Escolha uma ou três runas, sem repetir.';
  if (arte.id === 'iching') return Array.isArray(entrada.linhas) && entrada.linhas.length === 6 && entrada.linhas.every(valor => [6, 7, 8, 9].includes(valor)) ? '' : 'Marque as seis linhas.';
  if (arte.id === 'geomancia') return codigosValidos(entrada.figuras) ? '' : 'Risque uma figura, ou as quatro do escudo.';
  if (arte.id === 'numeros') return numerosValidos(entrada.numeros) ? '' : 'Informe a data ou o nome.';
  if (arte.id === 'pendulo') return RESPOSTAS_DO_PENDULO.some(item => item.id === entrada.resposta) ? '' : 'Marque a resposta.';
  return entrada.visto?.trim() ? '' : 'Escreva o que apareceu.';
}

export function montarConsulta(entrada: EntradaDeConsulta, { id, agora, hoje }: { id: string; agora: Date; hoje: string }): Consulta {
  if (!DIA.test(entrada.dia) || entrada.dia > hoje) throw new Error('Escolha um dia até hoje.');
  const erro = falta(entrada);
  if (erro) throw new Error(erro);
  const texto = (valor: string | undefined, limite: number) => valor?.trim().slice(0, limite) || undefined, { arte } = entrada;
  const nova: Consulta = {
    id, arte, dia: entrada.dia, registradaEm: agora.toISOString(), pergunta: arte === 'numeros' ? undefined : texto(entrada.pergunta, LIMITES_DA_CONSULTA.pergunta), noApp: entrada.noApp || undefined,
    runas: arte === 'runas' ? entrada.runas : undefined, linhas: arte === 'iching' ? entrada.linhas : undefined, figuras: arte === 'geomancia' ? entrada.figuras : undefined, numeros: arte === 'numeros' ? entrada.numeros : undefined, resposta: arte === 'pendulo' ? entrada.resposta : undefined,
    onde: arte === 'livro' || arte === 'espelho' ? texto(entrada.onde, LIMITES_DA_CONSULTA.onde) : undefined, visto: artePorId(arte)!.visto ? texto(entrada.visto, LIMITES_DA_CONSULTA.texto) : undefined, anotacao: texto(entrada.anotacao, LIMITES_DA_CONSULTA.texto),
  };
  return Object.fromEntries(Object.entries(nova).filter(([, valor]) => valor !== undefined)) as unknown as Consulta;
}

/** O que veio da conta: só o que é mesmo uma consulta, da mais nova para a mais antiga. O resto não aparece, mas não é apagado. */
export function lerConsultas(bruto: unknown): Consulta[] {
  if (!Array.isArray(bruto)) return [];
  return (bruto.filter(item => objeto(item) && typeof item.id === 'string' && DIA.test(String(item.dia)) && typeof item.registradaEm === 'string' && curto(item.pergunta, LIMITES_DA_CONSULTA.pergunta) && curto(item.onde, LIMITES_DA_CONSULTA.onde)
    && curto(item.visto, LIMITES_DA_CONSULTA.texto) && curto(item.anotacao, LIMITES_DA_CONSULTA.texto) && !falta(item as unknown as EntradaDeConsulta)) as Consulta[])
    .sort((a, b) => b.dia.localeCompare(a.dia) || b.registradaEm.localeCompare(a.registradaEm));
}

/** Uma linha para a lista e para a exportação. */
export function resumoDaConsulta(consulta: Consulta): string {
  if (consulta.runas) return consulta.runas.map(item => `${runaPorId(item.runa)!.nome}${item.invertida ? ' invertida' : ''}`).join(', ');
  if (consulta.linhas) { const { hexagrama, seguinte } = lerLinhas(consulta.linhas); return `${hexagrama.numero}. ${hexagrama.nome}${seguinte ? `, rumo a ${seguinte.numero}. ${seguinte.nome}` : ''}`; }
  if (consulta.figuras) { const { figuras } = consulta, nome = (codigo: string) => figuraPorCodigo(codigo)!.nome; return figuras.length === 1 ? nome(figuras[0]) : `Escudo: ${nome(escudoDe(figuras).juiz)}`; }
  if (consulta.numeros) return ([['caminho', 'Caminho de vida'], ['ano', 'Ano pessoal'], ['nome', 'Nome']] as const).flatMap(([chave, rotulo]) => consulta.numeros![chave] ? [`${rotulo} ${consulta.numeros![chave]}`] : []).join(', ');
  if (consulta.resposta) return RESPOSTAS_DO_PENDULO.find(item => item.id === consulta.resposta)!.nome;
  return consulta.onde ?? consulta.visto ?? '';
}
