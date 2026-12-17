/** Regras do Laços (ADR-019): a última vez, Faz tempo, as datas e o que apagar leva junto. Puro. */
import { diasEntre, duracao, proximaOcorrencia, somarDias } from './datas';
import { gruposDe, ideiasDe, pessoasDe, type DataAnual, type Grupo, type ItemDoLacos, type Momento, type Pessoa, type TipoDeMomento } from './tipos';

export interface Lacos { itens: readonly ItemDoLacos[]; momentos: readonly Momento[] }

const DE_VER: ReadonlySet<TipoDeMomento> = new Set(['role', 'visita', 'festa', 'viagem']);
export const contaComoVer = (tipo: TipoDeMomento) => DE_VER.has(tipo);

const maisRecente = (momentos: readonly Momento[]) =>
  momentos.reduce<string | undefined>((max, m) => (!max || m.dia > max ? m.dia : max), undefined);
const acontecidos = (lacos: Lacos) => lacos.momentos.filter(m => m.situacao === 'aconteceu');

export const ultimaVezViu = (lacos: Lacos, pessoaId: string) =>
  maisRecente(acontecidos(lacos).filter(m => m.pessoas.includes(pessoaId) && contaComoVer(m.tipo)));
/** Ver também conta como falar. */
export const ultimaVezFalou = (lacos: Lacos, pessoaId: string) =>
  maisRecente(acontecidos(lacos).filter(m => m.pessoas.includes(pessoaId)));
/** Só encontro conta como "juntos": ligação e mensagem para o grupo não. */
export const ultimaVezJuntos = (lacos: Lacos, grupoId: string) =>
  maisRecente(acontecidos(lacos).filter(m => m.grupoId === grupoId && contaComoVer(m.tipo)));

/** Quanto recuar do dia da resposta. "Este mês" começa a contar no próprio dia. */
const RECUO = { mes: 0, meses: 90, ano: 366 } as const;
export const dataInformada = (pessoa: Pessoa) => pessoa.ultimaVezInformada && somarDias(pessoa.ultimaVezInformada.em, -RECUO[pessoa.ultimaVezInformada.resposta]);

export type Alvo = { tipo: 'pessoa'; pessoa: Pessoa } | { tipo: 'grupo'; grupo: Grupo };
export interface Saudade { chave: string; alvo: Alvo; dias: number; razao: number; nome: string; /** A conta veio da resposta do cadastro, não de um momento. */ aproximada?: boolean }

const temCombinado = (lacos: Lacos, filtro: (m: Momento) => boolean) => lacos.momentos.some(m => m.situacao === 'combinado' && filtro(m));
const adiado = (ate: string | undefined, hoje: string) => !!ate && hoje < ate;

/** Quem passou do ritmo, por (dias desde a última vez ÷ dias do ritmo); no empate, quem está há mais dias. */
export function fazTempo(lacos: Lacos, hoje: string): Saudade[] {
  const lista: Saudade[] = [];
  const considerar = (chave: string, nome: string, alvo: Alvo, ultima: string | undefined, ritmo: number, aproximada?: boolean) => {
    if (!ultima) return;
    const dias = diasEntre(ultima, hoje);
    if (dias > ritmo) lista.push({ chave, nome, alvo, dias, razao: dias / ritmo, ...(aproximada ? { aproximada } : {}) });
  };
  for (const p of pessoasDe(lacos.itens)) {
    if (p.guardada || !p.ritmo || adiado(p.hojeNaoAte, hoje) || temCombinado(lacos, m => m.pessoas.includes(p.id))) continue;
    const registrada = p.ritmo.tipo === 'ver' ? ultimaVezViu(lacos, p.id) : ultimaVezFalou(lacos, p.id);
    considerar(`pessoa:${p.id}`, p.apelido, { tipo: 'pessoa', pessoa: p }, registrada ?? dataInformada(p), p.ritmo.dias, !registrada);
  }
  for (const g of gruposDe(lacos.itens)) {
    if (g.guardado || !g.ritmo || adiado(g.hojeNaoAte, hoje) || temCombinado(lacos, m => m.grupoId === g.id)) continue;
    considerar(`grupo:${g.id}`, g.nome, { tipo: 'grupo', grupo: g }, ultimaVezJuntos(lacos, g.id), g.ritmo.dias);
  }
  return lista.sort((a, b) => b.razao - a.razao || b.dias - a.dias || a.nome.localeCompare(b.nome, 'pt-BR'));
}

