/**
 * Aparelho e planos da boca (ADR-027, fase 2). Puro.
 *
 * O app registra o que a pessoa pretende ou o que o dentista indicou: não indica tratamento, não calcula prazo e não diz quais
 * etapas alguém precisa. Nada aqui paga: quem paga é o "Fui" da ida, e os cuidados de todo dia são ciclos comuns.
 *
 * Cada plano e cada aparelho é um registro próprio (`plano:<id>`, `aparelho:<id>`): um plano pode ser de vários dentes, ou da boca
 * toda, e mexer num deles num aparelho não apaga o que outro aparelho gravou em outro.
 */
import { lerDentes, dentesPorExtenso, depoisDaIda, linhaDoDente, nomeDoDente, type DadosDoDente, type FeitoNaIda, type PontoDoDente } from './dentes';
import { situacaoDe, type EstadoDaEnfermaria } from './regras';
import {
  aparelhosDe, atendimentosDe, dentesDe, planoAberto, planosDe,
  type Aparelho, type ArcadaDoAparelho, type Atendimento, type EtapaDoPlano, type ItemDaEnfermaria, type Plano, type SituacaoDoPlano, type TipoDeAparelho, type TipoDePlano,
} from './tipos';

const MES = /^\d{4}-(0[1-9]|1[0-2])$/, DESDE = /^\d{4}(-(0[1-9]|1[0-2]))?$/, DIA = /^\d{4}-\d{2}-\d{2}$/;
const mesPorExtenso = (valor: string) => valor.split('-').reverse().join('/');

// ---------- Planos ----------

interface PlanoDoCatalogo { id: TipoDePlano; nome: string; explica: string; /** O que muda no dente quando a pessoa confirma que foi feito. */ muda?: FeitoNaIda; pergunta?: string }
export const PLANOS: readonly PlanoDoCatalogo[] = [
  { id: 'implante', nome: 'Implante', explica: 'Um pino no osso, com uma coroa por cima.', muda: 'implante', pergunta: 'agora tem implante' },
  { id: 'coroa', nome: 'Coroa', explica: 'Cobre o dente inteiro.', muda: 'coroa', pergunta: 'agora tem coroa' },
  { id: 'canal', nome: 'Canal', explica: 'Tratamento por dentro da raiz.', muda: 'canal', pergunta: 'já tem o canal feito' },
  { id: 'extracao', nome: 'Extração', explica: 'Tirar o dente, como o siso.', muda: 'extracao', pergunta: 'já foi extraído' },
  { id: 'faceta', nome: 'Faceta', explica: 'Lâmina na frente do dente.', muda: 'faceta', pergunta: 'agora tem faceta' },
  { id: 'clareamento', nome: 'Clareamento', explica: 'Em geral, na boca toda.' },
  { id: 'outro', nome: 'Outro', explica: 'Com o nome que você quiser.' },
];
const doCatalogo = (id: TipoDePlano) => PLANOS.find(p => p.id === id);
export const nomeDoPlano = (plano: Pick<Plano, 'plano' | 'nome'>) => (plano.plano === 'outro' && plano.nome?.trim()) || doCatalogo(plano.plano)?.nome || 'Plano';
/** Clareamento e "outro" podem ser da boca toda; os demais são de um dente. */
export const planoPedeDente = (tipo: TipoDePlano) => Boolean(doCatalogo(tipo)?.muda);

export const SITUACOES_DO_PLANO: ReadonlyArray<{ id: SituacaoDoPlano; nome: string; explica: string }> = [
  { id: 'pensando', nome: 'Pensando', explica: 'Você cogita, sem indicação ainda.' },
  { id: 'indicado', nome: 'Indicado', explica: 'O dentista indicou.' },
  { id: 'andamento', nome: 'Em andamento', explica: 'Já começou.' },
  { id: 'feito', nome: 'Feito', explica: 'Terminou. Fica no histórico.' },
  { id: 'desisti', nome: 'Desisti', explica: 'Saiu do mapa. Fica no histórico.' },
];
export const nomeDaSituacaoDoPlano = (id: SituacaoDoPlano) => SITUACOES_DO_PLANO.find(s => s.id === id)?.nome ?? '';

