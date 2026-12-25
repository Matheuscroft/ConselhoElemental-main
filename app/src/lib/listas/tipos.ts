/**
 * Listas, fase 1 (ADR-028): o que a pessoa quer lembrar. Nada aqui paga ponto; quem paga é o encargo "Fazer compras", um encargo
 * comum criado quando ela escolhe o dia na lista. Tudo mora em `listasItens`, um registro por coisa, para dois aparelhos poderem
 * marcar itens diferentes sem um apagar o outro.
 */
export const MODULO_DAS_LISTAS = 'modulo_listas';
export const AREA_DAS_COMPRAS = 'area-logistica';
export const SUBAREA_DAS_COMPRAS = 'sub-logistica-compras';
/** O mercado é uma lista só, com id fixo: dois aparelhos que a criam separados chegam à mesma. */
export const ID_DO_MERCADO = 'mercado';

/** "Para doar" (23/12/2026): os itens apontam para este id. Não há registro de lista: a seção existe sempre. */
export const ID_DA_DOACAO = 'doacao';
/** A entrega é um encargo comum daqui (Matheus, 24/12/2026). */
export const AREA_DA_DOACAO = 'area-comunidade';
export const SUBAREA_DA_DOACAO = 'sub-comunidade-voluntariado';

/** Os planos de viagem (ADR-025, 24/12/2026): a tela é da Arcádia; aqui só moram as linhas, sem registro de lista. */
export const ID_DAS_VIAGENS = 'viagens';

/** Os documentos (ADR-033): a tela é do módulo Documentos; aqui só moram os registros, sem registro de lista. */
export const ID_DOS_DOCUMENTOS = 'documentos';

/** A fatura e o comprovante dos pagamentos (ADR-033, fase 2): a tela é do Cofre; aqui só moram os registros. */
export const ID_DOS_COMPROVANTES = 'comprovantes';

/** A Carreira (ADR-034): a tela é do módulo; aqui só moram os registros. */
export const ID_DA_CARREIRA = 'carreira';
/** O Negócio próprio (ADR-035), do mesmo jeito. */
export const ID_DO_NEGOCIO = 'negocio';
/** As páginas do Meu diário (ADR-036), do mesmo jeito. */
export const ID_DO_DIARIO = 'diario';

export const LIMITES = { titulo: 60, nome: 80, nota: 200, unidade: 20, quantidade: 9999, link: 300, preco: 99_999_999, colar: 100 } as const;

export type CorredorId = 'hortifruti' | 'padaria' | 'carnes' | 'laticinios' | 'mercearia' | 'congelados' | 'bebidas' | 'limpeza' | 'higiene' | 'pet' | 'outros';
export const CORREDORES: ReadonlyArray<{ id: CorredorId; nome: string }> = [
  { id: 'hortifruti', nome: 'Hortifrúti' }, { id: 'padaria', nome: 'Padaria' }, { id: 'carnes', nome: 'Carnes e frios' }, { id: 'laticinios', nome: 'Laticínios' },
  { id: 'mercearia', nome: 'Mercearia' }, { id: 'congelados', nome: 'Congelados' }, { id: 'bebidas', nome: 'Bebidas' }, { id: 'limpeza', nome: 'Limpeza' },
  { id: 'higiene', nome: 'Higiene' }, { id: 'pet', nome: 'Pet' }, { id: 'outros', nome: 'Outros' },
];
export const ehCorredor = (id: unknown): id is CorredorId => CORREDORES.some(corredor => corredor.id === id);

