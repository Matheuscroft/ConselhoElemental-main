/**
 * Círculos do Altar (ADR-038): rituais em grupo e egrégora. Vivem no servidor, e não no aparelho: não entram na sincronização nem na
 * cópia de segurança. O que o grupo vê é o nome escolhido, os encontros, as presenças e as palavras; diário, notas e pontos, nunca.
 *
 * O que chega veio de outra pessoa: `lerCirculos` só deixa passar o que tem a forma certa.
 */
import { guiaDoPasso } from '@/lib/sopro/ligacoes';
import type { ElementId } from '@/types';
import { LIMITES, TIPOS_DE_PASSO, type Passo, type Ritual } from './tipos';

export interface PessoaDoCirculo { id: string; nome: string; cuida: boolean; eu: boolean }
export interface Presente { pessoa: string; palavra?: string }
export interface Encontro { id: string; ritual: Ritual; /** Instante ISO: cada pessoa vê no próprio fuso. */ quando: string; marcadoPor?: string; presencas: Presente[] }
export interface Circulo { id: string; nome: string; intencao?: string; cuido: boolean; convite?: string; conviteVence?: string; pessoas: PessoaDoCirculo[]; encontros: Encontro[] }
export interface Convite { nome: string; intencao?: string; quemCuida?: string; pessoas: number; jaParticipo: boolean }

export const LIMITES_DO_CIRCULO = { nome: 60, intencao: 200, meuNome: 40, palavra: 140 } as const;

type Solto = Record<string, unknown>;
const objeto = (valor: unknown): Solto => valor && typeof valor === 'object' && !Array.isArray(valor) ? valor as Solto : {};
const lista = (valor: unknown): unknown[] => Array.isArray(valor) ? valor : [];
const texto = (valor: unknown, limite: number) => typeof valor === 'string' ? valor.trim().slice(0, limite) || undefined : undefined;
const inteiro = (valor: unknown, de: number, ate: number) => Number.isInteger(valor) && (valor as number) >= de && (valor as number) <= ate ? valor as number : undefined;
const instante = (valor: unknown) => typeof valor === 'string' && Number.isFinite(Date.parse(valor)) ? valor : undefined;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined)) as T;

function lerPasso(bruto: unknown, ordem: number): Passo[] {
  const passo = objeto(bruto), tipo = TIPOS_DE_PASSO.find(item => item.id === passo.tipo)?.id, frase = texto(passo.texto, LIMITES.texto);
  if (!tipo || !frase) return [];
  const guia = guiaDoPasso({ tipo, guia: texto(passo.guia, 30) })?.id;
  return [limpo<Passo>({ id: `passo-${ordem}`, tipo, texto: frase, elemento: (['agua', 'fogo', 'ar', 'terra'] as const).find(id => id === passo.elemento) as ElementId | undefined, minutos: inteiro(passo.minutos, 1, LIMITES.minutos), vezes: inteiro(passo.vezes, 2, LIMITES.vezes), guia })];
}

function lerEncontro(bruto: unknown): Encontro[] {
  const item = objeto(bruto), id = texto(item.id, 60), quando = instante(item.quando), ritual = objeto(item.ritual), nome = texto(ritual.nome, LIMITES.nome), passos = lista(ritual.passos).slice(0, LIMITES.passos).flatMap(lerPasso);
  if (!id || !quando || !nome || !passos.length) return [];
  return [limpo<Encontro>({
    id, quando, marcadoPor: texto(item.marcadoPor, 60),
    // A identidade do ritual é a mesma para todos: feito sozinho e em grupo no mesmo dia, paga uma vez só.
    ritual: limpo<Ritual>({ id: typeof ritual.id === 'string' && UUID.test(ritual.id) ? ritual.id : id, kind: 'ritual', nome, intencao: texto(ritual.intencao, LIMITES.nome), passos, cadastro: quando.slice(0, 10) }),
    presencas: lista(item.presencas).flatMap(presenca => { const pessoa = texto(objeto(presenca).pessoa, 60); return pessoa ? [limpo<Presente>({ pessoa, palavra: texto(objeto(presenca).palavra, LIMITES_DO_CIRCULO.palavra) })] : []; }),
  })];
}

