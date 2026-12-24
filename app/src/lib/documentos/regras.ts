/**
 * Documentos (ADR-033, fase 1): tipo, número, validade, arquivos e de quem é. Cada documento é um item de `listasItens` sob
 * `ID_DOS_DOCUMENTOS`: os que nasceram em "Para vencer" (nome e validade) já são documentos daqui, sem mudar nada neles. O número
 * nunca sai desta tela: nem recado, nem busca geral, nem a cópia baixada. Nada paga. Puro.
 */
import { pessoasDe, type ItemDoLacos } from '@/lib/lacos/tipos';
import { ID_DOS_DOCUMENTOS, LIMITES, itensDaLista, type FichaDoDocumento, type ItemDeLista, type RegistroDasListas, type TipoDeDocumento, type ValidadeDoDocumento } from '@/lib/listas/tipos';
import { diasEntre, somarDias } from '@/lib/temporal/ultima-vez';

export const ROTA_DOS_DOCUMENTOS = '/documentos';
export const rotaDoDocumento = (id: string) => `${ROTA_DOS_DOCUMENTOS}?ficha=${encodeURIComponent(id)}`;

export type GrupoDeDocumento = 'identidade' | 'viagem' | 'estudo' | 'contratos' | 'outros';
export const GRUPOS: ReadonlyArray<{ id: GrupoDeDocumento; nome: string }> = [
  { id: 'identidade', nome: 'Identidade' }, { id: 'viagem', nome: 'Viagem' }, { id: 'estudo', nome: 'Estudo e trabalho' }, { id: 'contratos', nome: 'Contratos e seguros' }, { id: 'outros', nome: 'Outros' },
];
/** `avisar`: uma antecedência que dá tempo de renovar. A pessoa muda. `pistas` reconhece o tipo pelo nome de quem foi guardado antes do módulo. */
export const TIPOS_DE_DOCUMENTO: ReadonlyArray<{ id: TipoDeDocumento; curto: string; nome: string; grupo: GrupoDeDocumento; avisar: number; pistas: RegExp }> = [
  { id: 'rg', curto: 'RG', nome: 'Identidade', grupo: 'identidade', avisar: 60, pistas: /\brg\b|identidade/ },
  { id: 'cpf', curto: 'CPF', nome: 'CPF', grupo: 'identidade', avisar: 30, pistas: /\bcpf\b/ },
  { id: 'cnh', curto: 'CNH', nome: 'Carteira de motorista', grupo: 'identidade', avisar: 30, pistas: /\bcnh\b|motorista|habilitacao/ },
  { id: 'eleitor', curto: 'Título de eleitor', nome: 'Título de eleitor', grupo: 'identidade', avisar: 30, pistas: /eleitor/ },
  { id: 'certidao', curto: 'Certidão', nome: 'Certidão', grupo: 'identidade', avisar: 30, pistas: /certidao/ },
  { id: 'passaporte', curto: 'Passaporte', nome: 'Passaporte', grupo: 'viagem', avisar: 180, pistas: /passaporte/ },
  { id: 'visto', curto: 'Visto', nome: 'Visto', grupo: 'viagem', avisar: 90, pistas: /\bvisto\b/ },
  { id: 'trabalho', curto: 'Carteira de trabalho', nome: 'Carteira de trabalho', grupo: 'estudo', avisar: 30, pistas: /carteira de trabalho|\bctps\b/ },
  { id: 'diploma', curto: 'Diploma', nome: 'Diploma', grupo: 'estudo', avisar: 30, pistas: /diploma/ },
  { id: 'contrato', curto: 'Contrato', nome: 'Contrato', grupo: 'contratos', avisar: 60, pistas: /contrato/ },
  { id: 'seguro', curto: 'Seguro', nome: 'Seguro', grupo: 'contratos', avisar: 30, pistas: /\bseguro\b|apolice/ },
  { id: 'outro', curto: 'Outro', nome: '', grupo: 'outros', avisar: 30, pistas: /^$/ },
];
export const tipoPorId = (id: TipoDeDocumento) => TIPOS_DE_DOCUMENTO.find(tipo => tipo.id === id)!;
export const ANTECEDENCIAS: ReadonlyArray<{ dias: number; nome: string }> = [{ dias: 7, nome: '1 semana' }, { dias: 30, nome: '1 mês' }, { dias: 60, nome: '2 meses' }, { dias: 90, nome: '3 meses' }, { dias: 180, nome: '6 meses' }];
export const NUMERO_MAX = 60, ORGAO_MAX = 60, ARQUIVOS_POR_DOCUMENTO = 6;

export type Documento = ItemDeLista;
export interface EntradaDeDocumento {
  nome: string; tipo?: TipoDeDocumento; numero?: string; orgao?: string; emissao?: string; vence?: string; avisar?: number; nota?: string;
  /** De outra pessoa: alguém do Laços ou só um nome. Sem nenhum dos dois, é da própria pessoa. */ pessoaId?: string; dono?: string;
}
export interface EntradaDeRenovacao { /** Vazio: o número continua o mesmo. */ numero?: string; emissao?: string; vence?: string }