/** Um destaque por dia. Resolvido o de hoje, o próximo só aparece amanhã. */
export function destaqueDoDia(lacos: Lacos, hoje: string, escolhido?: { dia: string; chave: string }) {
  const lista = fazTempo(lacos, hoje);
  const chave = escolhido?.dia === hoje ? escolhido.chave : lista[0]?.chave;
  return { chave, item: lista.find(s => s.chave === chave), outros: lista.filter(s => s.chave !== chave) };
}

/** Um convite, nunca uma cobrança. */
export function convite({ alvo, dias, aproximada }: Saudade): string {
  const tempo = aproximada ? 'um tempo' : duracao(dias);
  if (alvo.tipo === 'grupo') return `Faz ${tempo} que a turma “${alvo.grupo.nome}” não se reúne`;
  return `Faz ${tempo} que você e ${alvo.pessoa.apelido} não se ${alvo.pessoa.ritmo?.tipo === 'falar' ? 'falam' : 'veem'}`;
}

/** Com quem tem ritmo de ver, e com grupo, a mensagem não zera a conta: o convite descansa. */
export const descansaAoFalar = (alvo: Alvo) => alvo.tipo === 'grupo' || alvo.pessoa.ritmo?.tipo === 'ver';
export const adiarPorUmaSemana = (hoje: string) => somarDias(hoje, 7);

export interface DataDoLacos { pessoa: Pessoa; nome: string; data: DataAnual; aniversario: boolean; quando: string; emDias: number; anos?: number; deslocada: boolean }

export function proximasDatas(lacos: Lacos, hoje: string, janela = 30): DataDoLacos[] {
  return pessoasDe(lacos.itens).filter(p => !p.guardada).flatMap(pessoa => [
    ...(pessoa.aniversario ? [{ nome: 'Aniversário', data: pessoa.aniversario, aniversario: true }] : []),
    ...pessoa.datas.map(d => ({ nome: d.nome, data: d as DataAnual, aniversario: false })),
  ].map(d => ({ pessoa, ...d, ...proximaOcorrencia(d.data, hoje) })))
    .filter(d => d.emDias <= janela)
    .sort((a, b) => a.emDias - b.emDias);
}

const porDia = (a: Momento, b: Momento) => a.dia.localeCompare(b.dia) || (a.hora ?? '').localeCompare(b.hora ?? '');
export const proximosRoles = (lacos: Lacos, hoje: string) => lacos.momentos.filter(m => m.situacao === 'combinado' && m.dia >= hoje).sort(porDia);
export const esperandoResposta = (lacos: Lacos, hoje: string) => lacos.momentos.filter(m => m.situacao === 'combinado' && m.dia < hoje).sort(porDia);
export const maisNovosPrimeiro = (momentos: readonly Momento[]) => [...momentos].sort((a, b) => porDia(b, a));

export function comQuem(lacos: Lacos, momento: Momento): string {
  const grupo = gruposDe(lacos.itens).find(g => g.id === momento.grupoId);
  if (grupo) return grupo.nome;
  const pessoas = pessoasDe(lacos.itens);
  return new Intl.ListFormat('pt-BR').format(momento.pessoas.flatMap(id => pessoas.find(p => p.id === id)?.apelido ?? []));
}

/** Os momentos que eram só com essa pessoa: os que saem junto com ela. */
export const momentosSoCom = (momentos: readonly Momento[], pessoaId: string) =>
  momentos.filter(m => m.pessoas.length === 1 && m.pessoas[0] === pessoaId
    // Uma festa com outros convidados ou com lista não era só dessa pessoa.
    && !m.itens?.length && !m.convidados?.some(c => c.pessoaId !== pessoaId));

