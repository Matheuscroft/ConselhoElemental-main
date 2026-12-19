/**
 * O corpo de cada um (ADR-020, fase 3): partes ausentes, próteses e órgãos retirados. Puro.
 *
 * Parte ausente é um estado do corpo, e não um problema. Marcar uma parte do membro marca as que vêm depois dela, do
 * mesmo lado. A pessoa escolhe como o boneco aparece: sem a parte ou com prótese. A parte de onde o membro sai (o coto)
 * continua tocável, para registrar coto, prótese ou dor fantasma. Órgão retirado entra na lista da parte e não muda o
 * desenho. Nada disto paga.
 */
import { antesDe, chaveDoLocal, depoisDe, membroDe, nomeDoLocal, orgaoRetirado, orgaosDaParte, type Local, type OrgaoId } from './corpo';
import { partesDoCorpoDe, type ItemDaEnfermaria, type ParteDoCorpo } from './tipos';

export type ComoAparece = 'sem' | 'protese';

/** O id do registro de uma parte: o mesmo em todos os aparelhos. */
export const idDaParteDoCorpo = (local: Local) => `parte:${chaveDoLocal(local)}`;

export const parteDoCorpo = (itens: readonly ItemDaEnfermaria[], local: Local) =>
  partesDoCorpoDe(itens).find(item => item.id === idDaParteDoCorpo(local));

export interface Ausencia { como: ComoAparece; desde?: string; /** A parte em que a falta começa. */ comeca: Local }

/** Cada parte que falta, com o lado: `joelho:esquerdo`, `perna:esquerdo`... Se duas marcas se cruzam, vale a mais perto do tronco. */
export function ausencias(itens: readonly ItemDaEnfermaria[]): Map<string, Ausencia> {
  const mapa = new Map<string, Ausencia>();
  const marcas = partesDoCorpoDe(itens).filter(item => item.ausente && membroDe(item.parte) && item.lado);
  for (const marca of marcas) {
    const membro = membroDe(marca.parte)!;
    const comeca: Local = { parte: marca.parte, lado: marca.lado };
    for (const parte of [marca.parte, ...depoisDe(marca.parte)]) {
      const chave = chaveDoLocal({ parte, lado: marca.lado });
      const atual = mapa.get(chave);
      if (atual && membro.indexOf(atual.comeca.parte) <= membro.indexOf(marca.parte)) continue;
      mapa.set(chave, { como: marca.ausente!, desde: marca.desde, comeca });
    }
  }
  return mapa;
}

export const ausenciaDe = (mapa: ReadonlyMap<string, Ausencia>, local: Local) => mapa.get(chaveDoLocal(local));

/** O coto: a parte logo antes de onde a falta começa. Nela, a folha mostra a falta e deixa editar. */
export function faltaDepoisDe(mapa: ReadonlyMap<string, Ausencia>, local: Local): Ausencia | undefined {
  if (!local.lado) return undefined;
  for (const ausencia of new Set(mapa.values())) {
    if (ausencia.comeca.lado === local.lado && antesDe(ausencia.comeca.parte) === local.parte) return ausencia;
  }
  return undefined;
}

/** "Perna esquerda a partir do joelho", "Braço direito inteiro", "Tornozelo e pé direitos". */
export function nomeDaAusencia(ausencia: Pick<Ausencia, 'comeca'>): string {
  const { parte, lado } = ausencia.comeca;
  const membro = membroDe(parte);
  if (!membro || !lado) return nomeDoLocal(ausencia.comeca);
  const ultimo = membro[membro.length - 1];
  if (parte === ultimo) return nomeDoLocal(ausencia.comeca);
  const nomeDoMembro = membro === membroDe('coxa') ? (lado === 'direito' ? 'Perna direita' : 'Perna esquerda') : (lado === 'direito' ? 'Braço direito' : 'Braço esquerdo');
  if (parte === membro[0]) return `${nomeDoMembro} inteir${nomeDoMembro.startsWith('Perna') ? 'a' : 'o'}`;
  return `${nomeDoMembro} a partir d${parte === 'perna' || parte === 'coxa' ? 'a' : 'o'} ${nomeDoLocal({ parte }).toLowerCase()}`;
}

/** As linhas do "Seu corpo": faltas e órgãos retirados, na ordem do catálogo. */
export function resumoDoCorpo(itens: readonly ItemDaEnfermaria[]): Array<{ id: string; local: Local; texto: string; desde?: string }> {
  const linhas: Array<{ id: string; local: Local; texto: string; desde?: string }> = [];
  for (const item of partesDoCorpoDe(itens)) {
    const local: Local = { parte: item.parte, lado: item.lado };
    if (item.ausente && membroDe(item.parte)) {
      linhas.push({ id: `${item.id}:falta`, local, desde: item.desde, texto: `${nomeDaAusencia({ comeca: local })}: ${item.ausente === 'protese' ? 'com prótese' : 'ausente'}` });
    }
    for (const orgao of item.orgaos ?? []) linhas.push({ id: `${item.id}:${orgao.id}`, local, desde: orgao.desde, texto: orgaoRetirado(orgao.id) });
  }
  return linhas;
}

const DESDE = /^\d{4}(-(0[1-9]|1[0-2]))?$/;

export interface DadosDaParteDoCorpo { ausente?: ComoAparece; desde?: string; orgaos?: Array<{ id: OrgaoId; desde?: string }>; nota?: string }

/** Confere e limpa. Sem falta, órgão nem nota, devolve `null`: o registro sai. */
export function prepararParteDoCorpo(local: Local, dados: DadosDaParteDoCorpo): ParteDoCorpo | null {
  const permitidos = new Set(orgaosDaParte(local.parte).map(item => item.id));
  const ausente = dados.ausente && membroDe(local.parte) && local.lado ? dados.ausente : undefined;
  const vistos = new Set<string>();
  const orgaos = (dados.orgaos ?? []).filter(item => permitidos.has(item.id) && !vistos.has(item.id) && vistos.add(item.id))
    .map(item => item.desde && DESDE.test(item.desde) ? { id: item.id, desde: item.desde } : { id: item.id });
  const nota = dados.nota?.trim().slice(0, 1000) || undefined;
  if (!ausente && !orgaos.length && !nota) return null;
  const registro: ParteDoCorpo = { id: idDaParteDoCorpo(local), kind: 'parte', parte: local.parte };
  if (local.lado && membroDe(local.parte)) registro.lado = local.lado;
  if (ausente) registro.ausente = ausente;
  if (ausente && dados.desde && DESDE.test(dados.desde)) registro.desde = dados.desde;
  if (orgaos.length) registro.orgaos = orgaos;
  if (nota) registro.nota = nota;
  return registro;
}