const semAcento = (valor: string) => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const texto = (valor: string | undefined, limite: number) => valor?.replace(/\s+/g, ' ').trim().slice(0, limite) || undefined;
/** Tira do objeto o que ficou vazio, para o registro guardar só o que existe. */
export const semVazios = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '' && !(Array.isArray(valor) && !valor.length))) as T;
const diaExiste = (dia: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false;
  const data = new Date(`${dia}T12:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === dia;
};

export const documentosDe = (registros: readonly RegistroDasListas[]): Documento[] => itensDaLista(registros, ID_DOS_DOCUMENTOS);
export const tipoDoDocumento = ({ nome, ficha }: Pick<Documento, 'nome' | 'ficha'>): TipoDeDocumento => {
  const simples = semAcento(nome);
  return ficha?.tipo ?? TIPOS_DE_DOCUMENTO.find(tipo => tipo.pistas.test(simples))?.id ?? 'outro';
};

function conferirDatas(emissao: string | undefined, vence: string | undefined, hoje: string) {
  if (emissao && !diaExiste(emissao)) throw new Error('Escolha o dia da emissão de novo.');
  if (emissao && emissao > hoje) throw new Error('A emissão não pode ser no futuro.');
  if (vence && !diaExiste(vence)) throw new Error('Escolha a validade de novo.');
  if (vence && emissao && vence < emissao) throw new Error('A validade está antes da emissão.');
}
/** Só o nome é obrigatório. Sem validade, o registro não tem `documento` e nunca pede atenção. */
export function conferirDocumento(entrada: EntradaDeDocumento, hoje: string): { nome: string; nota?: string; documento?: ValidadeDoDocumento; ficha: FichaDoDocumento } {
  const nome = texto(entrada.nome, LIMITES.nome), emissao = entrada.emissao || undefined, vence = entrada.vence || undefined, avisar = entrada.avisar ?? 30;
  if (!nome) throw new Error('Diga qual é o documento.');
  if (entrada.tipo && !TIPOS_DE_DOCUMENTO.some(tipo => tipo.id === entrada.tipo)) throw new Error('Escolha o tipo de novo.');
  conferirDatas(emissao, vence, hoje);
  if (vence && !ANTECEDENCIAS.some(item => item.dias === avisar)) throw new Error('Escolha quando avisar.');
  const nota = texto(entrada.nota, LIMITES.nota);
  return {
    nome, ...(nota ? { nota } : {}), ...(vence ? { documento: { vence, avisar } } : {}),
    ficha: semVazios<FichaDoDocumento>({ tipo: entrada.tipo, numero: texto(entrada.numero, NUMERO_MAX), orgao: texto(entrada.orgao, ORGAO_MAX), emissao, pessoaId: entrada.pessoaId || undefined, dono: texto(entrada.dono, LIMITES.nome) }),
  };
}

/** Troca o que mudou e guarda o que valia antes, com os arquivos dele. Os arquivos do novo entram depois, pela ficha. */
export function renovar(antes: Documento, entrada: EntradaDeRenovacao, hoje: string, id: string): Documento {
  const numero = texto(entrada.numero, NUMERO_MAX), emissao = entrada.emissao || undefined, vence = entrada.vence || undefined, ficha = antes.ficha ?? {};
  if (!numero && !vence) throw new Error('Escolha a nova validade ou escreva o novo número.');
  conferirDatas(emissao, vence, hoje);
  if (vence && antes.documento && vence <= antes.documento.vence) throw new Error('A nova validade precisa ser depois da atual.');
  const { documento, ...resto } = antes;
  return {
    ...resto, ...(vence ? { documento: { vence, avisar: documento?.avisar ?? tipoPorId(tipoDoDocumento(antes)).avisar } } : {}),
    ficha: semVazios<FichaDoDocumento>({
      ...ficha, numero: numero ?? ficha.numero, emissao, arquivos: undefined,
      anteriores: [semVazios({ id, trocado: hoje, numero: ficha.numero, emissao: ficha.emissao, vence: documento?.vence, arquivos: ficha.arquivos }), ...ficha.anteriores ?? []],
    }),
  };
}
/** Todos os arquivos do documento, os dos anteriores também: é o que sai do servidor quando ele é apagado. */
export const arquivosDoDocumento = ({ ficha }: Pick<Documento, 'ficha'>): string[] => [...ficha?.arquivos ?? [], ...(ficha?.anteriores ?? []).flatMap(anterior => anterior.arquivos ?? [])];

/** Só o fim do número, e só quando ele é longo o bastante para o fim não entregar o resto. */
export function numeroEscondido(numero: string): string {
  const letras = numero.replace(/[^\p{L}\p{N}]/gu, '');
  return letras.length >= 7 ? `•••• ${letras.slice(-3)}` : '••••';
}
/** De quem é, com o nome de hoje no Laços; se a pessoa saiu de lá, o que foi escrito. Vazio é da própria pessoa. */
export const donoDo = ({ ficha }: Pick<Documento, 'ficha'>, lacos: readonly ItemDoLacos[]): string =>
  (ficha?.pessoaId && pessoasDe(lacos).find(pessoa => pessoa.id === ficha.pessoaId)?.apelido) || ficha?.dono || '';
export const deOutraPessoa = ({ ficha }: Pick<Documento, 'ficha'>) => !!(ficha?.pessoaId || ficha?.dono);
/** Quem aparece no filtro, uma vez cada. Vazio quando todos são da própria pessoa. */
export const donosDos = (documentos: readonly Documento[], lacos: readonly ItemDoLacos[]): string[] =>
  [...new Set(documentos.map(documento => donoDo(documento, lacos)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

/** O que vence primeiro, na frente; o que não vence, por nome, no fim. */
export const porVencimento = <T extends Documento>(documentos: readonly T[]): T[] => [...documentos]
  .sort((a, b) => (a.documento?.vence ?? '9999').localeCompare(b.documento?.vence ?? '9999') || a.nome.localeCompare(b.nome, 'pt-BR') || a.id.localeCompare(b.id));
export type DocumentoComValidade = Documento & { documento: ValidadeDoDocumento };
export const comValidade = (registros: readonly RegistroDasListas[]): DocumentoComValidade[] =>
  porVencimento(documentosDe(registros).filter((item): item is DocumentoComValidade => !!item.documento));
/** Dentro da antecedência escolhida, ou já vencido. */
export const pedeAtencao = (validade: ValidadeDoDocumento | undefined, hoje: string) => !!validade && somarDias(hoje, validade.avisar) >= validade.vence;
export const documentosAAvisar = (registros: readonly RegistroDasListas[], hoje: string) => comValidade(registros).filter(item => pedeAtencao(item.documento, hoje));
export function validadeFalada(validade: Pick<ValidadeDoDocumento, 'vence'> | undefined, hoje: string): string {
  if (!validade) return 'Sem validade';
  const { vence } = validade, dias = diasEntre(hoje, vence), data = `${vence.slice(8)}/${vence.slice(5, 7)}/${vence.slice(0, 4)}`;
  return dias < 0 ? `Venceu em ${data}` : dias === 0 ? 'Vence hoje' : dias === 1 ? 'Vence amanhã' : dias <= 60 ? `Vence em ${dias} dias, ${data}` : `Vale até ${data}`;
}

export interface FiltroDeDocumentos { busca?: string; /** Sem valor: de todos; vazio: da própria pessoa. */ dono?: string }
/** A busca desta tela: nome, tipo, de quem é, quem emitiu e a observação. O número não entra. */
export function filtrar(documentos: readonly Documento[], { busca = '', dono }: FiltroDeDocumentos, lacos: readonly ItemDoLacos[]): Documento[] {
  const palavras = semAcento(busca).split(/\s+/).filter(Boolean);
  return documentos.filter(documento => {
    const deQuem = donoDo(documento, lacos), tipo = tipoPorId(tipoDoDocumento(documento));
    if (dono !== undefined && (dono ? deQuem !== dono : deOutraPessoa(documento))) return false;
    const onde = semAcento([documento.nome, tipo.curto, tipo.nome, deQuem, documento.ficha?.orgao, documento.nota].filter(Boolean).join(' '));
    return palavras.every(palavra => onde.includes(palavra));
  });
}
export const porGrupo = (documentos: readonly Documento[]) => GRUPOS
  .map(grupo => ({ ...grupo, documentos: porVencimento(documentos.filter(documento => tipoPorId(tipoDoDocumento(documento)).grupo === grupo.id)) }))
  .filter(grupo => grupo.documentos.length);

/** Os documentos sem número nenhum, nem o dos anteriores. O resto do estado não muda. */
export function semNumeros<T>(estado: T): T {
  const registros = (estado as { listasItens?: unknown } | null)?.listasItens;
  if (!Array.isArray(registros)) return estado;
  const limpar = <R extends object>(item: R): R => Object.fromEntries(Object.entries(item).filter(([campo]) => campo !== 'numero')) as R;
  return {
    ...estado, listasItens: registros.map((item: ItemDeLista | null) => item?.ficha && typeof item.ficha === 'object'
      ? { ...item, ficha: { ...limpar(item.ficha), ...(Array.isArray(item.ficha.anteriores) ? { anteriores: item.ficha.anteriores.map(limpar) } : {}) } } : item),
  };
}
/** A cópia que a pessoa baixa pode ir parar em qualquer lugar: os números dos documentos não vão nela. */
export const copiaSemNumeros = <T extends { stores: { core: { state: unknown } } }>(copia: T): T =>
  ({ ...copia, stores: { ...copia.stores, core: { ...copia.stores.core, state: semNumeros(copia.stores.core.state) } } });