type EtapaDoRoteiro = Pick<EtapaDoPlano, 'nome' | 'como'>;
/** Só para poupar digitação: a pessoa aceita, tira, muda e soma. */
const ROTEIROS: Partial<Record<TipoDePlano, readonly EtapaDoRoteiro[]>> = {
  implante: [
    { nome: 'Avaliação e tomografia' }, { nome: 'Extração, se houver', como: 'cirurgia' }, { nome: 'Enxerto, se o dentista indicar', como: 'cirurgia' }, { nome: 'Cirurgia do pino', como: 'cirurgia' },
    { nome: 'Espera até a coroa', como: 'espera' }, { nome: 'Moldagem' }, { nome: 'Coroa' },
  ],
  canal: [{ nome: 'Avaliação e radiografia' }, { nome: 'Sessão do canal' }, { nome: 'Restauração ou coroa' }],
  coroa: [{ nome: 'Preparo do dente' }, { nome: 'Moldagem' }, { nome: 'Colocar a coroa' }],
  extracao: [{ nome: 'Avaliação e radiografia' }, { nome: 'Extração', como: 'cirurgia' }, { nome: 'Tirar os pontos' }],
  faceta: [{ nome: 'Avaliação' }, { nome: 'Preparo e moldagem' }, { nome: 'Colocar a faceta' }],
};
export const roteiroDe = (tipo: TipoDePlano): readonly EtapaDoRoteiro[] => ROTEIROS[tipo] ?? [];

export const ETAPAS_MAX = 20;
const COMOS: ReadonlyArray<EtapaDoPlano['como']> = ['cirurgia', 'espera'];

export function conferirPlano(plano: Pick<Plano, 'plano' | 'nome' | 'dentes'>): string | null {
  if (!doCatalogo(plano.plano)) return 'Escolha o que você planeja.';
  if (plano.plano === 'outro' && !plano.nome?.trim()) return 'Dê um nome ao plano.';
  if (planoPedeDente(plano.plano) && !lerDentes(plano.dentes).length) return 'Escolha o dente.';
  return null;
}

/** Confere e limpa. O fechamento leva o dia; reabrir o tira. */
export function prepararPlano(plano: Plano, hoje: string): Plano {
  const etapas = (plano.etapas ?? []).filter(e => e.nome.trim()).slice(0, ETAPAS_MAX).map((e): EtapaDoPlano => ({
    id: e.id, nome: e.nome.trim().slice(0, 80), ...(COMOS.includes(e.como) && e.como ? { como: e.como } : {}), ...(e.feita ? { feita: true } : {}),
    ...(e.previsao && MES.test(e.previsao) ? { previsao: e.previsao } : {}), ...(e.atendimentoId ? { atendimentoId: e.atendimentoId } : {}),
  }));
  const dentes = lerDentes(plano.dentes);
  return {
    id: plano.id, kind: 'parte', parte: 'boca-dentes', plano: plano.plano, nome: plano.plano === 'outro' ? plano.nome?.trim().slice(0, 60) || undefined : undefined,
    dentes: dentes.length ? dentes : undefined, situacao: SITUACOES_DO_PLANO.some(s => s.id === plano.situacao) ? plano.situacao : 'pensando',
    etapas: etapas.length ? etapas : undefined, nota: plano.nota?.trim().slice(0, 1000) || undefined, criadoEm: plano.criadoEm,
    fechadoEm: planoAberto(plano) ? undefined : plano.fechadoEm && DIA.test(plano.fechadoEm) ? plano.fechadoEm : hoje,
  };
}

/** "primeiro molar inferior esquerdo (36)", "dentes 18, 28 e 38" ou "boca toda". */
export function ondeDoPlano(plano: Pick<Plano, 'dentes'>): string {
  const dentes = lerDentes(plano.dentes);
  if (!dentes.length) return 'Boca toda';
  if (dentes.length > 1) return dentesPorExtenso(dentes).replace(/^d/, 'D');
  return `${nomeDoDente(dentes[0])} (${dentes[0]})`;
}