/** `compras` tem dia da compra, quantidade e "os de sempre"; `livre` é só marcar; `mala` é a de viagem (fase 3). */
export type TipoDeLista = 'compras' | 'livre' | 'mala';
export interface Lista {
  id: string; kind: 'lista'; tipo: TipoDeLista; titulo: string;
  /** Agrupa por corredor (só o mercado, na fase 1). */ porCorredor?: true;
  /** A ordem dos corredores no mercado da pessoa; sem ela, a de `CORREDORES`. */ corredores?: CorredorId[];
  /** O encargo "Fazer compras" do dia escolhido. O dia mora no encargo, não aqui. */ tarefaId?: string;
  /** Quando foi a última compra terminada. */ ultimaCompra?: string;
  /** Mala: é um modelo, e não a mala de uma viagem. */ modelo?: true;
  /** Mala de viagem: já é a volta. */ volta?: true;
  cadastro: string;
}
/** O item que um módulo pediu para comprar (fase 2). Na Morada, `id` é o bem da peça; sem ele, é coisa da casa. */
export type ModuloDeOrigem = 'espelho' | 'botica' | 'caldeirao' | 'morada' | 'jardim' | 'boca' | 'bestiario';
/** Módulos sem estoque: a pessoa escreve o que falta, e o nome mora na lista. */
export const pedidoEscrito = (modulo: ModuloDeOrigem) => modulo === 'morada' || modulo === 'jardim' || modulo === 'bestiario';
export interface OrigemDoItem { modulo: ModuloDeOrigem; id?: string }
/** De onde veio o que está separado para doar: o nome é o de lá enquanto existir. */
export interface OrigemDaDoacao { modulo: 'espelho' | 'morada' | 'biblioteca'; id: string }
/** O plano de uma viagem da fila da Arcádia. Valores em centavos. */
export interface PlanoDeViagem { filaId: string; ida?: string; volta?: string; previsto?: number; nota?: string; /** A mala, nas Listas. */ malaId?: string; /** A meta, no Cofre. */ metaId?: string; /** Fora do Brasil; sem valor, a pessoa não disse. */ exterior?: boolean }
export type TipoDeParada = 'transporte' | 'hospedagem' | 'passeio' | 'comida' | 'documento' | 'outro';
/** Uma linha do roteiro. `noCofre` é o lançamento do valor, uma vez só. */
export interface ParadaDaViagem { tipo: TipoDeParada; dia?: string; hora?: string; onde?: string; link?: string; valor?: number; noCofre?: string }
export interface ValidadeDoDocumento { vence: string; /** Quantos dias antes avisar. */ avisar: number }
export type TipoDeDocumento = 'rg' | 'cpf' | 'cnh' | 'eleitor' | 'certidao' | 'passaporte' | 'visto' | 'trabalho' | 'diploma' | 'contrato' | 'seguro' | 'outro';
/** O que valia antes de renovar. */
export interface DocumentoAnterior { id: string; /** O dia da troca. */ trocado: string; numero?: string; emissao?: string; vence?: string; arquivos?: string[] }
/** O resto do documento; tudo opcional. `arquivos` são endereços do espaço privado, nunca o conteúdo. */
export interface FichaDoDocumento {
  tipo?: TipoDeDocumento; numero?: string; orgao?: string; emissao?: string; arquivos?: string[]; anteriores?: DocumentoAnterior[];
  /** De outra pessoa: o id no Laços e o nome escrito no dia. Sem os dois, é da própria pessoa. */ pessoaId?: string; dono?: string;
}
/** O pagamento de que são os arquivos. `dia` é o vencimento ou, no avulso, o dia do lançamento. */
export interface ComprovanteDoPagamento { dia: string; itemId?: string; periodo?: string; entrada?: true; faturas?: string[]; comprovantes?: string[] }
/** Um cargo que já passou. `de` e `ate` são "2019" ou "2019-03". `oficioId`: foi uma mudança dentro de um trabalho do Ofício. */
export interface CargoPassado { tipo: 'cargo'; empresa?: string; de?: string; ate?: string; oficioId?: string }
/** O que a pessoa fez de importante num trabalho. `em`: o id do cargo daqui ou `oficio:<id>`. */
export interface FeitoNoTrabalho { tipo: 'feito'; em: string; texto: string; quando?: string }
export interface PassoDaMeta { id: string; texto: string; feito?: string; /** O encargo, quando virou um. */ tarefaId?: string }
/** `negocio`: aparece no Negócio próprio, e não na Carreira. */
export interface MetaDeCarreira { tipo: 'meta'; negocio?: true; porque?: string; ate?: string; passos?: PassoDaMeta[]; fim?: { dia: string; como: 'cumpri' | 'soltei' } }
export type EtapaDaVaga = 'quero' | 'enviada' | 'conversa' | 'proposta' | 'aceita' | 'nao' | 'desisti';
export interface EncontroDaVaga { id: string; nome: string; dia: string; hora?: string; nota?: string; tarefaId?: string }
/** `mudou`: o dia em que entrou na etapa de agora. */
export interface Vaga { tipo: 'vaga'; etapa: EtapaDaVaga; mudou: string; empresa?: string; link?: string; salario?: string; contatoId?: string; sobre?: string; encontros?: EncontroDaVaga[] }
/** Só o nome é pedido. `pessoaId` é alguém do Laços; `falar`, o jeito de chamar. */
export interface ContatoDeTrabalho { tipo: 'contato'; pessoaId?: string; empresa?: string; papel?: string; falar?: string; ultima?: string }
/** O que a pessoa escreve no currículo; o resto é lido na hora. `fora`: os ids que ela tirou. */
export interface CurriculoGuardado { tipo: 'curriculo'; objetivo?: string; contato?: string; resumo?: string; habilidades?: string; fora?: string[] }
/** Um trabalho do portfólio. `de`: de onde foi trazido; o texto daqui é da pessoa e não muda o original. */
export interface TrabalhoDoPortfolio { tipo: 'trabalho'; texto?: string; link?: string; quando?: string; de?: { modulo: 'obra' | 'atelie'; id: string } }
export type RegistroDaCarreira = CargoPassado | FeitoNoTrabalho | MetaDeCarreira | Vaga | ContatoDeTrabalho | CurriculoGuardado | TrabalhoDoPortfolio;
// Negócio próprio (ADR-035). Dinheiro em centavos; o nome de cada coisa é o do item, e `nota` é só da pessoa.
export interface DadosDoNegocio { tipo: 'dados'; faz?: string; contato?: string }
export interface ServicoDoNegocio { tipo: 'servico'; preco?: number; /** "hora", "peça". */ por?: string; sobre?: string; parado?: true }
export interface ClienteDoNegocio { tipo: 'cliente'; pessoaId?: string; falar?: string }
export type EtapaDoTrabalho = 'proposta' | 'enviada' | 'andamento' | 'entregue' | 'nao';
/** O preço fica como foi combinado: mudar o serviço depois não muda a linha. */
export interface LinhaDoTrabalho { id: string; texto: string; quantidade: number; valor: number; servicoId?: string }
export interface RecebidoDoTrabalho { id: string; valor: number; dia: string; /** O lançamento do Cofre, quando foi para lá. */ lancamentoId?: string }
/** `mudou`: o dia em que entrou na etapa de agora. `para`: o nome de um cliente que foi apagado. */
export interface TrabalhoDoNegocio { tipo: 'trabalho'; etapa: EtapaDoTrabalho; mudou: string; clienteId?: string; para?: string; validade?: string; entrega?: string; texto?: string; linhas?: LinhaDoTrabalho[]; recebidos?: RecebidoDoTrabalho[]; tarefaId?: string }
export type RegistroDoNegocio = DadosDoNegocio | ServicoDoNegocio | ClienteDoNegocio | TrabalhoDoNegocio;
/** Uma página do diário. Sem `titulo`, o nome do item é o começo do texto. `criada`: o instante, só para a ordem dentro do dia. */
export interface PaginaDoDiario { dia: string; titulo?: string; texto: string; criada: string }
export interface ItemDeLista {
  id: string; kind: 'item'; paiId: string; nome: string;
  quantidade?: number; unidade?: string; corredor?: CorredorId; nota?: string;
  marcado?: true;
  /** Marcado, mas trouxe menos do que queria: quanto trouxe. */ trouxe?: number;
  /** De que módulo veio: o nome e o estoque são de lá. */ origem?: OrigemDoItem;
  /** O item da lista livre que virou encargo. */ tarefaId?: string;
  /** Na volta da viagem: não foi na mala. */ ficou?: true;
  /** Só em "Para doar": a peça, o bem ou o livro separado. */ doar?: OrigemDaDoacao;
  /** Só em "Para doar": o dia em que foi entregue e, se a pessoa disser, para quem ou onde. `tarefaId` é o encargo da entrega. */ entregue?: { dia: string; para?: string; tarefaId?: string };
  /** Só nas viagens: o plano ou uma linha do roteiro. */ viagem?: PlanoDeViagem; parada?: ParadaDaViagem;
  /** Só nos documentos: a validade (sem ela, não vence) e o resto. */ documento?: ValidadeDoDocumento; ficha?: FichaDoDocumento;
  /** Só na fatura e no comprovante de um pagamento do Cofre. */ comprovante?: ComprovanteDoPagamento;
  /** Só na Carreira. */ carreira?: RegistroDaCarreira;
  /** Só no Negócio próprio. */ negocio?: RegistroDoNegocio;
  /** Só no Meu diário. */ pagina?: PaginaDoDiario;
  cadastro: string;
}
/** O que já foi comprado numa lista (para "os de sempre") e o corredor que a pessoa escolheu para ele. */
export interface DeSempre { id: string; kind: 'sempre'; paiId: string; nome: string; corredor?: CorredorId; vezes: number; ultima?: string }

