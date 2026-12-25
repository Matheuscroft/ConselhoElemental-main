/**
 * Campos do dia por família de profissão (ADR-008; Matheus, 24/12/2026). Cada família traz poucos campos, todos opcionais; a
 * pessoa desliga os que não usa e cria os dela. Servem só para acompanhar: nunca mudam pontos. O que se anota mora no turno do
 * dia (`TurnoRegistrado.detalhes`) e a escolha dos campos mora no ofício (`Oficio.campos`). Em saúde e atendimento só entram
 * quantidades, nunca o nome de quem foi atendido. Puro.
 */
import { chaveDoDia, dataDaChave, diasEntre, minutosDoDia, previstoDoDia, somarDiasNaChave, type Excecao, type Oficio, type TurnoRegistrado } from './jornada';

export type TipoDeCampo = 'numero' | 'minutos' | 'escolha' | 'texto' | 'sim-nao';
export const TIPOS_DE_CAMPO: ReadonlyArray<readonly [TipoDeCampo, string]> = [['numero', 'Quantidade'], ['minutos', 'Tempo'], ['escolha', 'Escolha'], ['texto', 'Texto curto'], ['sim-nao', 'Sim ou não']];
export interface Campo { id: string; nome: string; tipo: TipoDeCampo; opcoes?: string[]; /** De quanto em quanto o mais e o menos andam numa quantidade; sem isto, 1. */ passo?: number }
export type ValorDoCampo = number | string | boolean;
export type Detalhes = Record<string, ValorDoCampo>;

export type IdDaFamilia = 'saude' | 'consulta' | 'educacao' | 'escritorio' | 'transporte' | 'vendas' | 'beleza' | 'obra' | 'cozinha' | 'criacao' | 'seguranca' | 'campo' | 'limpeza' | 'producao' | 'viagem';
/** O que a pessoa escolheu para um ofício. Sem isto, valem os campos da família da profissão. */
export interface CamposDoOficio { familia?: IdDaFamilia | 'nenhuma'; desligados?: string[]; proprios?: Campo[] }
export interface Familia { id: IdDaFamilia; nome: string; exemplo: string; dica?: string; profissoes: readonly string[]; campos: readonly Campo[]; /** O nome de um campo em algumas profissões: `{ advogado: { projeto: 'Processo' } }`. */ nomes?: Record<string, Record<string, string>> }

