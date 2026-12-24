/**
 * Módulo Listas, fase 1 (ADR-028): mercado, outras listas de compras, lista livre e desejos, tudo em `listasItens`.
 *
 * Pontos (Matheus, 22/12/2026): as listas não pagam nada. Só paga o encargo "Fazer compras", um encargo comum criado quando a
 * pessoa escolhe o dia na lista e concluído por `completeTask`, como qualquer outro. Ele é um só na lista e nos Ciclos.
 * Em 24/12/2026 ele aprovou o segundo: entregar uma doação, também um encargo comum, um por dia e lugar.
 */
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ehDeComer } from '@/lib/alimentacao/em-casa';
import type { ItemDoCofre, Lancamento as LancamentoDoCofre } from '@/lib/cofre/tipos';
import { pessoasDe } from '@/lib/lacos/tipos';
import { descricaoDaCompra, metaDoDesejo } from '@/lib/listas/cofre';
import { aindaParaDoar, idDaDoacao, idDaDoacaoDe, nomeDeOrigem, separadoPara, tituloDaEntrega } from '@/lib/listas/doacoes';
import { conferirDocumento, type EntradaDeDocumentoPessoal } from '@/lib/listas/documentos';
import { SENTIDOS } from '@/lib/listas/emprestados';
import { idDoItemPronto, itensDoModelo, modelosDeMala } from '@/lib/listas/mala';
import { formaDe } from '@/lib/botica/itens';
import { chaveDoNome } from '@/lib/listas/corredores';
import { corredorDaOrigem, entraNosDeSempre, idDoPedido, itensComPedidos, nomeNaOrigem, nomeVemDaOrigem, pedidoDe, type FontesDasListas } from '@/lib/listas/origens';
import { corredorDe, diaDaCompra, idDeSempre, lerItens, podeTrazerParte } from '@/lib/listas/regras';
import {
  AREA_DA_DOACAO, AREA_DAS_COMPRAS, ID_DA_DOACAO, ID_DO_MERCADO, ID_DOS_DOCUMENTOS, LIMITES, MERCADO_PADRAO, MODULO_DAS_LISTAS, QUERERES, SAIDAS, SUBAREA_DA_DOACAO, SUBAREA_DAS_COMPRAS, ehCorredor, itensDaLista, pedidoEscrito, listaPorId,
  type CorredorId, type DeSempre, type Desejo, type Emprestado, type ItemDeLista, type Lista, type OrigemDaDoacao, type OrigemDoItem, type Querer, type RegistroDasListas, type SaidaDoDesejo, type SentidoDoEmprestimo, type TipoDeLista,
} from '@/lib/listas/tipos';
import { linkValido } from '@/lib/morada/ficha';
import { diaDoEncargo } from '@/lib/temporal/dia-do-encargo';
import type { Task } from '@/types';
import type { StoreGet, StoreSet } from './types';

export interface EntradaDeItemDaLista { nome: string; quantidade?: number | null; unidade?: string; corredor?: CorredorId; nota?: string }
export interface EntradaDeDesejo { nome: string; querer: Querer; link?: string; preco?: number | null; nota?: string }
export interface EntradaDeEmprestado { sentido: SentidoDoEmprestimo; nome: string; pessoaId?: string; quem?: string; desde: string; ate?: string; nota?: string }
export interface CompraTerminada {
  comprados: number; faltaram: Array<{ id: string; nome: string }>; pontos: number; /** Concluiu agora o encargo do dia. */ concluiu: boolean;
  /** Itens contáveis da Botica que vieram: a tela oferece somar ao estoque de lá. */ daBotica: Array<{ itemId: string; nome: string }>;
  /** Comida e bebida que vieram: a tela oferece anotar a validade ("Em casa", no Caldeirão). */ deComer: Array<{ id: string; nome: string; quantidade?: number; unidade?: string }>;
}

const hoje = () => dailyDateKey(new Date());
const texto = (valor: string | undefined, limite: number) => valor?.replace(/\s+/g, ' ').trim().slice(0, limite) || undefined;
const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;
const chaveValida = (dia: string) => /^\d{4}-\d{2}-\d{2}$/.test(dia) && !Number.isNaN(Date.parse(`${dia}T12:00:00Z`));