export type Querer = 'muito' | 'medio' | 'um-dia';
export const QUERERES: ReadonlyArray<{ id: Querer; nome: string }> = [{ id: 'muito', nome: 'Muito' }, { id: 'medio', nome: 'Médio' }, { id: 'um-dia', nome: 'Um dia' }];
export type SaidaDoDesejo = 'comprei' | 'ganhei' | 'desisti';
export const SAIDAS: ReadonlyArray<{ id: SaidaDoDesejo; acao: string; nome: string }> = [
  { id: 'comprei', acao: 'Comprei', nome: 'Comprado' }, { id: 'ganhei', acao: 'Ganhei', nome: 'Ganhado' }, { id: 'desisti', acao: 'Não quero mais', nome: 'Não quis mais' },
];
export interface Desejo {
  id: string; kind: 'desejo'; nome: string; querer: Querer;
  link?: string; /** Em centavos. */ preco?: number; nota?: string;
  /** A meta do Cofre criada por "Juntar para isso". O dinheiro guardado mora lá. */ metaId?: string;
  saida?: { como: SaidaDoDesejo; dia: string }; cadastro: string;
}
export type SentidoDoEmprestimo = 'emprestei' | 'peguei';
/** O que foi emprestado (fase 3): `emprestei` está com o outro; `peguei` é do outro. */
export interface Emprestado {
  id: string; kind: 'emprestado'; nome: string; sentido: SentidoDoEmprestimo;
  /** Alguém do Laços. */ pessoaId?: string; /** O nome escrito ou o que a pessoa do Laços tinha no dia. */ quem: string;
  desde: string; /** O dia combinado da devolução. */ ate?: string; nota?: string;
  /** O dia em que voltou. */ devolvido?: string; cadastro: string;
}
export type RegistroDasListas = Lista | ItemDeLista | DeSempre | Desejo | Emprestado;

