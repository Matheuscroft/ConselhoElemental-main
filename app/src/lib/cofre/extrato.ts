/**
 * Extrato em OFX ou CSV, lido no aparelho (ADR-016, fase 2). Nada do arquivo é guardado nem enviado: só vira
 * lançamento o que a pessoa escolher. Números longos (CPF, conta, chave) saem da descrição antes de qualquer coisa. Puro.
 */
import { CHAVE, chaveDe, dataDe, diasEntre, somarDias } from './datas';
import { lerCentavos } from './dinheiro';
import type { ItemDoCofre } from './tipos';

export interface LinhaDoExtrato {
  /** O mesmo arquivo lido de novo dá o mesmo id: não duplica. */
  id: string;
  dia: string;
  /** Com sinal: negativo é saída. */
  valor: number;
  descricao: string;
}
export interface Extrato {
  linhas: LinhaDoExtrato[];
  saldo?: { valor: number; dia: string };
  /** Fatura de cartão: as compras não saem do saldo uma a uma. */
  cartao: boolean;
}

export const LIMITE_DO_ARQUIVO = 2 * 1024 * 1024;

/** Os bancos brasileiros exportam em UTF-8 ou em Windows-1252. */
export function decodificar(bytes: ArrayBuffer): string {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); }
}

export const limparDescricao = (texto: string) => texto
  .replace(/[•*xX]{2,}[\d./•*xX-]*/g, ' ')
  .replace(/\d{2,3}(\.\d{3}){1,2}[-/]\d[\d-]*/g, ' ')
  .replace(/\d[\d./-]{4,}\d/g, ' ')
  .replace(/\s*[-–|]\s*(?=[-–|]|$)/g, ' ')
  .replace(/\s+/g, ' ').trim().slice(0, 80);

function resumo(texto: string): string {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
/** Duas linhas iguais no mesmo arquivo são duas compras: a ordem entra no id. */
function comIds(linhas: (Omit<LinhaDoExtrato, 'id'> & { chave?: string })[]): LinhaDoExtrato[] {
  const vistos = new Map<string, number>();
  return linhas.map(({ chave, ...linha }) => {
    const base = chave || `${linha.dia}|${linha.valor}|${linha.descricao}`, n = (vistos.get(base) ?? 0) + 1;
    vistos.set(base, n);
    return { id: `imp:${linha.dia}:${resumo(`${base}|${n}`)}`, ...linha };
  }).sort((a, b) => a.dia.localeCompare(b.dia));
}

function dataDoTexto(texto: string): string | null {
  const t = texto.trim();
  const br = /^(\d{2})\/(\d{2})\/(\d{4}|\d{2})/.exec(t), iso = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(t);
  const [a, m, d] = br ? [br[3].length === 2 ? `20${br[3]}` : br[3], br[2], br[1]] : iso ? [iso[1], iso[2], iso[3]] : ['', '', ''];
  const chave = `${a}-${m}-${d}`;
  return CHAVE.test(chave) && chaveDe(dataDe(chave)) === chave ? chave : null;
}

function lerOfx(texto: string): Extrato {
  const campo = (bloco: string, nome: string) => new RegExp(`<${nome}>([^<\\r\\n]*)`, 'i').exec(bloco)?.[1].trim() ?? '';
  const numero = (t: string) => { const v = Number(t.replace(',', '.')); return t && Number.isFinite(v) ? Math.round(v * 100) : null; };
  const cartao = /<CCSTMTRS>|<CREDITCARDMSGSRSV1>/i.test(texto);
  const linhas = texto.split(/<STMTTRN>/i).slice(1).flatMap(parte => {
    const bloco = parte.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0];
    const dia = dataDoTexto(campo(bloco, 'DTPOSTED')), valor = numero(campo(bloco, 'TRNAMT'));
    if (!dia || !valor) return [];
    const fitid = campo(bloco, 'FITID');
    return [{ dia, valor, descricao: limparDescricao(campo(bloco, 'MEMO') || campo(bloco, 'NAME')), ...(fitid ? { chave: `${fitid}|${dia}|${valor}` } : {}) }];
  });
  const ledger = /<LEDGERBAL>([\s\S]*?)(<\/LEDGERBAL>|<AVAILBAL>|$)/i.exec(texto)?.[1] ?? '';
  const valor = numero(campo(ledger, 'BALAMT')), dia = dataDoTexto(campo(ledger, 'DTASOF'));
  return { linhas: comIds(linhas), cartao, ...(!cartao && valor !== null && dia ? { saldo: { valor, dia } } : {}) };
}

function celulas(linha: string, separador: string): string[] {
  const saida: string[] = [];
  let atual = '', aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (c === '"') { if (aspas && linha[i + 1] === '"') { atual += '"'; i++; } else aspas = !aspas; }
    else if (c === separador && !aspas) { saida.push(atual); atual = ''; }
    else atual += c;
  }
  saida.push(atual);
  return saida.map(item => item.trim());
}

const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

