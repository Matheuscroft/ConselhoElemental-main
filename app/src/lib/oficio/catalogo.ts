/**
 * Catálogo inicial de profissões (ADR-008): cerca de 150 comuns, só para sugerir natureza, esforço e regime.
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
  // Tecnologia e dados
  p('analista-dados', 'Analista de dados', ['mental'], 2), p('cientista-dados', 'Cientista de dados', ['mental'], 3), p('engenheiro-dados', 'Engenheiro(a) de dados', ['mental'], 3),
  p('analista-bi', 'Analista de BI', ['mental'], 2), p('desenvolvedor', 'Desenvolvedor(a)', ['mental'], 2), p('devops', 'DevOps / SRE', ['mental'], 3),
  p('analista-suporte', 'Analista de suporte técnico', ['mental', 'cuidado'], 2), p('qa', 'Analista de testes (QA)', ['mental'], 2), p('product-manager', 'Product manager', ['mental', 'acao'], 3),
  p('scrum-master', 'Scrum master / agilista', ['mental', 'acao'], 2), p('seguranca-informacao', 'Analista de segurança da informação', ['mental'], 3), p('ux-designer', 'UX / UI designer', ['mental', 'acao'], 2, 'flexivel'),
  p('tecnico-ti', 'Técnico(a) de TI', ['mental', 'fisica'], 2), p('administrador-redes', 'Administrador(a) de redes', ['mental'], 2),
  // Administrativo, finanças, jurídico e comunicação
  p('analista-financeiro', 'Analista financeiro', ['mental'], 2), p('analista-rh', 'Analista de RH', ['mental', 'cuidado'], 2), p('auxiliar-administrativo', 'Auxiliar administrativo', ['mental'], 1),
  p('analista-marketing', 'Analista de marketing', ['mental', 'acao'], 2), p('analista-fiscal', 'Analista fiscal', ['mental'], 2), p('auditor', 'Auditor(a)', ['mental'], 3),
  p('consultor', 'Consultor(a)', ['mental', 'acao'], 3, 'flexivel'), p('economista', 'Economista', ['mental'], 2), p('administrador', 'Administrador(a)', ['mental', 'acao'], 2),
  p('analista-logistica', 'Analista de logística', ['mental'], 2), p('comprador', 'Comprador(a)', ['mental', 'acao'], 2), p('despachante', 'Despachante', ['acao'], 2),
  p('analista-juridico', 'Analista jurídico / paralegal', ['mental'], 2), p('juiz-promotor', 'Juiz(a) / promotor(a)', ['mental'], 3), p('servidor-administrativo', 'Servidor(a) público administrativo', ['mental'], 2),
  p('auxiliar-contabil', 'Auxiliar contábil', ['mental'], 1), p('atendente-sac', 'Atendente de SAC / call center', ['cuidado', 'mental'], 3, 'escala'), p('publicitario', 'Publicitário(a)', ['mental', 'acao'], 2, 'flexivel'),
  p('social-media', 'Social media', ['mental', 'acao'], 2, 'flexivel'), p('editor-video', 'Editor(a) de vídeo', ['mental', 'acao'], 2, 'flexivel'), p('produtor-conteudo', 'Produtor(a) de conteúdo', ['acao', 'mental'], 2, 'flexivel'),
  // Saúde, cuidado e educação
  p('nutricionista', 'Nutricionista', ['cuidado', 'mental'], 2), p('fonoaudiologo', 'Fonoaudiólogo(a)', ['cuidado'], 3), p('terapeuta-ocupacional', 'Terapeuta ocupacional', ['cuidado', 'fisica'], 3),
  p('veterinario', 'Veterinário(a)', ['cuidado', 'fisica'], 3), p('biomedico', 'Biomédico(a)', ['mental', 'cuidado'], 2), p('tecnico-laboratorio', 'Técnico(a) de laboratório', ['mental', 'fisica'], 2),
  p('agente-saude', 'Agente comunitário de saúde', ['cuidado', 'fisica'], 3), p('personal-trainer', 'Personal trainer / educador(a) físico', ['fisica', 'cuidado'], 3, 'flexivel'),
  p('massoterapeuta', 'Massoterapeuta', ['cuidado', 'fisica'], 3, 'flexivel'), p('esteticista', 'Esteticista / manicure', ['cuidado', 'fisica'], 2, 'flexivel'), p('baba', 'Babá', ['cuidado', 'fisica'], 4),
  p('auxiliar-educacao', 'Auxiliar de educação / monitor(a)', ['cuidado', 'fisica'], 3), p('pedagogo', 'Pedagogo(a)', ['cuidado', 'mental'], 3), p('professor-idiomas', 'Professor(a) de idiomas', ['mental', 'cuidado'], 3, 'flexivel'),
  p('professor-universitario', 'Professor(a) universitário(a)', ['mental', 'cuidado'], 3),
  // Comércio, serviços e produção
  p('padeiro', 'Padeiro(a) / confeiteiro(a)', ['fisica'], 4), p('acougueiro', 'Açougueiro(a)', ['fisica'], 4), p('repositor', 'Repositor(a)', ['fisica'], 3), p('porteiro', 'Porteiro(a)', ['cuidado'], 2, 'escala'),
  p('zelador', 'Zelador(a) / auxiliar de limpeza', ['fisica'], 3), p('jardineiro', 'Jardineiro(a)', ['fisica'], 4), p('soldador', 'Soldador(a)', ['fisica'], 5), p('marceneiro', 'Marceneiro(a)', ['fisica'], 4),
  p('costureiro', 'Costureiro(a)', ['fisica'], 3), p('tecnico-manutencao', 'Técnico(a) de manutenção', ['fisica', 'mental'], 3), p('tecnico-seguranca', 'Técnico(a) de segurança do trabalho', ['mental', 'fisica'], 2),
  p('operador-maquinas', 'Operador(a) de máquinas', ['fisica'], 4, 'escala'), p('motorista-caminhao', 'Motorista de caminhão', ['fisica'], 4, 'flexivel'), p('motoboy', 'Motoboy', ['fisica'], 4, 'flexivel'),
  p('piloto-comissario', 'Piloto / comissário(a) de bordo', ['acao', 'cuidado'], 4, 'escala'), p('guia-turismo', 'Guia de turismo', ['acao', 'cuidado'], 3, 'flexivel'), p('atendente-hotel', 'Atendente de hotelaria', ['cuidado'], 2, 'escala'),
  p('barista', 'Barista', ['fisica', 'cuidado'], 3), p('bartender', 'Bartender', ['fisica', 'cuidado'], 3, 'escala'), p('agente-viagens', 'Agente de viagens', ['acao', 'mental'], 2),
  p('militar', 'Militar', ['fisica', 'acao'], 4, 'escala'), p('guarda-municipal', 'Guarda municipal', ['fisica', 'acao'], 4, 'escala'), p('estagiario', 'Estagiário(a)', ['mental'], 1),
  p('produtor-rural', 'Produtor(a) rural', ['fisica', 'acao'], 5, 'flexivel'),
  // Aprovadas por Matheus em 24/12/2026, com o esforço de cada uma
  p('tarologo-astrologo', 'Tarólogo(a) / astrólogo(a)', ['cuidado'], 2, 'flexivel'), p('bibliotecario', 'Bibliotecário(a)', ['mental'], 2), p('maquiador', 'Maquiador(a)', ['acao', 'cuidado'], 2, 'flexivel'), p('dj', 'DJ', ['acao'], 2, 'flexivel'),
  p('ator', 'Ator / atriz', ['acao'], 3, 'flexivel'), p('dancarino', 'Dançarino(a)', ['fisica', 'acao'], 3, 'flexivel'), p('tatuador', 'Tatuador(a)', ['acao', 'fisica'], 3, 'flexivel'), p('terapeuta-holistico', 'Terapeuta holístico(a)', ['cuidado'], 3, 'flexivel'),
  p('instrutor-yoga', 'Instrutor(a) de yoga', ['fisica', 'cuidado'], 3, 'flexivel'), p('lider-religioso', 'Sacerdote / líder religioso', ['cuidado'], 3, 'flexivel'), p('taxista', 'Taxista', ['fisica'], 3, 'flexivel'), p('chaveiro', 'Chaveiro(a)', ['fisica'], 3, 'flexivel'),
  p('biologo', 'Biólogo(a)', ['mental'], 3), p('quimico', 'Químico(a)', ['mental'], 3), p('perito', 'Perito(a)', ['mental'], 3), p('banho-tosa', 'Banho e tosa', ['fisica', 'cuidado'], 3),
  p('carteiro', 'Carteiro(a)', ['fisica'], 4), p('feirante', 'Feirante', ['fisica', 'acao'], 4, 'flexivel'), p('motorista-onibus', 'Motorista de ônibus', ['fisica'], 4, 'escala'), p('doula', 'Doula', ['cuidado'], 4, 'flexivel'),
  p('delegado-escrivao', 'Delegado(a) / escrivão(ã)', ['mental', 'acao'], 4, 'escala'), p('atleta', 'Atleta', ['fisica'], 4, 'flexivel'),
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