export const lerCirculos = (bruto: unknown): Circulo[] => lista(bruto).flatMap(valor => {
  const item = objeto(valor), id = texto(item.id, 60), nome = texto(item.nome, LIMITES_DO_CIRCULO.nome);
  if (!id || !nome) return [];
  const pessoas = lista(item.pessoas).flatMap(outra => { const pessoa = objeto(outra), pid = texto(pessoa.id, 60), pnome = texto(pessoa.nome, LIMITES_DO_CIRCULO.meuNome); return pid && pnome ? [{ id: pid, nome: pnome, cuida: pessoa.cuida === true, eu: pessoa.eu === true }] : []; });
  return [limpo<Circulo>({ id, nome, intencao: texto(item.intencao, LIMITES_DO_CIRCULO.intencao), cuido: item.cuido === true, convite: texto(item.convite, 20), conviteVence: instante(item.conviteVence), pessoas, encontros: lista(item.encontros).flatMap(lerEncontro) })];
});

/** O que do ritual vai para o grupo. Ciclo, plantas, caminho, símbolo e associações ficam no aparelho. */
export const ritualParaOGrupo = ({ id, nome, intencao, passos }: Ritual) => limpo({ id, nome, intencao, passos: passos.map(({ tipo, texto: frase, elemento, minutos, vezes, guia }) => limpo({ tipo, texto: frase, elemento, minutos, vezes, guia })) });

const HORA = 3_600_000, DIA = 24 * HORA;
export type EstadoDoEncontro = 'marcado' | 'aberto' | 'passou';
/** Aberto de uma hora antes até sete dias depois, como no servidor. */
export function estadoDoEncontro({ quando }: Pick<Encontro, 'quando'>, agora: number): EstadoDoEncontro {
  const hora = Date.parse(quando);
  return agora < hora - HORA ? 'marcado' : agora <= hora + 7 * DIA ? 'aberto' : 'passou';
}
export const euNo = (circulo: Pick<Circulo, 'pessoas'>) => circulo.pessoas.find(pessoa => pessoa.eu);
export const estive = (circulo: Pick<Circulo, 'pessoas'>, encontro: Encontro) => encontro.presencas.find(presenca => presenca.pessoa === euNo(circulo)?.id);
/** O que espera por mim vem antes, do mais próximo ao mais distante; o resto é história. */
export function encontrosEmOrdem(circulo: Circulo, agora: number): { aVir: Encontro[]; passados: Encontro[] } {
  const aberto = (encontro: Encontro) => { const estado = estadoDoEncontro(encontro, agora); return estado === 'marcado' || (estado === 'aberto' && !estive(circulo, encontro)); };
  return { aVir: circulo.encontros.filter(aberto).sort((a, b) => Date.parse(a.quando) - Date.parse(b.quando)), passados: circulo.encontros.filter(encontro => !aberto(encontro)).sort((a, b) => Date.parse(b.quando) - Date.parse(a.quando)) };
}

/** A soma do grupo nas últimas quatro semanas, sem dizer quem faltou. `luz` vai de 0 a 1: cheia com duas presenças por pessoa. */
export function egregora(circulo: Circulo, agora: number): { presencas: number; pessoas: number; luz: number } {
  const juntas = circulo.encontros.filter(({ quando }) => { const hora = Date.parse(quando); return hora > agora - 28 * DIA && hora <= agora + HORA; }).flatMap(encontro => encontro.presencas.map(presenca => presenca.pessoa));
  return { presencas: juntas.length, pessoas: new Set(juntas).size, luz: Math.min(1, juntas.length / Math.max(1, circulo.pessoas.length * 2)) };
}

export const codigoLegivel = (codigo: string) => codigo.match(/.{1,4}/g)?.join('-') ?? codigo;

// ---------- servidor ----------

export type ContaDoCirculo = () => Promise<{ client: unknown; userId: string }>;
interface ClienteRpc { rpc(nome: string, dados?: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message?: string } | null }> }