export interface EtapaLida extends EtapaDoPlano { /** Marcada pela pessoa, ou porque a ida ligada a ela aconteceu. */ pronta: boolean; ida?: Atendimento; situacaoDaIda?: Atendimento['situacao'] }
/** As etapas com a ida de cada uma. A ida apagada solta a etapa. */
export function etapasDoPlano(estado: Pick<EstadoDaEnfermaria, 'registros' | 'tasks'>, plano: Pick<Plano, 'etapas'>): EtapaLida[] {
  const idas = atendimentosDe(estado.registros);
  return (plano.etapas ?? []).map(etapa => {
    const ida = etapa.atendimentoId ? idas.find(a => a.id === etapa.atendimentoId) : undefined, situacaoDaIda = ida && situacaoDe(estado, ida);
    return { ...etapa, ida, situacaoDaIda, pronta: Boolean(etapa.feita) || situacaoDaIda === 'aconteceu' };
  });
}

/** Uma linha: "2 de 7 etapas · próxima: Enxerto (previsão 03/2027)". */
export function andamentoDoPlano(etapas: readonly EtapaLida[]): string {
  if (!etapas.length) return '';
  const prontas = etapas.filter(e => e.pronta).length, proxima = etapas.find(e => !e.pronta);
  return [`${prontas} de ${etapas.length} ${etapas.length === 1 ? 'etapa' : 'etapas'}`, proxima && `próxima: ${proxima.nome}${proxima.previsao ? ` (previsão ${mesPorExtenso(proxima.previsao)})` : ''}`].filter(Boolean).join(' · ');
}

const jaTem = (dente: DadosDoDente | undefined, muda: FeitoNaIda, desde: string): boolean =>
  muda === 'implante' ? dente?.noLugar === 'implante' : muda === 'extracao' ? dente?.presenca === 'ausente'
    : Boolean(dente?.feitos?.some(f => f.tipo === muda && f.desde && f.desde >= desde.slice(0, f.desde.length)));

/** Todas as etapas prontas, ou o dente já mostra o resultado: a tela pergunta se terminou. Nunca fecha sozinho. */
export function planoPareceFeito(estado: Pick<EstadoDaEnfermaria, 'itens' | 'registros' | 'tasks'>, plano: Plano): boolean {
  if (!planoAberto(plano)) return false;
  const etapas = etapasDoPlano(estado, plano), muda = doCatalogo(plano.plano)?.muda, dentes = lerDentes(plano.dentes);
  if (etapas.length && etapas.every(e => e.pronta)) return true;
  return Boolean(muda && dentes.length && dentes.every(d => jaTem(dentesDe(estado.itens).find(r => r.dente === d), muda, plano.criadoEm)));
}

/** "O dente 36 agora tem implante?", "Os dentes 18 e 28 já foram extraídos?" ou "O clareamento terminou?". */
export function perguntaDoFim(plano: Plano): string {
  const tipo = doCatalogo(plano.plano), dentes = lerDentes(plano.dentes);
  if (!tipo?.pergunta || !dentes.length) return `${nomeDoPlano(plano)}: terminou?`;
  if (dentes.length === 1) return `O ${dentesPorExtenso(dentes)} ${tipo.pergunta}?`;
  return `Os ${dentesPorExtenso(dentes)} ${tipo.pergunta.replace('tem', 'têm').replace('foi extraído', 'foram extraídos')}?`;
}

/** Como fica cada dente do plano concluído. O que o dente já mostra (anotado depois de uma ida) não se repete. */
export function dentesDepoisDoPlano(itens: readonly ItemDaEnfermaria[], plano: Plano, dia: string): Array<{ numero: number; dados: DadosDoDente }> {
  const muda = doCatalogo(plano.plano)?.muda;
  if (!muda) return [];
  return lerDentes(plano.dentes).flatMap(numero => {
    const atual = dentesDe(itens).find(r => r.dente === numero);
    return jaTem(atual, muda, plano.criadoEm) ? [] : [{ numero, dados: depoisDaIda(atual, [muda], dia, '') }];
  });
}

const PESO: Record<SituacaoDoPlano, number> = { andamento: 0, indicado: 1, pensando: 2, feito: 3, desisti: 3 };
/** Em aberto, do que já começou para o que ainda é ideia. */
export const planosEmAberto = (itens: readonly ItemDaEnfermaria[]) => planosDe(itens).filter(planoAberto)
  .sort((a, b) => PESO[a.situacao] - PESO[b.situacao] || a.criadoEm.localeCompare(b.criadoEm) || a.id.localeCompare(b.id));