export function createListasSlice(set: StoreSet, get: StoreGet) {
  const guardar = (...novos: RegistroDasListas[]) => set(state => ({ listasItens: [...state.listasItens, ...novos] }));
  const trocar = (novo: RegistroDasListas) => set(state => ({ listasItens: state.listasItens.map(outro => outro.id === novo.id ? novo : outro) }));
  const tirar = (fora: (item: RegistroDasListas) => boolean) => set(state => ({ listasItens: state.listasItens.filter(item => !fora(item)) }));
  const achar = <T extends RegistroDasListas>(id: string, kind: T['kind'], erro: string): T => {
    const achado = get().listasItens.find((item): item is T => item.id === id && item.kind === kind);
    if (!achado) throw new Error(erro);
    return achado;
  };
  /** A lista gravada; o mercado é criado aqui no primeiro uso. */
  const listaGravada = (id: string): Lista => {
    const lista = listaPorId(get().listasItens, id);
    if (!lista) throw new Error('Lista não encontrada.');
    if (lista.cadastro) return lista;
    const mercado: Lista = { ...MERCADO_PADRAO, cadastro: hoje() };
    guardar(mercado);
    return mercado;
  };
  const fontes = (): FontesDasListas => ({ espelhoItens: get().espelhoItens, botica: get().boticaSettings(), pantryFoods: get().pantryFoods, moradaItens: get().moradaItens });
  const itensDe = (listaId: string) => itensComPedidos(get().listasItens, listaId, fontes());
  /** O item gravado. O pedido do Espelho é só a marca de lá até a pessoa marcar ou ajustar; aí ele é gravado. */
  const item = (id: string): ItemDeLista => {
    const gravado = get().listasItens.find((outro): outro is ItemDeLista => outro.id === id && outro.kind === 'item');
    if (gravado) return gravado;
    const pedido = itensDe(ID_DO_MERCADO).find(outro => outro.id === id);
    if (!pedido) throw new Error('Item não encontrado.');
    const novo = { ...pedido, cadastro: hoje() };
    listaGravada(ID_DO_MERCADO);
    guardar(novo);
    return novo;
  };
  /** Guarda a escolha de corredor ou soma uma compra em "os de sempre". */
  const lembrar = (listaId: string, nome: string, mudanca: { corredor?: CorredorId; comprou?: string }) => {
    const id = idDeSempre(listaId, nome), atual = get().listasItens.find((outro): outro is DeSempre => outro.kind === 'sempre' && outro.id === id);
    const novo = limpo<DeSempre>({
      id, kind: 'sempre', paiId: listaId, nome, corredor: mudanca.corredor ?? atual?.corredor,
      vezes: (atual?.vezes ?? 0) + (mudanca.comprou ? 1 : 0), ultima: mudanca.comprou ?? atual?.ultima,
    });
    if (atual) trocar(novo); else guardar(novo);
  };
  const semMarca = (atual: ItemDeLista): ItemDeLista => limpo({ ...atual, marcado: undefined, trouxe: undefined });
  const feito = (atual: ItemDeLista) => !!atual.marcado || !!get().tasks.find(task => task.id === atual.tarefaId)?.isCompleted;
  const validarDesejo = (entrada: EntradaDeDesejo) => {
    const nome = texto(entrada.nome, LIMITES.nome), digitado = entrada.link?.trim();
    if (!nome) throw new Error('Diga o que você quer.');
    if (!QUERERES.some(opcao => opcao.id === entrada.querer)) throw new Error('Diga o quanto quer.');
    const link = digitado ? linkValido(digitado) : undefined;
    if (digitado && !link) throw new Error('O link precisa começar com http ou https e ter um endereço completo.');
    const preco = entrada.preco ?? undefined;
    if (preco !== undefined && !(Number.isInteger(preco) && preco > 0 && preco <= LIMITES.preco)) throw new Error('Informe um preço válido.');
    return { nome, querer: entrada.querer, link: link ?? undefined, preco, nota: texto(entrada.nota, LIMITES.nota) };
  };
  const modeloDeMala = (id: string) => {
    const modelo = modelosDeMala(get().listasItens).find(outro => outro.id === id);
    if (!modelo) throw new Error('Modelo não encontrado.');
    return modelo;
  };
  const emprestado = (id: string) => achar<Emprestado>(id, 'emprestado', 'Emprestado não encontrado.');
  const validarEmprestado = (entrada: EntradaDeEmprestado) => {
    const nome = texto(entrada.nome, LIMITES.nome), pessoa = entrada.pessoaId ? pessoasDe(get().lacosItens).find(outra => outra.id === entrada.pessoaId) : undefined;
    if (!nome) throw new Error('Diga o que é.');
    if (!SENTIDOS.some(opcao => opcao.id === entrada.sentido)) throw new Error('Diga quem emprestou.');
    const quem = pessoa ? pessoa.apelido : texto(entrada.quem, LIMITES.nome);
    if (!quem) throw new Error('Diga com quem é.');
    if (!chaveValida(entrada.desde) || entrada.desde > hoje()) throw new Error('O começo é hoje ou um dia que já passou.');
    if (entrada.ate && (!chaveValida(entrada.ate) || entrada.ate < entrada.desde)) throw new Error('A devolução não pode ser antes do começo.');
    return { nome, sentido: entrada.sentido, pessoaId: pessoa?.id, quem, desde: entrada.desde, ate: entrada.ate || undefined, nota: texto(entrada.nota, LIMITES.nota) };
  };

  return {
    listasItens: [] as RegistroDasListas[],

    // ── listas ────────────────────────────────────────────────────────────────────────────────────
    criarListaPessoal: (entrada: { titulo: string; tipo: TipoDeLista }): Lista => {
      const titulo = texto(entrada.titulo, LIMITES.titulo);
      if (!titulo) throw new Error('Dê um nome à lista.');
      if (entrada.tipo !== 'compras' && entrada.tipo !== 'livre') throw new Error('Escolha o tipo da lista.');
      const nova: Lista = { id: crypto.randomUUID(), kind: 'lista', tipo: entrada.tipo, titulo, cadastro: hoje() };
      guardar(nova);
      return nova;
    },
    renomearListaPessoal: (id: string, nome: string) => {
      const titulo = texto(nome, LIMITES.titulo);
      if (id === ID_DO_MERCADO) throw new Error('O mercado não muda de nome.');
      if (!titulo) throw new Error('Dê um nome à lista.');
      trocar({ ...achar<Lista>(id, 'lista', 'Lista não encontrada.'), titulo });
    },
    /** Tira a lista com os itens. O encargo da compra ainda aberto sai junto; o já feito e os pontos dele ficam. */
    removerListaPessoal: (id: string) => {
      if (id === ID_DO_MERCADO) throw new Error('O mercado não pode ser tirado.');
      const lista = achar<Lista>(id, 'lista', 'Lista não encontrada.'), compra = diaDaCompra(lista, get().tasks);
      if (compra && !compra.feito) get().deleteTask(compra.tarefaId);
      tirar(outro => outro.id === id || ((outro.kind === 'item' || outro.kind === 'sempre') && outro.paiId === id));
    },
    ordenarCorredores: (listaId: string, ordem: readonly CorredorId[]) => {
      trocar({ ...listaGravada(listaId), corredores: [...new Set(ordem.filter(ehCorredor))] });
    },

    // ── itens ─────────────────────────────────────────────────────────────────────────────────────
    /** Uma linha por item ("2 leite", "1 kg de tomate"). O que já está na lista não entra de novo. */
    addItensNaLista: (listaId: string, digitado: string): { novos: ItemDeLista[]; repetidos: string[] } => {
      const lidos = lerItens(digitado);
      if (!lidos.length) throw new Error('Escreva o que falta.');
      const lista = listaGravada(listaId), registros = get().listasItens;
      const presentes = new Set(itensDe(listaId).map(outro => chaveDoNome(outro.nome)));
      const novos: ItemDeLista[] = [], repetidos: string[] = [];
      for (const lido of lidos) {
        const chave = chaveDoNome(lido.nome) || lido.nome;
        if (presentes.has(chave)) { repetidos.push(lido.nome); continue; }
        presentes.add(chave);
        novos.push(limpo<ItemDeLista>({
          id: crypto.randomUUID(), kind: 'item', paiId: listaId, nome: lido.nome, quantidade: lido.quantidade, unidade: lido.unidade,
          corredor: lista.porCorredor ? corredorDe(registros, listaId, lido.nome) : undefined, cadastro: hoje(),
        }));
      }
      if (novos.length) guardar(...novos);
      return { novos, repetidos };
    },
    updateItemDaLista: (id: string, entrada: EntradaDeItemDaLista) => {
      const atual = item(id), nome = nomeVemDaOrigem(fontes(), atual) ? nomeNaOrigem(fontes(), atual.origem!) : texto(entrada.nome, LIMITES.nome), quantidade = entrada.quantidade ?? undefined;
      if (!nome) throw new Error('Dê um nome ao item.');
      if (quantidade !== undefined && !(quantidade > 0 && quantidade <= LIMITES.quantidade)) throw new Error('Informe uma quantidade válida.');
      const corredor = ehCorredor(entrada.corredor) ? entrada.corredor : atual.corredor;
      const novo = limpo<ItemDeLista>({
        ...atual, nome, quantidade, unidade: quantidade === undefined ? undefined : texto(entrada.unidade, LIMITES.unidade), corredor, nota: texto(entrada.nota, LIMITES.nota),
        trouxe: quantidade === atual.quantidade ? atual.trouxe : undefined,
      });
      trocar(novo);
      if (corredor && corredor !== atual.corredor && entraNosDeSempre(atual)) lembrar(atual.paiId, nome, { corredor });
    },
    marcarItemDaLista: (id: string, marcado: boolean) => {
      const atual = item(id);
      if (atual.tarefaId && get().tasks.some(task => task.id === atual.tarefaId)) throw new Error('Este item virou encargo; conclua por lá.');
      trocar(marcado ? { ...atual, marcado: true } : semMarca(atual));
    },
    /** "Trouxe 1 de 2": o resto continua na lista quando a compra terminar. */
    quantoTrouxe: (id: string, quanto: number) => {
      const atual = item(id);
      if (!atual.marcado || !podeTrazerParte(atual)) throw new Error('Este item não tem quantidade para dividir.');
      if (!Number.isInteger(quanto) || quanto < 1 || quanto > atual.quantidade!) throw new Error('Informe uma quantidade válida.');
      trocar(limpo({ ...atual, trouxe: quanto === atual.quantidade ? undefined : quanto }));
    },
    removerItemDaLista: (id: string) => {
      const { origem } = item(id);
      if (origem?.modulo === 'espelho') get().porNaListaDeCompras(origem.id!, false);
      tirar(outro => outro.id === id);
    },
    /**
     * "Pôr na lista" num módulo (fase 2): o pedido entra no mercado apontando para o item de lá. Na Morada, no Jardim e no Bestiário, a pessoa escreve a peça ou
     * o produto. Se o mesmo nome já estava na lista, escrito à mão, ele passa a apontar para o módulo, sem repetir.
     */
    pedirNaLista: (origem: OrigemDoItem, digitado?: string): { jaEstava: boolean } => {
      const { modulo, id } = origem, escrito = pedidoEscrito(modulo);
      if (modulo === 'morada' && id && !get().moradaItens.some(outro => outro.kind === 'bem' && outro.id === id)) throw new Error('Bem não encontrado.');
      const nome = escrito ? texto(digitado, LIMITES.nome) : nomeNaOrigem(fontes(), origem);
      if (!nome) throw new Error(escrito ? 'Escreva o que falta.' : 'Item não encontrado.');
      if (!escrito && pedidoDe(get().listasItens, fontes(), origem)) return { jaEstava: true };
      if (modulo === 'espelho') { get().porNaListaDeCompras(id!, true); return { jaEstava: false }; }
      listaGravada(ID_DO_MERCADO);
      const guardado: OrigemDoItem = id ? { modulo, id } : { modulo }, chave = chaveDoNome(nome);
      const iguais = itensDaLista(get().listasItens, ID_DO_MERCADO).filter(outro => chaveDoNome(outro.nome) === chave);
      if (escrito && iguais.some(outro => outro.origem?.modulo === modulo && outro.origem.id === id)) return { jaEstava: true };
      const aMao = iguais.find(outro => !outro.origem);
      if (aMao) { trocar({ ...aMao, origem: guardado }); return { jaEstava: true }; }
      guardar({
        id: escrito ? crypto.randomUUID() : idDoPedido(guardado), kind: 'item', paiId: ID_DO_MERCADO, nome,
        corredor: corredorDaOrigem(get().listasItens, guardado, nome), origem: guardado, cadastro: hoje(),
      });
      return { jaEstava: false };
    },
    limparMarcados: (listaId: string) => tirar(outro => outro.kind === 'item' && outro.paiId === listaId && feito(outro)),
    desmarcarTudo: (listaId: string) => set(state => ({
      listasItens: state.listasItens.map(outro => outro.kind === 'item' && outro.paiId === listaId && outro.marcado ? semMarca(outro) : outro),
    })),
    /** Um item da lista livre que precisa de dia vira um encargo comum. A lista só mostra se ele foi feito. */
    itemViraEncargo: (id: string, dia?: string | null): Task => {
      const atual = item(id);
      if (listaPorId(get().listasItens, atual.paiId)?.tipo !== 'livre') throw new Error('Só os itens da lista livre viram encargo.');
      if (atual.tarefaId && get().tasks.some(task => task.id === atual.tarefaId)) throw new Error('Este item já virou encargo.');
      if (dia && (!chaveValida(dia) || dia < hoje())) throw new Error('Escolha hoje ou um dia que ainda vem.');
      const tarefa = get().addTask({ title: atual.nome, ...(dia ? { dueDate: dia } : {}), ...(atual.nota ? { description: atual.nota } : {}) });
      trocar({ ...semMarca(atual), tarefaId: tarefa.id });
      return tarefa;
    },

    // ── os de sempre ──────────────────────────────────────────────────────────────────────────────
    voltarOsDeSempre: (listaId: string, ids: readonly string[]): number => {
      const nomes = [...new Set(ids)].flatMap(id => get().listasItens.find((outro): outro is DeSempre => outro.kind === 'sempre' && outro.paiId === listaId && outro.id === id)?.nome ?? []);
      const lista = listaGravada(listaId), registros = get().listasItens, presentes = new Set(itensDe(listaId).map(outro => chaveDoNome(outro.nome)));
      const novos = nomes.filter(nome => !presentes.has(chaveDoNome(nome))).map(nome => limpo<ItemDeLista>({
        id: crypto.randomUUID(), kind: 'item', paiId: listaId, nome, corredor: lista.porCorredor ? corredorDe(registros, listaId, nome) : undefined, cadastro: hoje(),
      }));
      if (novos.length) guardar(...novos);
      return novos.length;
    },
    esquecerDeSempre: (id: string) => tirar(outro => outro.kind === 'sempre' && outro.id === id),

    // ── o dia da compra ───────────────────────────────────────────────────────────────────────────
    /** Cria, muda ou (com `null`) tira o encargo "Fazer compras" da lista. Um aberto por lista. */
    escolherDiaDaCompra: (listaId: string, dia: string | null) => {
      const lista = listaGravada(listaId), compra = diaDaCompra(lista, get().tasks), aberta = compra && !compra.feito ? compra : null;
      if (lista.tipo !== 'compras') throw new Error('Só as listas de compras têm dia.');
      if (dia === null) {
        if (aberta) get().deleteTask(aberta.tarefaId);
        trocar(limpo({ ...lista, tarefaId: undefined }));
        return;
      }
      if (!chaveValida(dia) || dia < hoje()) throw new Error('Escolha hoje ou um dia que ainda vem.');
      if (aberta) { get().updateTask(aberta.tarefaId, { dueDate: dia, dueScope: null }); return; }
      const tarefa = get().addTask({ title: `Fazer compras · ${lista.titulo}`, dueDate: dia, areaId: AREA_DAS_COMPRAS, subareaId: SUBAREA_DAS_COMPRAS, elementId: 'terra' });
      get().updateTask(tarefa.id, { sourceModule: MODULO_DAS_LISTAS, sourceRefId: listaId });
      trocar({ ...lista, tarefaId: tarefa.id });
    },
    /**
     * "Terminei as compras": o que veio sai e entra em "os de sempre"; o que faltou fica, sem cobrança. Ter ido conta: o encargo
     * aberto é concluído mesmo faltando item. Sem encargo aberto (nenhum dia escolhido, ou já concluído nos Ciclos), não paga nada.
     */
    terminarCompras: (listaId: string): CompraTerminada => {
      const lista = listaGravada(listaId), itens = itensDe(listaId), comprados = itens.filter(outro => outro.marcado);
      if (lista.tipo !== 'compras') throw new Error('Esta lista não é de compras.');
      if (!comprados.length) throw new Error('Marque ao menos um item que você trouxe.');
      const dia = hoje(), compra = diaDaCompra(lista, get().tasks);
      for (const comprado of comprados) if (entraNosDeSempre(comprado)) lembrar(listaId, comprado.nome, { comprou: dia });
      // O estoque é do módulo: aqui só sai o pedido. No Espelho, a marca sai quando veio tudo; abrir o pote continua sendo gesto de lá.
      const daBotica = comprados.flatMap(({ origem }) => {
        const remedio = origem?.modulo === 'botica' ? fontes().botica.itens.find(outro => outro.id === origem.id && !outro.arquivado) : undefined;
        return remedio && formaDe(remedio.forma).contavel ? [{ itemId: remedio.id, nome: remedio.nome }] : [];
      });
      const deComer = comprados.filter(ehDeComer).map(({ id, nome, quantidade, trouxe, unidade }) => ({ id, nome, ...(quantidade ? { quantidade: trouxe ?? quantidade } : {}), ...(quantidade && unidade ? { unidade } : {}) }));
      for (const { origem, trouxe, quantidade } of comprados) {
        if (origem?.modulo === 'espelho' && !(trouxe && quantidade && trouxe < quantidade)) get().porNaListaDeCompras(origem.id!, false);
      }
      const ids = new Set(comprados.map(outro => outro.id));
      set(state => ({
        listasItens: state.listasItens.flatMap((outro): RegistroDasListas[] => {
          if (outro.kind === 'lista' && outro.id === listaId) return [limpo<Lista>({ ...outro, tarefaId: undefined, ultimaCompra: dia })];
          if (outro.kind !== 'item' || !ids.has(outro.id)) return [outro];
          return outro.trouxe && outro.quantidade && outro.trouxe < outro.quantidade ? [{ ...semMarca(outro), quantidade: outro.quantidade - outro.trouxe }] : [];
        }),
      }));
      const concluiu = !!compra && !compra.feito, pontos = concluiu ? get().completeTask(compra.tarefaId) : 0;
      return { comprados: comprados.length, faltaram: itensDe(listaId).map(outro => ({ id: outro.id, nome: outro.nome })), pontos, concluiu, daBotica, deComer };
    },

    // ── desejos ───────────────────────────────────────────────────────────────────────────────────
    addDesejoDaLista: (entrada: EntradaDeDesejo): Desejo => {
      const novo = limpo<Desejo>({ id: crypto.randomUUID(), kind: 'desejo', ...validarDesejo(entrada), cadastro: hoje() });
      guardar(novo);
      return novo;
    },
    updateDesejoDaLista: (id: string, entrada: EntradaDeDesejo) => {
      const antes = achar<Desejo>(id, 'desejo', 'Desejo não encontrado.'), novo = limpo<Desejo>({ ...antes, ...validarDesejo(entrada) });
      trocar(novo);
      // A meta acompanha o nome e o preço enquanto forem os do desejo; o que a pessoa mudou no Cofre fica como ela deixou.
      const meta = metaDoDesejo(novo, get().cofreItens);
      if (!meta) return;
      const nome = meta.nome === antes.nome ? novo.nome : meta.nome, valor = meta.valor === antes.preco && novo.preco ? novo.preco : meta.valor;
      if (nome !== meta.nome || valor !== meta.valor) get().updateItemDoCofre(meta.id, { ...meta, nome, valor });
    },
    /** "Comprei", "Ganhei" ou "Não quero mais": sai da lista e fica no histórico. Nenhum paga. */
    encerrarDesejoDaLista: (id: string, como: SaidaDoDesejo) => {
      if (!SAIDAS.some(saida => saida.id === como)) throw new Error('Diga o que aconteceu.');
      trocar({ ...achar<Desejo>(id, 'desejo', 'Desejo não encontrado.'), saida: { como, dia: hoje() } });
    },
    reabrirDesejoDaLista: (id: string) => { trocar(limpo<Desejo>({ ...achar<Desejo>(id, 'desejo', 'Desejo não encontrado.'), saida: undefined })); },
    removerDesejoDaLista: (id: string) => { achar<Desejo>(id, 'desejo', 'Desejo não encontrado.'); tirar(outro => outro.id === id); },

    // ── mala de viagem (fase 3): nada paga ────────────────────────────────────────────────────────
    /** "Fazer a mala": uma cópia do modelo, que não muda. Sem nome, a viagem leva o do modelo. */
    fazerMala: (modeloId: string, titulo?: string): Lista => {
      const modelo = modeloDeMala(modeloId), mala: Lista = { id: crypto.randomUUID(), kind: 'lista', tipo: 'mala', titulo: texto(titulo, LIMITES.titulo) ?? modelo.titulo, cadastro: hoje() };
      guardar(mala, ...itensDoModelo(get().listasItens, modeloId).map(item => limpo<ItemDeLista>({ id: crypto.randomUUID(), kind: 'item', paiId: mala.id, ...item, cadastro: hoje() })));
      return mala;
    },
    /** Grava o modelo pronto na primeira vez que a pessoa vai mexer nele. Tirar a lista dele traz o original de volta. */
    ajustarModeloDeMala: (modeloId: string): Lista => {
      const { titulo, gravado } = modeloDeMala(modeloId);
      if (gravado) return achar<Lista>(modeloId, 'lista', 'Modelo não encontrado.');
      const modelo: Lista = { id: modeloId, kind: 'lista', tipo: 'mala', titulo, modelo: true, cadastro: hoje() };
      guardar(modelo, ...itensDoModelo(get().listasItens, modeloId).map(item => limpo<ItemDeLista>({ id: idDoItemPronto(modeloId, item.nome), kind: 'item', paiId: modeloId, ...item, cadastro: hoje() })));
      return modelo;
    },
    criarModeloDeMala: (nome: string): Lista => {
      const titulo = texto(nome, LIMITES.titulo);
      if (!titulo) throw new Error('Dê um nome ao modelo.');
      const modelo: Lista = { id: crypto.randomUUID(), kind: 'lista', tipo: 'mala', titulo, modelo: true, cadastro: hoje() };
      guardar(modelo);
      return modelo;
    },
    /** Na volta, a mesma lista desmarcada, só com o que foi. Voltar para a ida traz tudo, com o que foi marcado. */
    virarMala: (id: string, volta: boolean) => {
      const mala = achar<Lista>(id, 'lista', 'Mala não encontrada.');
      if (mala.tipo !== 'mala' || mala.modelo) throw new Error('Esta lista não é a mala de uma viagem.');
      if (!!mala.volta === volta) return;
      if (volta && !itensDaLista(get().listasItens, id).some(outro => outro.marcado)) throw new Error('Marque o que foi na mala.');
      set(state => ({ listasItens: state.listasItens.map((outro): RegistroDasListas => outro.id === id ? limpo<Lista>({ ...mala, volta: volta || undefined })
        : outro.kind !== 'item' || outro.paiId !== id ? outro
          : limpo<ItemDeLista>({ ...outro, marcado: volta || outro.ficou ? undefined : true, ficou: volta && !outro.marcado ? true : undefined })) }));
    },

    // ── emprestados (fase 3): só registro, nada paga ──────────────────────────────────────────────
    addEmprestado: (entrada: EntradaDeEmprestado): Emprestado => {
      const novo = limpo<Emprestado>({ id: crypto.randomUUID(), kind: 'emprestado', ...validarEmprestado(entrada), cadastro: hoje() });
      guardar(novo);
      return novo;
    },
    updateEmprestado: (id: string, entrada: EntradaDeEmprestado) => { trocar(limpo<Emprestado>({ ...emprestado(id), ...validarEmprestado(entrada) })); },
    /** Voltou, ou ainda não. Fica no histórico. */
    marcarDevolvido: (id: string, devolvido: boolean) => { trocar(limpo<Emprestado>({ ...emprestado(id), devolvido: devolvido ? hoje() : undefined })); },
    removerEmprestado: (id: string) => { emprestado(id); tirar(outro => outro.id === id); },

    // ── para doar: separar e entregar, só registro, nada paga ─────────────────────────────────────
    /** A peça continua no armário, o bem na casa e o livro na estante até a entrega. */
    separarParaDoar: (nome: string, doar?: OrigemDaDoacao): ItemDeLista => {
      const fontes = get(), certo = doar ? nomeDeOrigem(doar, fontes) : texto(nome, LIMITES.nome);
      if (!certo) throw new Error(doar ? 'Isto não está mais guardado.' : 'Diga o que é.');
      const atual = doar ? separadoPara(fontes.listasItens, doar, fontes) : aindaParaDoar(fontes.listasItens, fontes).find(outro => !outro.doar && chaveDoNome(outro.nome) === chaveDoNome(certo));
      if (atual) return atual;
      const novo = limpo<ItemDeLista>({ id: doar ? idDaDoacaoDe(doar) : idDaDoacao(crypto.randomUUID()), kind: 'item', paiId: ID_DA_DOACAO, nome: certo.slice(0, LIMITES.nome), doar, cadastro: hoje() });
      // Separar de novo o que já tinha ido e voltou começa outra vez, no mesmo registro.
      tirar(outro => outro.id === novo.id);
      guardar(novo);
      return novo;
    },
    /**
     * A entrega: a peça sai do armário como "doada" e o bem fica arquivado. O livro continua na estante, com o que foi lido.
     * A entrega paga como encargo: um por dia e lugar, não um por coisa. Devolve os pontos ganhos agora.
     */
    entregarDoacao: (ids: readonly string[], entrega: { dia: string; para?: string }): number => {
      if (!chaveValida(entrega.dia) || entrega.dia > hoje()) throw new Error('Escolha hoje ou um dia que já passou.');
      const itens = aindaParaDoar(get().listasItens, get()).filter(outro => ids.includes(outro.id));
      if (!itens.length) throw new Error('Marque o que você entregou.');
      const para = texto(entrega.para, LIMITES.nome), title = tituloDaEntrega(para);
      const mesma = get().tasks.find(task => task.sourceModule === MODULO_DAS_LISTAS && task.sourceRefId === ID_DA_DOACAO && task.title === title && diaDoEncargo(task) === entrega.dia);
      const tarefa = mesma ?? get().addTask({ title, dueDate: entrega.dia, areaId: AREA_DA_DOACAO, subareaId: SUBAREA_DA_DOACAO, elementId: 'agua' });
      if (!mesma) get().updateTask(tarefa.id, { sourceModule: MODULO_DAS_LISTAS, sourceRefId: ID_DA_DOACAO });
      const entregue = limpo({ dia: entrega.dia, para, tarefaId: tarefa.id });
      for (const outro of itens) {
        const nome = (outro.doar && nomeDeOrigem(outro.doar, get())) || outro.nome;
        trocar({ ...outro, nome: nome.slice(0, LIMITES.nome), entregue });
        if (outro.doar && nomeDeOrigem(outro.doar, get())) {
          if (outro.doar.modulo === 'espelho') get().darSaidaNaPeca(outro.doar.id, 'doada');
          if (outro.doar.modulo === 'morada') get().arquivarBem(outro.doar.id, true);
        }
      }
      return get().completeTask(tarefa.id);
    },
    /** Desfaz a entrega: volta para a lista, e a peça e o bem voltam a valer. Sem mais nada naquela entrega, o encargo é desmarcado e sai. */
    voltarDoacao: (ids: readonly string[]) => {
      for (const id of ids) {
        const atual = get().listasItens.find((outro): outro is ItemDeLista => outro.id === id && outro.kind === 'item' && outro.paiId === ID_DA_DOACAO);
        if (!atual?.entregue) continue;
        const { tarefaId } = atual.entregue;
        trocar(limpo<ItemDeLista>({ ...atual, entregue: undefined }));
        if (tarefaId && !get().listasItens.some(outro => outro.kind === 'item' && outro.entregue?.tarefaId === tarefaId)) { get().uncompleteTask(tarefaId); get().deleteTask(tarefaId); }
        if (!atual.doar || !nomeDeOrigem(atual.doar, get())) continue;
        if (atual.doar.modulo === 'espelho') get().darSaidaNaPeca(atual.doar.id, null);
        if (atual.doar.modulo === 'morada') get().arquivarBem(atual.doar.id, false);
      }
    },
    /** "Não vou mais doar", ou apagar do histórico. A peça, o bem, o livro e os pontos da entrega ficam como estão. */
    tirarDaDoacao: (id: string) => tirar(outro => outro.id === id && outro.kind === 'item' && outro.paiId === ID_DA_DOACAO),

    // ── documentos pessoais: o nome e a validade, sem número. Nada paga ─────────────────────────────
    guardarDocumentoPessoal: (entrada: EntradaDeDocumentoPessoal, id?: string): ItemDeLista => {
      const antes = id ? get().listasItens.find((outro): outro is ItemDeLista => outro.id === id && outro.kind === 'item' && !!outro.documento) : undefined;
      if (id && !antes) throw new Error('Este documento não está mais aqui.');
      const novo: ItemDeLista = { id: id ?? crypto.randomUUID(), kind: 'item', paiId: ID_DOS_DOCUMENTOS, ...conferirDocumento(entrada), cadastro: antes?.cadastro ?? hoje() };
      if (antes) trocar(novo); else guardar(novo);
      return novo;
    },
    removerDocumentoPessoal: (id: string) => tirar(outro => outro.id === id && outro.kind === 'item' && !!outro.documento),

    // ── o Cofre: o dinheiro mora lá, e nada disto paga ponto ──────────────────────────────────────
    /** "Juntar para isso": uma meta no Cofre com o nome e o preço, uma por desejo. Encerrar ou apagar o desejo não mexe nela. */
    juntarParaDesejo: (id: string, preco?: number): ItemDoCofre => {
      const desejo = achar<Desejo>(id, 'desejo', 'Desejo não encontrado.'), existente = metaDoDesejo(desejo, get().cofreItens);
      if (existente) return existente;
      if (desejo.saida) throw new Error('Este desejo já saiu da lista.');
      const certo = validarDesejo({ ...desejo, preco: preco ?? desejo.preco });
      if (!certo.preco) throw new Error('Informe quanto custa.');
      const meta = get().addItemDoCofre({ kind: 'goal', nome: desejo.nome, valor: certo.preco, repeticao: 'mensal', primeira: hoje() });
      trocar({ ...desejo, preco: certo.preco, metaId: meta.id });
      return meta;
    },
    /** O total de uma compra, só se a pessoa disser. A lista não guarda soma. */
    anotarCompraNoCofre: (listaId: string, valor: number): LancamentoDoCofre => {
      const lista = listaGravada(listaId);
      if (lista.tipo !== 'compras') throw new Error('Esta lista não é de compras.');
      return get().anotarNoCofre({ kind: 'out', valor, dia: hoje(), descricao: descricaoDaCompra(lista) });
    },
  };
}