/** Apagar a pessoa a tira dos grupos e dos momentos com mais gente. */
export function semPessoa(lacos: Lacos, id: string) {
  const apagados = new Set(momentosSoCom(lacos.momentos, id).map(m => m.id));
  return {
    itens: lacos.itens.filter(item => item.id !== id).map(item => item.kind === 'grupo' && item.membros.includes(id) ? { ...item, membros: item.membros.filter(m => m !== id) }
      : item.kind === 'ideia' && item.pessoas.includes(id) ? { ...item, pessoas: item.pessoas.filter(p => p !== id) } : item),
    momentos: lacos.momentos.filter(m => !apagados.has(m.id)).map(m => !m.pessoas.includes(id) && !m.convidados?.some(c => c.pessoaId === id) ? m
      : { ...m, pessoas: m.pessoas.filter(p => p !== id), ...(m.convidados ? { convidados: m.convidados.filter(c => c.pessoaId !== id) } : {}) }),
  };
}

/** Apagar o grupo não apaga pessoas nem momentos: eles só perdem a ligação. */
export const semGrupo = (lacos: Lacos, id: string) => ({
  itens: lacos.itens.filter(item => item.id !== id),
  momentos: lacos.momentos.map(m => {
    if (m.grupoId !== id) return m;
    const solto = { ...m };
    delete solto.grupoId;
    return solto;
  }),
});

/** Ideias ainda não usadas: as ligadas a quem vai primeiro. */
export function ideiasPara(lacos: Lacos, pessoas: readonly string[]) {
  const ligada = (ids: string[]) => ids.some(id => pessoas.includes(id)) ? 0 : 1;
  return ideiasDe(lacos.itens).filter(i => !i.usadaEm).sort((a, b) => ligada(a.pessoas) - ligada(b.pessoas) || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}

/** Segunda a domingo (ADR-009). */
export function semanaDe(dia: string) {
  const [a, m, d] = dia.split('-').map(Number);
  const de = somarDias(dia, -((new Date(Date.UTC(a, m - 1, d)).getUTCDay() + 6) % 7));
  return { de, ate: somarDias(de, 6) };
}
/** Os momentos que aconteceram na semana do dia: o primeiro conclui o ciclo "Cultivar um laço". */
export const aconteceramNaSemana = (momentos: readonly Momento[], dia: string) => {
  const { de, ate } = semanaDe(dia);
  return momentos.filter(m => m.situacao === 'aconteceu' && m.dia >= de && m.dia <= ate).sort(porDia);
};

/** Os anos que têm lembranças, do mais novo ao mais antigo; o de hoje sempre entra. */
export const anosComLembrancas = (momentos: readonly Momento[], hoje: string) =>
  [...new Set([hoje, ...momentos.filter(m => m.situacao === 'aconteceu').map(m => m.dia)].map(dia => dia.slice(0, 4)))].sort().reverse();

/** O que aconteceu num ano, por mês e por dia. Conta momentos, nunca pessoas. */
export function anoEmLembrancas(momentos: readonly Momento[], ano: string) {
  const doAno = momentos.filter(m => m.situacao === 'aconteceu' && m.dia.startsWith(`${ano}-`)).sort(porDia);
  const tipos = new Map<TipoDeMomento, number>();
  const meses: { mes: number; dias: { dia: string; momentos: Momento[] }[] }[] = [];
  for (const m of doAno) {
    tipos.set(m.tipo, (tipos.get(m.tipo) ?? 0) + 1);
    const mes = Number(m.dia.slice(5, 7));
    if (meses.at(-1)?.mes !== mes) meses.push({ mes, dias: [] });
    const dias = meses.at(-1)!.dias;
    if (dias.at(-1)?.dia !== m.dia) dias.push({ dia: m.dia, momentos: [] });
    dias.at(-1)!.momentos.push(m);
  }
  return { total: doAno.length, porTipo: [...tipos], meses };
}

/** Os compromissos anuais "Aniversário: …" que o Temporal já criou, para trazer para o Laços. */
export const aniversariosDoTemporal = <T extends { id: string; title: string; recurrence: string; date: Date | string }>(compromissos: readonly T[]) =>
  compromissos.filter(c => c.recurrence === 'YEARLY' && /^Aniversário: \S/.test(c.title))
    .map(c => { const data = new Date(c.date); return { id: c.id, nome: c.title.slice('Aniversário: '.length).trim(), data: { dia: data.getDate(), mes: data.getMonth() + 1 } }; });