export const MERCADO_PADRAO: Omit<Lista, 'cadastro'> = { id: ID_DO_MERCADO, kind: 'lista', tipo: 'compras', titulo: 'Mercado', porCorredor: true };
export const MODELOS_DE_LISTA: ReadonlyArray<{ id: string; titulo: string; tipo: TipoDeLista; dica: string }> = [
  { id: 'farmacia', titulo: 'Farmácia', tipo: 'compras', dica: 'Lista de compras' },
  { id: 'pet', titulo: 'Pet', tipo: 'compras', dica: 'Lista de compras' },
  { id: 'construcao', titulo: 'Material de construção', tipo: 'compras', dica: 'Lista de compras' },
  { id: 'compras', titulo: '', tipo: 'compras', dica: 'Com dia da compra' },
  { id: 'livre', titulo: '', tipo: 'livre', dica: 'Só marcar' },
];

export const listasDe = (registros: readonly RegistroDasListas[]) => registros.filter((item): item is Lista => item.kind === 'lista');
export const desejosDe = (registros: readonly RegistroDasListas[]) => registros.filter((item): item is Desejo => item.kind === 'desejo');
export const itensDaLista = (registros: readonly RegistroDasListas[], listaId: string) => registros.filter((item): item is ItemDeLista => item.kind === 'item' && item.paiId === listaId);
/** A lista pelo id. O mercado existe sempre, mesmo antes do primeiro item. */
export const listaPorId = (registros: readonly RegistroDasListas[], id: string): Lista | undefined =>
  listasDe(registros).find(lista => lista.id === id) ?? (id === ID_DO_MERCADO ? { ...MERCADO_PADRAO, cadastro: '' } : undefined);
