/**
 * Catálogo inicial de profissões (ADR-008): cerca de 50 comuns, só para sugerir natureza, esforço e regime.
 * Nada de regra própria por profissão. Texto livre sempre vale; a CBO (uns 2.600 itens) é grande demais para a tela.
 */
import type { Natureza, Vinculo } from './jornada';

export type RegimeSugerido = 'fixo' | 'escala' | 'flexivel';
export interface Profissao { id: string; nome: string; naturezas: Natureza[]; esforco: 1 | 2 | 3 | 4 | 5; regime: RegimeSugerido }

const p = (id: string, nome: string, naturezas: Natureza[], esforco: Profissao['esforco'], regime: RegimeSugerido = 'fixo'): Profissao => ({ id, nome, naturezas, esforco, regime });

export const CATALOGO: readonly Profissao[] = [
  p('programador', 'Programador(a)', ['mental'], 2), p('analista-sistemas', 'Analista de sistemas', ['mental'], 2), p('designer', 'Designer', ['mental', 'acao'], 2, 'flexivel'),
  p('contador', 'Contador(a)', ['mental'], 2), p('advogado', 'Advogado(a)', ['mental'], 3), p('engenheiro', 'Engenheiro(a)', ['mental'], 3),
  p('arquiteto', 'Arquiteto(a)', ['mental', 'acao'], 3), p('professor', 'Professor(a)', ['mental', 'cuidado'], 3), p('pesquisador', 'Pesquisador(a)', ['mental'], 2),
  p('analista-administrativo', 'Analista administrativo', ['mental'], 2), p('assistente-administrativo', 'Assistente administrativo', ['mental'], 1),
  p('secretario', 'Secretário(a)', ['mental', 'cuidado'], 1), p('recepcionista', 'Recepcionista', ['cuidado'], 1), p('bancario', 'Bancário(a)', ['mental'], 2),
  p('jornalista', 'Jornalista', ['mental', 'acao'], 3, 'flexivel'), p('redator', 'Redator(a)', ['mental'], 2, 'flexivel'), p('tradutor', 'Tradutor(a)', ['mental'], 2, 'flexivel'),
  p('medico', 'Médico(a)', ['cuidado', 'mental'], 4, 'escala'), p('enfermeiro', 'Enfermeiro(a)', ['cuidado', 'fisica'], 4, 'escala'),
  p('tecnico-enfermagem', 'Técnico(a) de enfermagem', ['cuidado', 'fisica'], 4, 'escala'), p('psicologo', 'Psicólogo(a)', ['cuidado'], 3, 'flexivel'),
  p('fisioterapeuta', 'Fisioterapeuta', ['cuidado', 'fisica'], 3), p('dentista', 'Dentista', ['cuidado', 'fisica'], 3), p('farmaceutico', 'Farmacêutico(a)', ['cuidado', 'mental'], 2),
  p('cuidador', 'Cuidador(a)', ['cuidado', 'fisica'], 4, 'escala'), p('atendente', 'Atendente', ['cuidado'], 2), p('assistente-social', 'Assistente social', ['cuidado'], 3),
  p('vendedor', 'Vendedor(a)', ['acao', 'cuidado'], 2), p('gerente', 'Gerente', ['acao'], 3), p('empresario', 'Empresário(a)', ['acao'], 3, 'flexivel'),
  p('empreendedor', 'Empreendedor(a)', ['acao'], 3, 'flexivel'), p('artista', 'Artista', ['acao'], 2, 'flexivel'), p('musico', 'Músico(a)', ['acao'], 2, 'flexivel'),
  p('fotografo', 'Fotógrafo(a)', ['acao', 'fisica'], 2, 'flexivel'), p('freelancer', 'Freelancer', ['acao'], 2, 'flexivel'), p('corretor', 'Corretor(a)', ['acao'], 2, 'flexivel'),
  p('pedreiro', 'Pedreiro(a)', ['fisica'], 5), p('eletricista', 'Eletricista', ['fisica'], 4), p('encanador', 'Encanador(a)', ['fisica'], 4), p('pintor', 'Pintor(a)', ['fisica'], 4),
  p('motorista', 'Motorista', ['fisica'], 3, 'flexivel'), p('entregador', 'Entregador(a)', ['fisica'], 4, 'flexivel'), p('mecanico', 'Mecânico(a)', ['fisica'], 4),
  p('operador-producao', 'Operador(a) de produção', ['fisica'], 4, 'escala'), p('operador-caixa', 'Operador(a) de caixa', ['fisica', 'cuidado'], 2),
  p('faxineiro', 'Faxineiro(a)', ['fisica'], 4), p('cozinheiro', 'Cozinheiro(a)', ['fisica', 'acao'], 4), p('garcom', 'Garçom / garçonete', ['fisica', 'cuidado'], 4),
  p('agricultor', 'Agricultor(a)', ['fisica'], 5), p('vigilante', 'Vigilante', ['fisica'], 3, 'escala'), p('policial', 'Policial', ['acao', 'fisica'], 4, 'escala'),
  p('bombeiro', 'Bombeiro(a)', ['fisica', 'cuidado'], 5, 'escala'), p('estoquista', 'Estoquista', ['fisica'], 3), p('barbeiro-cabeleireiro', 'Cabeleireiro(a) / barbeiro(a)', ['fisica', 'cuidado'], 3),
];

export const profissaoDo = (id: string | undefined) => CATALOGO.find(item => item.id === id);

const normalizar = (valor: string) => valor.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('pt-BR');
/** Busca por parte do nome, sem acento nem maiúsculas. Vazio devolve o catálogo todo. */
export const buscarProfissoes = (consulta: string): Profissao[] => {
  const alvo = normalizar(consulta.trim());
  return alvo ? CATALOGO.filter(item => normalizar(item.nome).includes(alvo)) : [...CATALOGO];
};

/** O vínculo também sugere o regime: quem é dono ou trabalha por conta própria costuma ter horário flexível. */
export const regimeSugeridoPor = (vinculo: Vinculo, profissao?: Profissao): RegimeSugerido =>
  vinculo === 'dono' || vinculo === 'conta-propria' || vinculo === 'informal' ? 'flexivel' : profissao?.regime ?? 'fixo';