/** Do mais novo para o mais antigo. */
export const planosFechados = (itens: readonly ItemDaEnfermaria[]) => planosDe(itens).filter(p => !planoAberto(p))
  .sort((a, b) => (b.fechadoEm ?? '').localeCompare(a.fechadoEm ?? '') || a.id.localeCompare(b.id));
export const planosDoDente = (itens: readonly ItemDaEnfermaria[], numero: number) => planosDe(itens).filter(p => p.dentes?.includes(numero));

/** A história do dente com os planos: quando a pessoa começou a planejar e como terminou. */
export function historiaDoDente(estado: EstadoDaEnfermaria, numero: number): PontoDoDente[] {
  const dosPlanos = planosDoDente(estado.itens, numero).flatMap((p): PontoDoDente[] => {
    const nome = nomeDoPlano(p), abre = { tipo: 'plano', id: p.id } as const;
    return [{ dia: p.criadoEm, texto: `Plano: ${nome.toLowerCase()}`, abre }, ...(p.fechadoEm ? [{ dia: p.fechadoEm, texto: `${p.situacao === 'feito' ? 'Plano concluído' : 'Desisti do plano'}: ${nome.toLowerCase()}`, abre }] : [])];
  });
  return [...dosPlanos.reverse(), ...linhaDoDente(estado, numero)].sort((a, b) => b.dia.localeCompare(a.dia));
}

// ---------- Aparelho ----------

export const APARELHOS: ReadonlyArray<{ id: TipoDeAparelho; nome: string; explica: string }> = [
  { id: 'fixo', nome: 'Fixo', explica: 'Com bráquetes e fio.' }, { id: 'alinhador', nome: 'Alinhador', explica: 'Placas transparentes, trocadas de tempos em tempos.' },
  { id: 'movel', nome: 'Móvel', explica: 'Você tira e põe.' }, { id: 'contencao', nome: 'Contenção', explica: 'Segura os dentes no lugar depois do tratamento.' },
  { id: 'placa', nome: 'Placa noturna', explica: 'Protege os dentes de quem range ou aperta.' },
];
export const ARCADAS_DO_APARELHO: ReadonlyArray<{ id: ArcadaDoAparelho; nome: string }> = [{ id: 'ambas', nome: 'As duas' }, { id: 'superior', nome: 'Em cima' }, { id: 'inferior', nome: 'Embaixo' }];
const NOMES: Record<TipoDeAparelho, string> = { fixo: 'Aparelho fixo', alinhador: 'Alinhador', movel: 'Aparelho móvel', contencao: 'Contenção', placa: 'Placa noturna' };
export const nomeDoAparelho = (aparelho: Pick<Aparelho, 'aparelho'>) => NOMES[aparelho.aparelho] ?? 'Aparelho';

export type FaseDoAparelho = 'planejado' | 'em_uso' | 'terminou';
export const faseDoAparelho = (aparelho: Pick<Aparelho, 'pretende' | 'ate'>): FaseDoAparelho => aparelho.pretende ? 'planejado' : aparelho.ate ? 'terminou' : 'em_uso';

export function conferirAparelho(aparelho: Pick<Aparelho, 'aparelho' | 'desde' | 'ate' | 'previsao'>, hoje: string): string | null {
  if (!NOMES[aparelho.aparelho]) return 'Escolha o tipo.';
  const { desde, ate, previsao } = aparelho, mes = hoje.slice(0, 7);
  if (desde && desde.slice(0, 7) > mes) return 'O começo não pode ser no futuro. Se ainda não pôs, escolha “Pretendo pôr”.';
  if (ate && ate.slice(0, 7) > mes) return 'O fim não pode ser no futuro. Use a previsão.';
  if (desde && ate && ate < desde.slice(0, ate.length)) return 'O fim vem depois do começo.';
  if (desde && previsao && previsao < desde.slice(0, previsao.length)) return 'A previsão vem depois do começo.';
  return null;
}
export function prepararAparelho(aparelho: Aparelho): Aparelho {
  const fase = faseDoAparelho(aparelho), datado = (valor?: string) => valor && DESDE.test(valor) ? valor : undefined;
  return {
    id: aparelho.id, kind: 'parte', parte: 'boca-dentes', aparelho: aparelho.aparelho, arcada: ARCADAS_DO_APARELHO.some(a => a.id === aparelho.arcada) ? aparelho.arcada : 'ambas',
    pretende: fase === 'planejado' ? aparelho.pretende : undefined, desde: fase === 'planejado' ? undefined : datado(aparelho.desde),
    previsao: fase === 'em_uso' ? datado(aparelho.previsao) : undefined, ate: fase === 'terminou' ? datado(aparelho.ate) : undefined, nota: aparelho.nota?.trim().slice(0, 1000) || undefined,
  };
}

