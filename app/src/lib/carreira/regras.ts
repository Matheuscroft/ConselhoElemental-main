/**
 * Carreira, fase 1 (ADR-034): trajetória, metas, vagas e contatos. Cada coisa é um item de `listasItens` sob `ID_DA_CARREIRA`. O
 * trabalho de hoje mora no Ofício e é só lido daqui. Nada paga ponto novo: o passo e a entrevista que viram encargo pagam como
 * qualquer encargo. Puro.
 */
import { pessoasDe, type ItemDoLacos } from '@/lib/lacos/tipos';
import {
  ID_DA_CARREIRA, LIMITES, itensDaLista,
  type CargoPassado, type ContatoDeTrabalho, type EncontroDaVaga, type EtapaDaVaga, type FeitoNoTrabalho, type ItemDeLista, type MetaDeCarreira, type RegistroDasListas, type Vaga,
} from '@/lib/listas/tipos';
import type { Oficio } from '@/lib/oficio/jornada';
import type { Task } from '@/types';

export const ROTA_DA_CARREIRA = '/carreira';
export const MODULO_DA_CARREIRA = 'modulo_carreira';
export const AREA_DA_CARREIRA = 'area-carreira';
export const SUBAREA_DAS_METAS = 'sub-carreira-desenvolvimento', SUBAREA_DAS_VAGAS = 'sub-carreira-promocao';
export const ABAS_DA_CARREIRA = [{ id: 'trajetoria', rotulo: 'Trajetória' }, { id: 'metas', rotulo: 'Metas' }, { id: 'vagas', rotulo: 'Vagas' }, { id: 'contatos', rotulo: 'Contatos' }] as const;
export type AbaDaCarreira = typeof ABAS_DA_CARREIRA[number]['id'];
export const rotaDaAba = (aba: AbaDaCarreira) => aba === 'trajetoria' ? ROTA_DA_CARREIRA : `${ROTA_DA_CARREIRA}?aba=${aba}`;
export const rotaDaVaga = (id: string) => `${ROTA_DA_CARREIRA}?aba=vagas&vaga=${encodeURIComponent(id)}`;

export const TEXTO_MAX = 500, PASSOS_POR_META = 30, ENCONTROS_POR_VAGA = 30;

export type Item<T> = ItemDeLista & { carreira: T };
export type Cargo = Item<CargoPassado>;
export type Feito = Item<FeitoNoTrabalho>;
export type Meta = Item<MetaDeCarreira>;
export type VagaGuardada = Item<Vaga>;
export type Contato = Item<ContatoDeTrabalho>;

export const doTipo = <T extends { tipo: string }>(tipo: T['tipo']) => (registros: readonly RegistroDasListas[]) =>
  itensDaLista(registros, ID_DA_CARREIRA).filter((item): item is Item<T & NonNullable<ItemDeLista['carreira']>> => item.carreira?.tipo === tipo);
export const cargosDe = doTipo<CargoPassado>('cargo');
export const feitosDe = doTipo<FeitoNoTrabalho>('feito');
export const metasDe = doTipo<MetaDeCarreira>('meta');
export const vagasDe = doTipo<Vaga>('vaga');
export const contatosDe = doTipo<ContatoDeTrabalho>('contato');