const SO_QUANTIDADE = 'Anote só quantidades: nunca o nome de quem você atendeu.';
const PLANTAO: Campo = { id: 'plantao', nome: 'Tipo de plantão', tipo: 'escolha', opcoes: ['Diurno', 'Noturno', '24 horas', 'Sobreaviso'] };
export const FAMILIAS: readonly Familia[] = [
  { id: 'saude', nome: 'Saúde em plantão', exemplo: 'enfermagem, medicina, cuidado', dica: SO_QUANTIDADE,
    profissoes: ['medico', 'enfermeiro', 'tecnico-enfermagem', 'cuidador', 'farmaceutico', 'biomedico', 'tecnico-laboratorio'],
    campos: [
      PLANTAO,
      { id: 'setor', nome: 'Setor', tipo: 'texto' },
      { id: 'atendimentos', nome: 'Atendimentos', tipo: 'numero' },
      { id: 'troca', nome: 'Foi troca de plantão', tipo: 'sim-nao' },
    ] },
  { id: 'consulta', nome: 'Consultas e visitas', exemplo: 'psicologia, fisioterapia, odontologia', dica: SO_QUANTIDADE,
    profissoes: ['psicologo', 'fisioterapeuta', 'dentista', 'nutricionista', 'fonoaudiologo', 'terapeuta-ocupacional', 'veterinario', 'assistente-social', 'agente-saude', 'massoterapeuta', 'terapeuta-holistico', 'tarologo-astrologo', 'doula'],
    campos: [
      { id: 'atendimentos', nome: 'Atendimentos', tipo: 'numero' },
      { id: 'faltaram', nome: 'Faltaram ou desmarcaram', tipo: 'numero' },
      { id: 'registros', nome: 'Prontuários e registros', tipo: 'minutos' },
    ] },
  { id: 'educacao', nome: 'Educação', exemplo: 'professor, pedagogia, monitoria',
    profissoes: ['professor', 'professor-idiomas', 'professor-universitario', 'pedagogo', 'auxiliar-educacao'],
    campos: [
      { id: 'aulas', nome: 'Aulas dadas', tipo: 'numero' },
      { id: 'turmas', nome: 'Turmas', tipo: 'texto' },
      { id: 'planejamento', nome: 'Planejamento', tipo: 'minutos' },
      { id: 'correcao', nome: 'Correções', tipo: 'minutos' },
    ] },
  { id: 'escritorio', nome: 'Tecnologia e escritório', exemplo: 'programação, análise, administração',
    profissoes: ['programador', 'analista-sistemas', 'contador', 'analista-administrativo', 'assistente-administrativo', 'secretario', 'gerente', 'analista-dados', 'cientista-dados', 'engenheiro-dados', 'analista-bi',
      'desenvolvedor', 'devops', 'analista-suporte', 'qa', 'product-manager', 'scrum-master', 'seguranca-informacao', 'ux-designer', 'tecnico-ti', 'administrador-redes', 'analista-financeiro', 'analista-rh',
      'auxiliar-administrativo', 'analista-marketing', 'analista-fiscal', 'auditor', 'consultor', 'economista', 'administrador', 'analista-logistica', 'comprador', 'analista-juridico', 'servidor-administrativo', 'auxiliar-contabil', 'estagiario',
      'advogado', 'juiz-promotor', 'engenheiro', 'arquiteto', 'pesquisador', 'despachante', 'tecnico-seguranca', 'bibliotecario', 'biologo', 'quimico', 'perito'],
    nomes: { advogado: { projeto: 'Processo' }, 'juiz-promotor': { projeto: 'Processo' }, despachante: { projeto: 'Processo' }, perito: { projeto: 'Processo' }, pesquisador: { projeto: 'Pesquisa' } },
    campos: [
      { id: 'projeto', nome: 'Projeto', tipo: 'texto' },
      { id: 'foco', nome: 'Tempo em foco', tipo: 'minutos' },
      { id: 'reunioes', nome: 'Reuniões', tipo: 'minutos' },
    ] },
  { id: 'transporte', nome: 'Transporte e entregas', exemplo: 'motorista, motoboy, caminhão',
    profissoes: ['motorista', 'entregador', 'motorista-caminhao', 'motoboy', 'taxista', 'motorista-onibus', 'carteiro'],
    campos: [
      { id: 'corridas', nome: 'Corridas ou entregas', tipo: 'numero' },
      { id: 'km', nome: 'Quilômetros', tipo: 'numero', passo: 10 },
      { id: 'parado', nome: 'Tempo parado', tipo: 'minutos' },
    ] },
  { id: 'vendas', nome: 'Vendas e atendimento', exemplo: 'loja, caixa, recepção, corretagem', dica: SO_QUANTIDADE,
    profissoes: ['vendedor', 'corretor', 'atendente', 'atendente-sac', 'operador-caixa', 'recepcionista', 'bancario', 'atendente-hotel', 'agente-viagens', 'feirante'],
    campos: [
      { id: 'atendimentos', nome: 'Atendimentos', tipo: 'numero' },
      { id: 'vendas', nome: 'Vendas fechadas', tipo: 'numero' },
      { id: 'retornos', nome: 'Retornos combinados', tipo: 'numero' },
    ] },
  { id: 'beleza', nome: 'Beleza e bem-estar', exemplo: 'cabelo, unhas, estética, personal', dica: SO_QUANTIDADE,
    profissoes: ['barbeiro-cabeleireiro', 'esteticista', 'personal-trainer', 'maquiador', 'tatuador', 'instrutor-yoga', 'banho-tosa'],
    campos: [
      { id: 'atendimentos', nome: 'Clientes atendidos', tipo: 'numero' },
      { id: 'faltaram', nome: 'Faltaram ou desmarcaram', tipo: 'numero' },
      { id: 'servico', nome: 'Serviço que mais saiu', tipo: 'texto' },
    ] },
  { id: 'obra', nome: 'Obra e manutenção', exemplo: 'pedreiro, elétrica, mecânica, marcenaria',
    profissoes: ['pedreiro', 'eletricista', 'encanador', 'pintor', 'mecanico', 'marceneiro', 'soldador', 'tecnico-manutencao', 'jardineiro', 'chaveiro'],
    campos: [
      { id: 'obra', nome: 'Obra ou serviço', tipo: 'texto' },
      { id: 'etapa', nome: 'Etapa', tipo: 'texto' },
      { id: 'servicos', nome: 'Serviços feitos', tipo: 'numero' },
    ] },
  { id: 'cozinha', nome: 'Cozinha e salão', exemplo: 'cozinha, garçom, padaria, bar',
    profissoes: ['cozinheiro', 'garcom', 'padeiro', 'barista', 'bartender'],
    campos: [
      { id: 'turno', nome: 'Turno', tipo: 'escolha', opcoes: ['Manhã', 'Almoço', 'Jantar', 'Madrugada'] },
      { id: 'movimento', nome: 'Movimento da casa', tipo: 'escolha', opcoes: ['Calmo', 'Normal', 'Cheio'] },
      { id: 'funcao', nome: 'Função do dia', tipo: 'texto' },
    ] },
  { id: 'criacao', nome: 'Criação e comunicação', exemplo: 'design, foto, vídeo, texto, redes',
    profissoes: ['designer', 'fotografo', 'editor-video', 'redator', 'social-media', 'publicitario', 'jornalista', 'tradutor', 'produtor-conteudo', 'artista', 'musico', 'dj', 'ator', 'dancarino'],
    campos: [
      { id: 'projeto', nome: 'Projeto', tipo: 'texto' },
      { id: 'pecas', nome: 'Peças entregues', tipo: 'numero' },
      { id: 'refazendo', nome: 'Tempo refazendo', tipo: 'minutos' },
    ] },
  { id: 'seguranca', nome: 'Segurança e portaria', exemplo: 'vigilância, polícia, bombeiros, portaria', dica: 'Anote só quantas ocorrências, sem nomes nem detalhes.',
    profissoes: ['vigilante', 'policial', 'bombeiro', 'porteiro', 'militar', 'guarda-municipal', 'delegado-escrivao'],
    campos: [
      PLANTAO,
      { id: 'posto', nome: 'Posto', tipo: 'texto' },
      { id: 'ocorrencias', nome: 'Ocorrências', tipo: 'numero' },
      { id: 'troca', nome: 'Foi troca de plantão', tipo: 'sim-nao' },
    ] },
  { id: 'campo', nome: 'Campo', exemplo: 'lavoura, criação, sítio',
    profissoes: ['agricultor', 'produtor-rural'],
    campos: [
      { id: 'cultura', nome: 'Cultura ou criação', tipo: 'texto' },
      { id: 'tarefa', nome: 'Tarefa do dia', tipo: 'texto' },
      { id: 'colheita', nome: 'Colheita, na sua medida', tipo: 'numero' },
    ] },
  { id: 'limpeza', nome: 'Limpeza e casa', exemplo: 'faxina, zeladoria, babá',
    profissoes: ['faxineiro', 'zelador', 'baba'], nomes: { baba: { locais: 'Crianças', servico: 'Atividade do dia' } },
    campos: [
      { id: 'locais', nome: 'Locais atendidos', tipo: 'numero' },
      { id: 'servico', nome: 'Tipo de serviço', tipo: 'texto' },
      { id: 'deslocamento', nome: 'Tempo entre um e outro', tipo: 'minutos' },
    ] },
  { id: 'producao', nome: 'Produção e estoque', exemplo: 'fábrica, máquinas, estoque, costura',
    profissoes: ['operador-producao', 'operador-maquinas', 'estoquista', 'repositor', 'costureiro', 'acougueiro'],
    campos: [
      { id: 'pecas', nome: 'Peças ou volumes', tipo: 'numero', passo: 10 },
      { id: 'setor', nome: 'Setor', tipo: 'texto' },
      { id: 'parado', nome: 'Tempo parado', tipo: 'minutos' },
    ] },
  { id: 'viagem', nome: 'Viagem e turismo', exemplo: 'aviação, guia',
    profissoes: ['piloto-comissario', 'guia-turismo'],
    campos: [
      { id: 'voos', nome: 'Voos ou passeios', tipo: 'numero' },
      { id: 'cidade', nome: 'Cidade', tipo: 'texto' },
      { id: 'fora', nome: 'Dormi fora de casa', tipo: 'sim-nao' },
    ] },
];
/** As famílias que trabalham em plantão: contam noites e mostram o próximo. */
export const EM_PLANTAO: ReadonlySet<IdDaFamilia> = new Set(['saude', 'seguranca']);