function lerCsv(texto: string): Extrato {
  const linhas = texto.replace(/^\uFEFF/, '').split(/\r?\n/).filter(linha => linha.trim());
  for (let i = 0; i < Math.min(linhas.length, 15); i++) {
    for (const separador of [';', ',', '\t']) {
      const nomes = celulas(linhas[i], separador).map(semAcento);
      const data = nomes.findIndex(n => /^(data|date)\b/.test(n));
      const valor = nomes.findIndex(n => /^(valor|amount|quantia)\b/.test(n));
      if (data < 0 || valor < 0) continue;
      const textos = nomes.map((n, indice) => /^(descricao|title|historico|lancamento|titulo|memo|estabelecimento)\b/.test(n) && indice !== data ? indice : -1).filter(x => x >= 0);
      const lidas = linhas.slice(i + 1).flatMap(linha => {
        const c = celulas(linha, separador);
        const dia = dataDoTexto(c[data] ?? ''), bruto = (c[valor] ?? '').replace(/^\+/, '');
        const quantia = lerCentavos(bruto);
        if (!dia || !quantia) return [];
        return [{ dia, valor: quantia, descricao: limparDescricao([...new Set(textos.map(x => c[x] ?? ''))].join(' ')) }];
      });
      // Fatura em CSV (como a do Nubank: date,title,amount) lista as compras em positivo.
      const cartao = nomes.includes('title') && nomes.includes('amount') && lidas.filter(l => l.valor > 0).length > lidas.length / 2;
      return { linhas: comIds(cartao ? lidas.map(l => ({ ...l, valor: -l.valor })) : lidas), cartao };
    }
  }
  throw new Error('Não achei as colunas de data e valor neste CSV.');
}

export function lerExtrato(texto: string): Extrato {
  const extrato = /<OFX>|OFXHEADER/i.test(texto) ? lerOfx(texto) : lerCsv(texto);
  if (!extrato.linhas.length) throw new Error('Não achei nenhum lançamento neste arquivo.');
  return extrato;
}

export interface JaNoCofre { kind: 'in' | 'out'; valor: number; dia: string; id: string }
/** A linha já está no Cofre: a mesma importação, ou o mesmo valor no mesmo sentido com até 2 dias de diferença. */
export function repetidas(linhas: readonly LinhaDoExtrato[], movimentos: readonly JaNoCofre[]): Set<string> {
  const livres = new Set(movimentos), saida = new Set<string>();
  const ids = new Set(movimentos.map(m => m.id));
  for (const linha of linhas) {
    if (ids.has(linha.id)) { saida.add(linha.id); continue; }
    const igual = [...livres].find(m => !m.id.startsWith('imp:') && m.kind === (linha.valor > 0 ? 'in' : 'out') && m.valor === Math.abs(linha.valor) && Math.abs(diasEntre(m.dia, linha.dia)) <= 2);
    if (igual) { livres.delete(igual); saida.add(linha.id); }
  }
  return saida;
}

export interface Sugestao { nome: string; valor: number; proxima: string; vezes: number }
const chaveDoNome = (nome: string) => semAcento(nome).replace(/\d+/g, '').replace(/[^a-z]+/g, ' ').trim();

/** Cobranças que se repetem todo mês, com valor parecido, e que ainda não estão cadastradas. */
export function sugerirAssinaturas(linhas: readonly LinhaDoExtrato[], itens: readonly ItemDoCofre[], hoje: string): Sugestao[] {
  const grupos = new Map<string, LinhaDoExtrato[]>();
  for (const linha of linhas) {
    const chave = chaveDoNome(linha.descricao);
    if (linha.valor < 0 && chave.length > 2) grupos.set(chave, [...(grupos.get(chave) ?? []), linha]);
  }
  const cadastrados = itens.filter(item => item.kind !== 'income' && item.kind !== 'goal').map(item => chaveDoNome(item.nome)).filter(Boolean);
  return [...grupos].flatMap(([chave, lista]) => {
    if (lista.length < 2 || cadastrados.some(nome => chave.includes(nome))) return [];
    const ordenadas = [...lista].sort((a, b) => a.dia.localeCompare(b.dia));
    const mensal = ordenadas.every((l, i) => !i || (diasEntre(ordenadas[i - 1].dia, l.dia) >= 24 && diasEntre(ordenadas[i - 1].dia, l.dia) <= 37));
    const ultima = ordenadas.at(-1)!, valor = -ultima.valor;
    if (!mensal || ordenadas.some(l => Math.abs(-l.valor - valor) > valor * 0.15) || diasEntre(ultima.dia, hoje) > 45) return [];
    const [a, m, d] = ultima.dia.split('-').map(Number);
    let proxima = ultima.dia;
    for (let passo = 1; proxima <= ultima.dia || proxima < somarDias(hoje, 0); passo++) {
      const fim = new Date(a, m - 1 + passo + 1, 0, 12);
      proxima = chaveDe(new Date(a, m - 1 + passo, Math.min(d, fim.getDate()), 12));
    }
    return [{ nome: ultima.descricao, valor, proxima, vezes: ordenadas.length }];
  }).sort((a, b) => b.valor - a.valor);
}