const ERROS: Readonly<Record<string, string>> = {
  circulo_sem_conta: 'Entre na sua conta para participar de um círculo.', circulo_nao_encontrado: 'Este círculo não está mais disponível para você.', circulo_so_quem_cuida: 'Só quem cuida do círculo pode fazer isso.',
  circulo_so_quem_marcou: 'Só quem marcou o encontro, ou quem cuida do círculo, pode desmarcar.', circulo_texto_longo: 'O texto ficou longo demais.', circulo_sem_nome: 'Dê um nome ao círculo.',
  circulo_sem_meu_nome: 'Diga como quer aparecer no círculo.', circulo_muitos: 'Você já participa de 10 círculos, o máximo por conta.', circulo_convite_invalido: 'Este convite não vale mais. Peça um novo a quem cuida do círculo.',
  circulo_cheio: 'O círculo já tem 30 pessoas.', circulo_use_sair: 'Para deixar o círculo, use "Sair".', circulo_ritual_invalido: 'Este ritual não pôde ir para o círculo. Confira os passos.',
  circulo_hora_invalida: 'Escolha um dia e uma hora de agora até um ano à frente.', circulo_muitos_encontros: 'O círculo já tem 20 encontros marcados.', circulo_fora_da_hora: 'A presença vale de uma hora antes até sete dias depois.',
};
async function chamar(conta: ContaDoCirculo, nome: string, dados?: Record<string, unknown>): Promise<unknown> {
  let resposta;
  try { const { client } = await conta(); resposta = await (client as ClienteRpc).rpc(nome, dados); } catch { throw new Error('Sem conexão com a conta. Tente de novo com internet.'); }
  if (resposta.error) throw new Error(ERROS[resposta.error.message ?? ''] ?? 'Não deu certo agora. Tente de novo em instantes.');
  return resposta.data;
}

export const buscarCirculos = async (conta: ContaDoCirculo) => lerCirculos(await chamar(conta, 'circulo_ler'));
export const criarCirculo = async (conta: ContaDoCirculo, nome: string, intencao: string, meuNome: string) => String(await chamar(conta, 'circulo_criar', { p_nome: nome, p_intencao: intencao, p_meu_nome: meuNome }));
export const ajustarCirculo = (conta: ContaDoCirculo, circulo: string, nome: string, intencao: string) => chamar(conta, 'circulo_ajustar', { p_circulo: circulo, p_nome: nome, p_intencao: intencao });
export const convidarParaOCirculo = (conta: ContaDoCirculo, circulo: string, abrir: boolean) => chamar(conta, 'circulo_convidar', { p_circulo: circulo, p_abrir: abrir });
export async function verConvite(conta: ContaDoCirculo, codigo: string): Promise<Convite> {
  const visto = objeto(await chamar(conta, 'circulo_ver_convite', { p_codigo: codigo }));
  return { nome: texto(visto.nome, LIMITES_DO_CIRCULO.nome) ?? 'Círculo', intencao: texto(visto.intencao, LIMITES_DO_CIRCULO.intencao), quemCuida: texto(visto.quemCuida, LIMITES_DO_CIRCULO.meuNome), pessoas: inteiro(visto.pessoas, 0, 1000) ?? 0, jaParticipo: visto.jaParticipo === true };
}
export const entrarNoCirculo = async (conta: ContaDoCirculo, codigo: string, meuNome: string) => String(await chamar(conta, 'circulo_entrar', { p_codigo: codigo, p_meu_nome: meuNome }));
export const mudarMeuNome = (conta: ContaDoCirculo, circulo: string, nome: string) => chamar(conta, 'circulo_meu_nome', { p_circulo: circulo, p_nome: nome });
export const sairDoCirculo = (conta: ContaDoCirculo, circulo: string) => chamar(conta, 'circulo_sair', { p_circulo: circulo });
export const tirarDoCirculo = (conta: ContaDoCirculo, circulo: string, pessoa: string) => chamar(conta, 'circulo_tirar', { p_circulo: circulo, p_pessoa: pessoa });
export const marcarEncontro = (conta: ContaDoCirculo, circulo: string, ritual: Ritual, quando: Date) => chamar(conta, 'circulo_marcar', { p_circulo: circulo, p_ritual: ritualParaOGrupo(ritual), p_quando: quando.toISOString() });
export const desmarcarEncontro = (conta: ContaDoCirculo, encontro: string) => chamar(conta, 'circulo_desmarcar', { p_encontro: encontro });
export const confirmarPresenca = (conta: ContaDoCirculo, encontro: string, presente: boolean, palavra = '') => chamar(conta, 'circulo_presenca', { p_encontro: encontro, p_estive: presente, p_palavra: palavra });