/** "Em cima e embaixo · desde 03/2025 · previsão 12/2027". */
export function detalheDoAparelho(aparelho: Aparelho): string {
  const fase = faseDoAparelho(aparelho), { desde, previsao, ate } = aparelho;
  return [
    aparelho.arcada === 'ambas' ? 'Em cima e embaixo' : aparelho.arcada === 'superior' ? 'Em cima' : 'Embaixo',
    fase === 'planejado' ? aparelho.pretende === 'indicado' ? 'o dentista indicou' : 'pensando em pôr'
      : fase === 'terminou' ? desde ? `de ${mesPorExtenso(desde)} a ${mesPorExtenso(ate!)}` : `até ${mesPorExtenso(ate!)}` : desde && `desde ${mesPorExtenso(desde)}`,
    previsao && `previsão ${mesPorExtenso(previsao)}`,
  ].filter(Boolean).join(' · ');
}

const ORDEM_DA_FASE: Record<FaseDoAparelho, number> = { em_uso: 0, planejado: 1, terminou: 2 };
/** Em uso, os que a pessoa pretende e, por último, os que terminaram (do mais novo para o mais antigo). */
export const aparelhosEmOrdem = (itens: readonly ItemDaEnfermaria[]) => aparelhosDe(itens).sort((a, b) =>
  ORDEM_DA_FASE[faseDoAparelho(a)] - ORDEM_DA_FASE[faseDoAparelho(b)] || (b.ate ?? b.desde ?? '').localeCompare(a.ate ?? a.desde ?? '') || a.id.localeCompare(b.id));
export const aparelhosEmUso = (itens: readonly ItemDaEnfermaria[]) => aparelhosDe(itens).filter(a => faseDoAparelho(a) === 'em_uso');

/** As linhas do aparelho e dos planos em andamento no resumo para o dentista. */
export function resumoDosPlanos(estado: Pick<EstadoDaEnfermaria, 'itens' | 'registros' | 'tasks'>): string[] {
  const minuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1);
  return [
    ...aparelhosEmUso(estado.itens).map(a => `- ${nomeDoAparelho(a)}: ${minuscula(detalheDoAparelho(a))}`),
    ...planosEmAberto(estado.itens).filter(p => p.situacao === 'andamento').map(p => {
      const andamento = andamentoDoPlano(etapasDoPlano(estado, p));
      return `- Em andamento: ${minuscula(nomeDoPlano(p))}, ${minuscula(ondeDoPlano(p))}${andamento ? ` · ${andamento}` : ''}`;
    }),
  ];
}

const mesesEntre = (de: string, ate: string) => (Number(ate.slice(0, 4)) - Number(de.slice(0, 4))) * 12 + Number(ate.slice(5, 7)) - Number(de.slice(5, 7));
/** Quanto do tempo previsto já passou, só com o começo e a previsão que a pessoa anotou. Nulo quando falta um dos dois, ou só há o ano. */
export function tempoDoAparelho(aparelho: Pick<Aparelho, 'pretende' | 'ate' | 'desde' | 'previsao'>, hoje: string): { meses: number; total: number } | null {
  const { desde, previsao } = aparelho;
  if (faseDoAparelho(aparelho) !== 'em_uso' || !desde || !previsao || desde.length < 7 || previsao.length < 7) return null;
  const total = mesesEntre(desde, previsao);
  return total > 0 ? { meses: Math.min(total, Math.max(0, mesesEntre(desde, hoje))), total } : null;
}