/** Tira o que ficou vazio, para o registro guardar só o que existe. */
export const semVazios = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '' && !(Array.isArray(valor) && !valor.length))) as T;
export const linha = (valor: string | undefined, limite: number = LIMITES.nome) => valor?.replace(/\s+/g, ' ').trim().slice(0, limite) || undefined;
export const paragrafo = (valor: string | undefined) => valor?.trim().slice(0, TEXTO_MAX) || undefined;
const diaExiste = (dia: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false;
  const data = new Date(`${dia}T12:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === dia;
};
export const pedirNome = (valor: string, falta: string) => { const nome = linha(valor); if (!nome) throw new Error(falta); return nome; };
const pedirDia = (dia: string | undefined, falta: string) => { if (dia && !diaExiste(dia)) throw new Error(falta); return dia || undefined; };

// ── quando: "2019" ou "2019-03" ─────────────────────────────────────────────────────────────────────────────────────────────────
/** Emprego antigo quase nunca tem dia certo: o ano basta, o mês é opcional. */
const QUANDO = /^(19[3-9]\d|20\d{2})(-(0[1-9]|1[0-2]))?$/;
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const quandoFalado = (quando: string) => { const [ano, mes] = quando.split('-'); return mes ? `${MESES[Number(mes) - 1]} ${ano}` : ano; };
/** Compara na precisão que os dois têm: "2020" e "2020-05" empatam. */
const antes = (a: string, b: string) => { const parte = Math.min(a.length, b.length); return a.slice(0, parte) < b.slice(0, parte); };
export function conferirPeriodo(de: string | undefined, ate: string | undefined, hoje: string): { de?: string; ate?: string } {
  for (const quando of [de, ate]) {
    if (quando && !QUANDO.test(quando)) throw new Error('Escreva o ano com quatro números.');
    if (quando && antes(hoje, quando)) throw new Error('Essa data ainda não chegou.');
  }
  if (de && ate && antes(ate, de)) throw new Error('A saída está antes da entrada.');
  return semVazios({ de: de || undefined, ate: ate || undefined });
}
/** "3 anos e 2 meses". Sem o mês dos dois lados, conta só os anos, com "cerca de". */
export function duracao(de: string | undefined, ate: string): string {
  if (!de) return '';
  const exato = de.length > 4 && ate.length > 4, anoDe = Number(de.slice(0, 4)), anoAte = Number(ate.slice(0, 4));
  const falar = (anos: number, meses: number) => [anos ? `${anos} ${anos === 1 ? 'ano' : 'anos'}` : '', meses ? `${meses} ${meses === 1 ? 'mês' : 'meses'}` : ''].filter(Boolean).join(' e ');
  if (!exato) return anoAte > anoDe ? `cerca de ${falar(anoAte - anoDe, 0)}` : '';
  const total = (anoAte - anoDe) * 12 + Number(ate.slice(5, 7)) - Number(de.slice(5, 7));
  return total > 0 ? falar(Math.floor(total / 12), total % 12) : 'menos de 1 mês';
}

// ── trajetória ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export interface Etapa {
  /** O registro da Carreira ou `oficio:<id>`: é onde os feitos se prendem. */ id: string;
  cargo: string; empresa?: string; de?: string; ate?: string; atual: boolean;
  /** Veio do Ofício e se ajusta lá. */ oficioId?: string; /** O registro daqui, quando é um. */ registro?: Cargo;
}
export const etapaDoOficio = (oficioId: string) => `oficio:${oficioId}`;
/** Desde quando está no cargo de agora: a última mudança ou, sem nenhuma, a entrada na empresa. */
export function inicioDoCargoAtual(registros: readonly RegistroDasListas[], oficio: Pick<Oficio, 'id' | 'entrada'>): string | undefined {
  const mudancas = cargosDe(registros).filter(item => item.carreira.oficioId === oficio.id).flatMap(item => item.carreira.ate ?? []).sort();
  return mudancas.at(-1) ?? oficio.entrada?.slice(0, 7);
}
/** Do mais novo ao mais antigo; os de agora primeiro, e os sem data nenhuma por último. */
export function trajetoriaDe(registros: readonly RegistroDasListas[], oficios: readonly Oficio[], hoje: string): Etapa[] {
  const doOficio = oficios.map((oficio): Etapa => {
    const atual = !oficio.encerramento || oficio.encerramento >= hoje;
    return semVazios({ id: etapaDoOficio(oficio.id), cargo: oficio.cargo || oficio.profissao.texto, empresa: oficio.empresa, de: inicioDoCargoAtual(registros, oficio), ate: atual ? undefined : oficio.encerramento!.slice(0, 7), atual, oficioId: oficio.id });
  });
  const daqui = cargosDe(registros).map((item): Etapa => semVazios({ id: item.id, cargo: item.nome, empresa: item.carreira.empresa, de: item.carreira.de, ate: item.carreira.ate, atual: false, registro: item }));
  const ordem = (etapa: Etapa) => etapa.atual ? '9999' : etapa.ate ?? etapa.de ?? '';
  return [...doOficio, ...daqui].sort((a, b) => ordem(b).localeCompare(ordem(a)) || (b.de ?? '').localeCompare(a.de ?? ''));
}
export function periodoFalado(etapa: Pick<Etapa, 'de' | 'ate' | 'atual'>, hoje: string): string {
  const { de, ate, atual } = etapa, quanto = atual || ate ? duracao(de, atual ? hoje.slice(0, 7) : ate!) : '';
  const datas = atual ? de ? `Desde ${quandoFalado(de)}` : 'Agora' : de && ate ? de === ate ? quandoFalado(de) : `${quandoFalado(de)} a ${quandoFalado(ate)}` : ate ? `Até ${quandoFalado(ate)}` : de ? `Desde ${quandoFalado(de)}` : 'Sem data';
  return [datas, quanto].filter(Boolean).join(' · ');
}
export const feitosDa = (registros: readonly RegistroDasListas[], etapaId: string) => feitosDe(registros).filter(item => item.carreira.em === etapaId).sort((a, b) => (b.carreira.quando ?? '').localeCompare(a.carreira.quando ?? ''));

export interface EntradaDeCargo { cargo: string; empresa?: string; de?: string; ate?: string; nota?: string }
export function conferirCargo(entrada: EntradaDeCargo, hoje: string, oficioId?: string) {
  const nome = pedirNome(entrada.cargo, 'Diga qual era o cargo.'), nota = linha(entrada.nota, LIMITES.nota);
  return { nome, ...(nota ? { nota } : {}), carreira: semVazios<CargoPassado>({ tipo: 'cargo', empresa: linha(entrada.empresa), ...conferirPeriodo(entrada.de, entrada.ate, hoje), oficioId }) };
}
export interface EntradaDeFeito { texto: string; quando?: string }
export function conferirFeito(entrada: EntradaDeFeito, em: string, hoje: string) {
  const texto = paragrafo(entrada.texto);
  if (!texto) throw new Error('Escreva o que você fez.');
  if (!em) throw new Error('Diga em qual trabalho foi.');
  return { nome: linha(texto)!, carreira: semVazios<FeitoNoTrabalho>({ tipo: 'feito', em, texto, quando: conferirPeriodo(entrada.quando, undefined, hoje).de }) };
}

// ── metas ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export interface EntradaDeMeta { nome: string; porque?: string; ate?: string; /** Só ao criar: é uma meta do Negócio próprio. */ negocio?: boolean }
export function conferirMeta(entrada: EntradaDeMeta) {
  return { nome: pedirNome(entrada.nome, 'Diga aonde quer chegar.'), porque: paragrafo(entrada.porque), ate: pedirDia(entrada.ate, 'Escolha o prazo de novo.') };
}
type TarefaLida = Pick<Task, 'id' | 'isCompleted'>;
/** Com encargo, quem diz se foi feito é o encargo. Se ele foi apagado, vale o que estava marcado aqui. */
export const passoFeito = (passo: { feito?: string; tarefaId?: string }, tarefas: readonly TarefaLida[]) => tarefas.find(tarefa => tarefa.id === passo.tarefaId)?.isCompleted ?? !!passo.feito;
export const metasAbertas = (registros: readonly RegistroDasListas[], negocio = false) => metasDe(registros).filter(meta => !meta.carreira.fim && !!meta.carreira.negocio === negocio).sort((a, b) => (a.carreira.ate ?? '9999').localeCompare(b.carreira.ate ?? '9999'));
export const metasFechadas = (registros: readonly RegistroDasListas[], negocio = false) => metasDe(registros).filter(meta => meta.carreira.fim && !!meta.carreira.negocio === negocio).sort((a, b) => b.carreira.fim!.dia.localeCompare(a.carreira.fim!.dia));

// ── vagas ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export const ETAPAS: ReadonlyArray<{ id: EtapaDaVaga; nome: string; fim?: true }> = [
  { id: 'quero', nome: 'Quero me candidatar' }, { id: 'enviada', nome: 'Enviada' }, { id: 'conversa', nome: 'Em entrevistas' }, { id: 'proposta', nome: 'Com proposta' },
  { id: 'aceita', nome: 'Aceitei', fim: true }, { id: 'nao', nome: 'Não deu desta vez', fim: true }, { id: 'desisti', nome: 'Desisti', fim: true },
];
export const etapaPorId = (id: EtapaDaVaga) => ETAPAS.find(etapa => etapa.id === id) ?? ETAPAS[0];
/** Só http e https, com o endereço completo. */
export function conferirLink(valor: string | undefined): string | undefined {
  const escrito = valor?.trim();
  if (!escrito) return undefined;
  let link: string;
  try { const url = new URL(/^[a-z]+:/i.test(escrito) ? escrito : `https://${escrito}`); if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) throw new Error(); link = url.href; } catch { throw new Error('Confira o link.'); }
  if (link.length > 600) throw new Error('Esse link é grande demais.');
  return link;
}
export interface EntradaDeVaga { cargo: string; empresa?: string; link?: string; salario?: string; contatoId?: string; nota?: string }
export function conferirVaga(entrada: EntradaDeVaga) {
  const nome = pedirNome(entrada.cargo, 'Diga qual é a vaga.'), link = conferirLink(entrada.link);
  return { nome, empresa: linha(entrada.empresa), link, salario: linha(entrada.salario, 60), contatoId: entrada.contatoId || undefined, nota: paragrafo(entrada.nota) };
}
export interface EntradaDeEncontro { nome: string; dia: string; hora?: string; nota?: string }
export function conferirEncontro(entrada: EntradaDeEncontro): Omit<EncontroDaVaga, 'id'> {
  const nome = pedirNome(entrada.nome, 'Diga que conversa é.');
  if (!entrada.dia || !diaExiste(entrada.dia)) throw new Error('Escolha o dia.');
  if (entrada.hora && !/^([01]\d|2[0-3]):[0-5]\d$/.test(entrada.hora)) throw new Error('Escolha a hora de novo.');
  return semVazios({ nome, dia: entrada.dia, hora: entrada.hora || undefined, nota: paragrafo(entrada.nota) });
}
const momento = (encontro: EncontroDaVaga) => `${encontro.dia} ${encontro.hora ?? '99'}`;
export const encontrosDa = (vaga: VagaGuardada) => [...(vaga.carreira.encontros ?? [])].sort((a, b) => momento(a).localeCompare(momento(b)));
export const proximoEncontro = (vaga: VagaGuardada, hoje: string) => encontrosDa(vaga).find(encontro => encontro.dia >= hoje);
/** Quem tem conversa marcada vem antes, na ordem do dia; depois, a etapa mais adiantada. */
export function vagasAbertas(registros: readonly RegistroDasListas[], hoje: string): VagaGuardada[] {
  const ordem = (vaga: VagaGuardada) => { const proximo = proximoEncontro(vaga, hoje); return proximo ? momento(proximo) : `9999-${9 - ETAPAS.findIndex(etapa => etapa.id === vaga.carreira.etapa)}`; };
  return vagasDe(registros).filter(vaga => !etapaPorId(vaga.carreira.etapa).fim).sort((a, b) => ordem(a).localeCompare(ordem(b)) || b.carreira.mudou.localeCompare(a.carreira.mudou));
}
export const vagasEncerradas = (registros: readonly RegistroDasListas[]) => vagasDe(registros).filter(vaga => etapaPorId(vaga.carreira.etapa).fim).sort((a, b) => b.carreira.mudou.localeCompare(a.carreira.mudou));

// ── contatos ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export interface EntradaDeContato { nome: string; pessoaId?: string; empresa?: string; papel?: string; falar?: string; nota?: string }
export function conferirContato(entrada: EntradaDeContato, ultima?: string) {
  const nota = linha(entrada.nota, LIMITES.nota);
  return {
    nome: pedirNome(entrada.nome, 'Diga o nome.'), ...(nota ? { nota } : {}),
    carreira: semVazios<ContatoDeTrabalho>({ tipo: 'contato', pessoaId: entrada.pessoaId || undefined, empresa: linha(entrada.empresa), papel: linha(entrada.papel), falar: linha(entrada.falar, 120), ultima }),
  };
}
/** O nome é o do Laços enquanto a pessoa existir lá. */
export const nomeDoContato = (contato: Contato, lacos: readonly ItemDoLacos[]) => pessoasDe(lacos).find(pessoa => pessoa.id === contato.carreira.pessoaId)?.apelido ?? contato.nome;