type ComCampos = Pick<Oficio, 'profissao'> & { campos?: CamposDoOficio };
/** A família escolhida pela pessoa; sem escolha, a da profissão no catálogo. */
export function familiaDo(oficio: ComCampos): Familia | null {
  const escolhida = oficio.campos?.familia, profissao = oficio.profissao.catalogoId;
  const familia = escolhida ? FAMILIAS.find(item => item.id === escolhida) : profissao ? FAMILIAS.find(item => item.profissoes.includes(profissao)) : undefined;
  const nomes = profissao ? familia?.nomes?.[profissao] : undefined;
  return familia && nomes ? { ...familia, campos: familia.campos.map(campo => nomes[campo.id] ? { ...campo, nome: nomes[campo.id] } : campo) } : familia ?? null;
}
/** Os campos que aparecem no dia: os da família menos os desligados, e os da pessoa. */
export const camposDo = (oficio: ComCampos): Campo[] =>
  [...(familiaDo(oficio)?.campos ?? []).filter(campo => !oficio.campos?.desligados?.includes(campo.id)), ...(oficio.campos?.proprios ?? [])];

// ---------- validação ----------

export const MAXIMO_DE_PROPRIOS = 12;
/** Um campo criado pela pessoa. A escolha precisa de pelo menos duas opções. */
export function validarCampo(entrada: { nome: string; tipo: TipoDeCampo; opcoes?: readonly string[] }, id: string, existentes: readonly Campo[]): Campo {
  const nome = entrada.nome.trim().slice(0, 40);
  if (!nome) throw new Error('Dê um nome ao campo.');
  if (!TIPOS_DE_CAMPO.some(([tipo]) => tipo === entrada.tipo)) throw new Error('Escolha o tipo do campo.');
  if (existentes.some(item => item.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'))) throw new Error('Já existe um campo com esse nome.');
  if (entrada.tipo !== 'escolha') return { id, nome, tipo: entrada.tipo };
  const opcoes = [...new Set((entrada.opcoes ?? []).map(item => item.trim().slice(0, 30)).filter(Boolean))].slice(0, 8);
  if (opcoes.length < 2) throw new Error('Escreva pelo menos duas opções, separadas por vírgula.');
  return { id, nome, tipo: 'escolha', opcoes };
}
/** O valor pronto para guardar; `null` tira a anotação (vazio, zero ou "não"). */
export function valorValido(campo: Campo, valor: unknown): ValorDoCampo | null {
  if (campo.tipo === 'sim-nao') return valor === true ? true : null;
  if (campo.tipo === 'numero' || campo.tipo === 'minutos') {
    const numero = Math.round(Number(valor));
    if (!Number.isFinite(numero) || numero <= 0) return null;
    return Math.min(numero, campo.tipo === 'minutos' ? 1440 : 99999);
  }
  const texto = typeof valor === 'string' ? valor.trim().slice(0, 80) : '';
  return !texto || (campo.tipo === 'escolha' && !campo.opcoes?.includes(texto)) ? null : texto;
}

// ---------- o que foi anotado ----------

type TurnoAnotado = Pick<TurnoRegistrado, 'oficioId' | 'dia'> & { detalhes?: Detalhes };
/** As anotações de um dia. Moram num turno só; se o dia juntar dois anotados (dois aparelhos), cada campo vale uma vez. */
export const detalhesDoDia = (turnos: readonly TurnoAnotado[], oficioId: string, dia: string): Detalhes =>
  Object.assign({}, ...turnos.filter(item => item.oficioId === oficioId && item.dia === dia).map(item => item.detalhes ?? {})) as Detalhes;

/** Os textos já usados num campo, do mais recente para o mais antigo: tocar em vez de digitar de novo. */
export function usadosAntes(turnos: readonly TurnoAnotado[], oficioId: string, campoId: string, quantos = 4): string[] {
  const textos = turnos.filter(item => item.oficioId === oficioId && typeof item.detalhes?.[campoId] === 'string')
    .sort((a, b) => a.dia < b.dia ? 1 : -1).map(item => item.detalhes![campoId] as string);
  return [...new Set(textos)].slice(0, quantos);
}

// ---------- o mês ----------

export const emHoras = (minutos: number) => { const h = Math.floor(minutos / 60), m = Math.round(minutos % 60); return h ? `${h}h${m ? String(m).padStart(2, '0') : ''}` : `${m} min`; };
export interface Quadro { id: string; rotulo: string; valor: string; detalhe?: string; /** 0 a 100, quando é uma parte do todo. */ parte?: number }

const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;
const media = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** Noturno pelo que a pessoa marcou; sem marcar, pelo turno: entrou às 18h ou depois, ou virou a noite. */
function foiNoite(turno: TurnoRegistrado, detalhes: Detalhes): boolean {
  if (typeof detalhes.plantao === 'string') return detalhes.plantao === 'Noturno';
  if (typeof detalhes.turno === 'string') return detalhes.turno === 'Jantar' || detalhes.turno === 'Madrugada';
  const entrada = new Date(turno.entrada);
  return entrada.getHours() >= 18 || (!!turno.saida && chaveDoDia(new Date(turno.saida)) > turno.dia && entrada.getHours() >= 12);
}
const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
/** O dia da semana com a maior média num campo. Só entra dia da semana com duas anotações ou mais, e precisa de dois para comparar: uma sexta boa não é costume. */
export function diaMaisCheio(anotados: ReadonlyArray<{ dia: string; valor: number }>): { nome: string; media: number } | null {
  const medias = SEMANA.flatMap((nome, i) => {
    const valores = anotados.filter(item => dataDaChave(item.dia).getDay() === i).map(item => item.valor);
    return valores.length >= 2 ? [{ nome, media: valores.reduce((s, v) => s + v, 0) / valores.length }] : [];
  }).sort((a, b) => b.media - a.media);
  return medias.length >= 2 && medias[0].media > medias[1].media ? medias[0] : null;
}
/** A maior fila de dias seguidos numa lista de chaves. */
export function maiorSequencia(chaves: readonly string[]): number {
  const lista = [...new Set(chaves)].sort();
  let maior = 0, atual = 0;
  lista.forEach((dia, i) => { atual = i > 0 && diasEntre(lista[i - 1], dia) === 1 ? atual + 1 : 1; maior = Math.max(maior, atual); });
  return maior;
}
/** O próximo turno previsto que ainda não começou, nos próximos 30 dias. */
export function proximoTurno(oficio: Oficio, excecoes: readonly Excecao[], agora: Date): { quando: Date; minutosAte: number } | null {
  for (let i = 0, hoje = chaveDoDia(agora); i <= 30; i++) {
    const dia = somarDiasNaChave(hoje, i), base = dataDaChave(dia);
    const quando = previstoDoDia(oficio, excecoes, dia).turnos.map(turno => new Date(base.getFullYear(), base.getMonth(), base.getDate(), Number(turno.inicio.slice(0, 2)), Number(turno.inicio.slice(3))))
      .filter(data => data > agora).sort((a, b) => a.getTime() - b.getTime())[0];
    if (quando) return { quando, minutosAte: Math.round((quando.getTime() - agora.getTime()) / 60000) };
  }
  return null;
}

/** O mês da profissão (`mes` = "AAAA-MM"): os quadros da família primeiro, depois os dos campos da pessoa. Só o que tem dado aparece. */
export function resumoDoMes(oficio: Oficio, turnos: readonly TurnoRegistrado[], mes: string): Quadro[] {
  const doMes = turnos.filter(item => item.oficioId === oficio.id && item.dia.startsWith(mes)), familia = familiaDo(oficio)?.id;
  const chaves = [...new Set(doMes.map(item => item.dia))].sort();
  if (!chaves.length) return [];
  const anotados = chaves.map(dia => ({ dia, detalhes: detalhesDoDia(doMes, oficio.id, dia), minutos: minutosDoDia(doMes, oficio.id, dia) }));
  const ativos = camposDo(oficio), tem = (id: string) => ativos.some(campo => campo.id === id), quadros: Quadro[] = [], usados = new Set<string>();
  const soma = (id: string) => anotados.reduce((total, item) => total + (typeof item.detalhes[id] === 'number' ? item.detalhes[id] as number : 0), 0);
  const por = (quadro: Quadro, ...ids: string[]) => { quadros.push(quadro); ids.forEach(id => usados.add(id)); };

  if (familia && (EM_PLANTAO.has(familia) || familia === 'cozinha')) {
    const noites = chaves.filter(dia => doMes.some(turno => turno.dia === dia && foiNoite(turno, anotados.find(item => item.dia === dia)!.detalhes)));
    if (familia !== 'cozinha') por({ id: 'plantoes', rotulo: 'Plantões', valor: String(chaves.length), detalhe: noites.length ? `${noites.length} à noite` : undefined }, 'plantao');
    if (maiorSequencia(noites) > 1) por({ id: 'noites', rotulo: 'Noites seguidas', valor: String(maiorSequencia(noites)), detalhe: 'a maior sequência' });
  }
  if ((familia === 'consulta' || familia === 'beleza') && tem('atendimentos') && tem('faltaram') && soma('faltaram') > 0) {
    const marcados = soma('atendimentos') + soma('faltaram'), parte = Math.round(soma('faltaram') / marcados * 100);
    por({ id: 'faltaram', rotulo: 'Faltaram', valor: `${parte}%`, detalhe: `${soma('faltaram')} de ${marcados} marcados`, parte }, 'faltaram');
  }
  if (familia === 'educacao') {
    const fora = (tem('planejamento') ? soma('planejamento') : 0) + (tem('correcao') ? soma('correcao') : 0), aulas = tem('aulas') ? soma('aulas') : 0;
    if (fora > 0) por({ id: 'fora-da-sala', rotulo: 'Fora da sala', valor: emHoras(fora), detalhe: aulas ? `${emHoras(fora / aulas)} por aula dada` : 'planejamento e correções' }, 'planejamento', 'correcao');
  }
  if (familia === 'seguranca' && tem('ocorrencias') && soma('ocorrencias') > 0) por({ id: 'ocorrencias', rotulo: 'Ocorrências', valor: soma('ocorrencias').toLocaleString('pt-BR'), detalhe: `em ${anotados.filter(item => typeof item.detalhes.ocorrencias === 'number').length} de ${chaves.length} ${chaves.length === 1 ? 'plantão' : 'plantões'}` }, 'ocorrencias');
  // Para babá o mesmo campo conta crianças, e tempo por criança não diz nada.
  if (familia === 'limpeza' && tem('locais') && oficio.profissao.catalogoId !== 'baba') {
    const comEle = anotados.filter(item => typeof item.detalhes.locais === 'number' && item.minutos > 0), locais = comEle.reduce((s, item) => s + (item.detalhes.locais as number), 0);
    if (locais) por({ id: 'locais', rotulo: 'Locais atendidos', valor: soma('locais').toLocaleString('pt-BR'), detalhe: `${emHoras(comEle.reduce((s, item) => s + item.minutos, 0) / locais)} de turno em cada um` }, 'locais');
  }
  if (familia === 'viagem') {
    const fora = anotados.filter(item => item.detalhes.fora === true).length, cidades = [...new Set(anotados.flatMap(item => typeof item.detalhes.cidade === 'string' ? [item.detalhes.cidade] : []))];
    if (tem('fora') && fora) por({ id: 'fora', rotulo: 'Noites fora de casa', valor: String(fora), detalhe: `em ${dias(chaves.length)} de trabalho` }, 'fora');
    if (tem('cidade') && cidades.length > 1) por({ id: 'cidade', rotulo: 'Cidades', valor: String(cidades.length), detalhe: cidades.slice(-3).reverse().join(', ') }, 'cidade');
  }
  if (familia === 'cozinha' && tem('movimento')) {
    const comEle = anotados.filter(item => typeof item.detalhes.movimento === 'string'), cheios = comEle.filter(item => item.detalhes.movimento === 'Cheio').length;
    if (comEle.length) { const parte = Math.round(cheios / comEle.length * 100); por({ id: 'casa-cheia', rotulo: 'Casa cheia', valor: `${parte}%`, detalhe: `${cheios} de ${dias(comEle.length)}`, parte }, 'movimento'); }
    const cheio = diaMaisCheio(comEle.map(item => ({ dia: item.dia, valor: item.detalhes.movimento === 'Cheio' ? 1 : 0 })));
    if (cheio) por({ id: 'dia-mais-cheio', rotulo: 'Dia mais cheio', valor: cheio.nome, detalhe: `casa cheia em ${Math.round(cheio.media * 100)}% das vezes` });
  }
  const doTempo = familia === 'obra' ? ['obra', 'Obra com mais tempo'] : familia === 'criacao' ? ['projeto', 'Projeto com mais tempo'] : familia === 'campo' ? ['cultura', 'Onde foi mais tempo'] : null;
  if (doTempo) {
    // Quanto tempo de turno foi para cada obra, projeto ou cultura. Sem hora trabalhada, sobra a conta comum, em dias.
    const [id, rotulo] = doTempo, tempos = new Map<string, number>();
    if (tem(id)) for (const item of anotados) { const nome = item.detalhes[id]; if (typeof nome === 'string' && item.minutos > 0) tempos.set(nome, (tempos.get(nome) ?? 0) + item.minutos); }
    const ordem = [...tempos].sort((a, b) => b[1] - a[1]);
    if (ordem.length) por({ id, rotulo, valor: ordem[0][0], detalhe: [emHoras(ordem[0][1]), ...ordem.slice(1, 3).map(([nome, minutos]) => `${nome}, ${emHoras(minutos)}`)].join('; ') }, id);
  }
  const partes = familia === 'escritorio' ? [['foco', 'Em foco'], ['reunioes', 'Em reunião']] : familia === 'criacao' ? [['refazendo', 'Refazendo']] : familia === 'producao' ? [['parado', 'Parado']] : [];
  for (const [id, rotulo] of partes) {
    // A parte é do tempo trabalhado nos dias em que a pessoa anotou, e não do mês todo.
    const comEle = anotados.filter(item => typeof item.detalhes[id] === 'number' && item.minutos > 0);
    // Zero não fica guardado: um dia anotado sem refação ou sem parada conta como zero.
    const base = id === 'refazendo' || id === 'parado' ? anotados.filter(item => Object.keys(item.detalhes).length > 0) : comEle, total = base.reduce((s, item) => s + item.minutos, 0);
    if (!tem(id) || !comEle.length || !total) continue;
    const parte = Math.min(100, Math.round(soma(id) / total * 100));
    por({ id, rotulo, valor: `${parte}%`, detalhe: `${emHoras(soma(id))} em ${dias(comEle.length)}`, parte }, id);
  }
  for (const [id, rotulo] of familia === 'transporte' ? [['corridas', 'Corridas ou entregas'], ['km', 'Quilômetros']] : familia === 'producao' ? [['pecas', 'Peças ou volumes']] : []) {
    // Por hora de turno, só nos dias em que a pessoa anotou.
    const comEle = anotados.filter(item => typeof item.detalhes[id] === 'number' && item.minutos > 0), horas = comEle.reduce((s, item) => s + item.minutos, 0) / 60;
    if (!tem(id) || !horas) continue;
    const porHora = comEle.reduce((s, item) => s + (item.detalhes[id] as number), 0) / horas;
    por({ id, rotulo, valor: soma(id).toLocaleString('pt-BR'), detalhe: `${media(porHora)}${id === 'km' ? ' km' : ''} por hora de turno` }, id);
  }
  if (familia === 'vendas' && tem('atendimentos') && tem('vendas')) {
    // Só os dias com atendimentos anotados: venda sem o total de atendimentos não diz de quantos ela saiu.
    const comEle = anotados.filter(item => typeof item.detalhes.atendimentos === 'number');
    const de = (id: string) => comEle.reduce((s, item) => s + (typeof item.detalhes[id] === 'number' ? item.detalhes[id] as number : 0), 0);
    const atendimentos = de('atendimentos'), vendas = de('vendas');
    if (vendas > 0 && vendas <= atendimentos) {
      const parte = Math.round(vendas / atendimentos * 100);
      por({ id: 'viraram-venda', rotulo: 'Viraram venda', valor: `${parte}%`, detalhe: `1 a cada ${media(atendimentos / vendas)} atendimentos`, parte });
    }
  }
  for (const id of familia === 'transporte' ? ['corridas'] : familia === 'vendas' ? ['vendas', 'atendimentos'] : familia === 'beleza' ? ['atendimentos'] : []) {
    // Dia com atendimentos e nenhuma venda conta como zero venda.
    const cheio = tem(id) ? diaMaisCheio(anotados.flatMap(item => typeof item.detalhes[id] === 'number' ? [{ dia: item.dia, valor: item.detalhes[id] as number }] : id === 'vendas' && typeof item.detalhes.atendimentos === 'number' ? [{ dia: item.dia, valor: 0 }] : [])) : null;
    if (!cheio) continue;
    por({ id: 'dia-mais-cheio', rotulo: 'Dia mais cheio', valor: cheio.nome, detalhe: `média de ${media(cheio.media)} ${ativos.find(campo => campo.id === id)!.nome.toLocaleLowerCase('pt-BR')}` });
    break;
  }

  for (const campo of ativos) {
    if (usados.has(campo.id)) continue;
    const valores = anotados.flatMap(item => item.detalhes[campo.id] === undefined ? [] : [item.detalhes[campo.id]]);
    if (!valores.length) continue;
    const base = { id: campo.id, rotulo: campo.nome };
    if (campo.tipo === 'numero') { const total = soma(campo.id); quadros.push({ ...base, valor: total.toLocaleString('pt-BR'), detalhe: `média de ${media(total / valores.length)} por dia` }); }
    else if (campo.tipo === 'minutos') quadros.push({ ...base, valor: emHoras(soma(campo.id)), detalhe: `em ${dias(valores.length)}` });
    else if (campo.tipo === 'sim-nao') quadros.push({ ...base, valor: dias(valores.length) });
    else {
      const conta = [...valores.reduce((mapa, valor) => mapa.set(String(valor), (mapa.get(String(valor)) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
      quadros.push({ ...base, valor: conta[0][0], detalhe: conta.length > 1 ? `${dias(conta[0][1])}; ${conta.slice(1, 3).map(([nome, n]) => `${nome}, ${n}`).join('; ')}` : dias(conta[0][1]) });
    }
  }
  return quadros;
}
