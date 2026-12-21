import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ScanBarcode, Plus, Repeat2, Search, Star, Trash2 } from 'lucide-react';
import { LeitorDeCodigo, type Alvo } from '@/components/leitura/LeitorDeCodigo';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { buscarAlimentos, porQuantidade, type Alimento } from '@/lib/alimentacao/alimentos';
import { buscarNoCaldeirao, comNomeAmigavel, type Exibido } from '@/lib/alimentacao/busca';
import { COMUNS, nomeAmigavel } from '@/lib/alimentacao/comuns';
import { codigoDeProduto, consultarCodigo, type RascunhoDeAlimento } from '@/lib/alimentacao/codigo';
import { ehAlimento, gramasDe, lerAlimentacao, recentes, somar, type Lancamento, type Quantidade, type Refeicao } from '@/lib/alimentacao/dia';
import type { Meta } from '@/lib/alimentacao/metas';
import { carregarTabelas } from '@/lib/alimentacao/taco';
import { chaveDoDia, dataDaChave, diasAntes } from '@/lib/repouso/noites';
import { useAppStore } from '@/stores/appStore';
import { Descrever } from './Descrever';
import { FormularioDeAlimento } from './FormularioDeAlimento';
import { Seletor } from '@/components/ui/Seletor';

type Item = Exibido<Alimento> & { origem: 'despensa' | 'receita' | 'taco' };
type Modo = 'buscar' | 'descrever' | 'rapido' | 'novo';
const TITULOS: Record<Exclude<Modo, 'buscar'>, string> = { descrever: 'Descrever o que comeu', rapido: 'Só as calorias', novo: 'Novo alimento pelo rótulo' };
const daDespensa = (item: Alimento): Item => ({ ...item, origem: item.receita ? 'receita' : 'despensa' });
const PRODUTO: Alvo = { interpretar: codigoDeProduto, formatos: ['ean_13', 'ean_8', 'upc_a'], digitar: 'os números na busca', objeto: 'o produto' };
const n = (valor: number | null) => valor === null ? '–' : valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const numero = (texto: string): number => Number(texto.replace(',', '.'));
/** A porção de uma linha da lista: "1 unidade (50 g) · 150 kcal", ou, sem medida caseira, o valor por 100 g. */
const porcaoDe = (item: Alimento): string => {
  const medida = item.medidas[0];
  if (!medida) return `${n(item.kcal)} kcal · proteína ${n(item.proteina)} g · por 100 ${item.base}`;
  const valores = porQuantidade(item, medida.quantidade);
  return `1 ${medida.nome} (${n(medida.quantidade)} ${item.base}) · ${n(Math.round(valores.kcal))} kcal · proteína ${n(valores.proteina)} g`;
};
/** "150 g", "2 × 1 fatia": o que a pessoa lançou, do jeito que lançou. */
const quantoFoi = (lancamento: Pick<Lancamento, 'quantidade' | 'unidade'>): string => {
  if (lancamento.quantidade === null || !lancamento.unidade) return '';
  if (lancamento.unidade === 'g' || lancamento.unidade === 'ml') return `${n(lancamento.quantidade)} ${lancamento.unidade}`;
  return lancamento.quantidade === 1 ? lancamento.unidade : `${n(lancamento.quantidade)} × ${lancamento.unidade}`;
};
const falhou = (falha: unknown) => falha instanceof Error ? falha.message : 'Não foi possível lançar.';

/** A folha de adicionar: uma busca em todas as fontes, a quantidade, o lançamento rápido e o cadastro pelo rótulo. */
export function Adicionar({ refeicao, dia, meta, aoFechar }: { refeicao: Refeicao; dia: string; meta: Meta | null; aoFechar: (mensagem?: string) => void }) {
  const despensa = useAppStore(state => state.pantryFoods);
  const lancamentos = useAppStore(state => state.foodEntries);
  const favoritos = useAppStore(state => state.user.alimentacao?.favoritos);
  const salvas = lerAlimentacao(useAppStore(state => state.user.alimentacao)).salvas ?? [];
  const [camera, setCamera] = useState(false);
  const [rascunho, setRascunho] = useState<{ alimento: RascunhoDeAlimento; nota: string } | null>(null);
  const [aviso, setAviso] = useState('');
  const [taco, setTaco] = useState<Alimento[] | null>(null);
  const [modo, setModo] = useState<Modo>('buscar');
  const [busca, setBusca] = useState('');
  const [escolhido, setEscolhido] = useState<Item | null>(null);
  const [erro, setErro] = useState('');
  useEffect(() => { let vivo = true; void carregarTabelas().then(lista => { if (vivo) setTaco(lista); }); return () => { vivo = false; }; }, []);

  const todos = useMemo<Item[]>(() => [
    ...despensa.filter(item => !item.arquivado).map(daDespensa),
    ...(taco ?? []).map(item => ({ ...item, origem: 'taco' as const })),
  ], [despensa, taco]);
  const porId = new Map(todos.map(item => [item.id, item]));
  const destino = { dia, refeicaoId: refeicao.id, meta };
  const usados = recentes(lancamentos, 200);

  const ultimas = new Map(usados.map(item => [item.alimentoId!, item]));
  /** Ao lançar, vale o nome de gente; o `id` segue o da tabela (recentes e favoritos continuam valendo). */
  const exibir = (item: Item): Item => comNomeAmigavel(item);
  const buscando = !!busca.trim();

  const grupos: Array<[string, Item[]]> = buscando
    ? [['Despensa', buscarAlimentos(todos.filter(item => item.origem !== 'taco'), busca)], ['Alimentos', buscarNoCaldeirao(todos.filter(item => item.origem === 'taco'), busca)]]
    : (() => {
      const favs = (favoritos ?? []).flatMap(id => porId.get(id) ?? []).map(exibir);
      const ja = new Set(favs.map(item => item.id));
      const rec = usados.slice(0, 12).flatMap(item => porId.get(item.alimentoId!) ?? []).filter(item => !ja.has(item.id)).map(exibir);
      rec.forEach(item => ja.add(item.id));
      const despensaLista = todos.filter(item => item.origem !== 'taco' && !ja.has(item.id));
      despensaLista.forEach(item => ja.add(item.id));
      // Sem história nenhuma, os mais comuns já ficam à mão.
      const comuns = favs.length || rec.length ? [] : COMUNS.slice(0, 12).flatMap(comum => porId.get(comum.id) ?? []).map(exibir);
      return [['Favoritos', favs], ['Recentes', rec], ['Despensa', despensaLista], ['Mais comuns', comuns]];
    })();

  // A mesma refeição de ontem (o dia antes do que está aberto), para lançar de novo num toque.
  const ontem = chaveDoDia(diasAntes(dataDaChave(dia), 1));
  const deOntem = lancamentos.filter(item => item.dia === ontem && item.refeicaoId === refeicao.id && ehAlimento(item));
  const repetirOntem = () => {
    try {
      const feitos = useAppStore.getState().repeatFoods(deOntem.map(item => item.id), { dia, refeicaoId: refeicao.id, meta });
      aoFechar(`${feitos} ${feitos === 1 ? 'item' : 'itens'} de ontem ${feitos === 1 ? 'entrou' : 'entraram'} em ${refeicao.nome.toLowerCase()}.`);
    } catch (falha) { setAviso(falhou(falha)); }
  };
  /** Um toque: a última quantidade (ou medida) que a pessoa usou naquele alimento. */
  const lancarDeNovo = (item: Item, ultimo: Lancamento) => {
    const medida = ultimo.unidade === item.base ? undefined : item.medidas.findIndex(opcao => opcao.nome === ultimo.unidade);
    if (ultimo.quantidade === null || medida === -1) { setEscolhido(item); return; }
    try {
      useAppStore.getState().addFood(destino, item, item.origem, { quantidade: ultimo.quantidade, medida });
      aoFechar(`${item.nome} entrou em ${refeicao.nome.toLowerCase()}.`);
    } catch (falha) { setAviso(falhou(falha)); }
  };
  const vazio = grupos.every(([, itens]) => !itens.length);

  /** Primeiro a despensa (já cadastrado); depois a base aberta; sem nada, o cadastro já com o código. */
  const porCodigo = async (codigo: string) => {
    setCamera(false);
    const conhecido = despensa.find(item => item.codigo === codigo && !item.arquivado);
    if (conhecido) { setEscolhido(daDespensa(conhecido)); return; }
    setAviso('Procurando o código…');
    const consulta = await consultarCodigo(codigo);
    setAviso('');
    setRascunho(consulta.situacao === 'achou'
      ? { alimento: consulta.alimento, nota: 'Veio do Open Food Facts, uma base aberta feita por voluntários. Confira com o rótulo antes de salvar.' }
      : { alimento: { codigo }, nota: consulta.situacao === 'nao_achou' ? 'Esse produto não está na base. Copie do rótulo: o código fica guardado.' : 'Não consegui consultar agora. Copie do rótulo: o código fica guardado.' });
    setModo('novo');
  };
  const codigoDigitado = codigoDeProduto(busca);

  const salva = (id: string, nome: string) => {
    try { useAppStore.getState().addSavedMeal(id, destino); aoFechar(`${nome} entrou em ${refeicao.nome.toLowerCase()}.`); }
    catch (falha) { setAviso(falhou(falha)); }
  };

  const rapido = (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const proteina = String(dados.get('proteina') ?? '').trim();
    try {
      useAppStore.getState().addQuickFood(destino, { nome: String(dados.get('nome') ?? ''), kcal: numero(String(dados.get('kcal') ?? '')), proteina: proteina ? numero(proteina) : null });
      aoFechar(`Lançado em ${refeicao.nome.toLowerCase()}.`);
    } catch (falha) { setErro(falhou(falha)); }
  };

  const corpo = escolhido
    ? <Quanto key={escolhido.id} item={escolhido} favorito={!!favoritos?.includes(escolhido.id)}
      anterior={usados.find(item => item.alimentoId === escolhido.id)}
      aoVoltar={() => setEscolhido(null)}
      aoLancar={quanto => { useAppStore.getState().addFood(destino, escolhido, escolhido.origem, quanto); aoFechar(`${escolhido.nome} entrou em ${refeicao.nome.toLowerCase()}.`); }} />
    : <>
      {modo !== 'buscar' && <div className="caldeirao-acoes">
        <button type="button" className="ds-elo" onClick={() => { setModo('buscar'); setErro(''); setRascunho(null); }}><ArrowLeft size={16} aria-hidden="true" />Voltar à busca</button>
      </div>}
      {modo !== 'buscar' && <h3>{TITULOS[modo]}</h3>}
      {modo === 'buscar' && <>
        <div className="caldeirao-campo-busca">
          <Search size={18} aria-hidden="true" className="caldeirao-campo-lupa" />
          <input type="search" className="caldeirao-busca" aria-label="Buscar alimento" placeholder="Pão, arroz, banana…" autoComplete="off" enterKeyHint="search"
            value={busca} onChange={event => setBusca(event.target.value)} />
          <button type="button" className="caldeirao-codigo" aria-label="Ler código de barras" aria-pressed={camera} onClick={() => setCamera(aberta => !aberta)}><ScanBarcode size={20} aria-hidden="true" /></button>
        </div>
        {camera && <LeitorDeCodigo alvo={PRODUTO} aoLer={codigo => void porCodigo(codigo)} aoFechar={() => setCamera(false)} />}
        {codigoDigitado && <button type="button" className="ds-elo" onClick={() => void porCodigo(codigoDigitado)}>Procurar o código {codigoDigitado}</button>}
        <p className="caldeirao-dica" role="status">{aviso}</p>
        {!buscando && deOntem.length > 0 && <section>
          <button type="button" className="caldeirao-ontem" onClick={repetirOntem}>
            <Repeat2 size={18} aria-hidden="true" />
            <span>Repetir {refeicao.nome.toLowerCase()} de ontem
              <small>{deOntem.length} {deOntem.length === 1 ? 'item' : 'itens'} · {n(somar(deOntem).kcal)} kcal · {deOntem.slice(0, 3).map(item => (item.alimentoId && nomeAmigavel(item.alimentoId)) || item.nome).join(', ')}{deOntem.length > 3 ? '…' : ''}</small></span>
          </button>
        </section>}
        {!buscando && salvas.length > 0 && <section>
          <h3>Refeições salvas</h3>
          <ul className="caldeirao-resultados">{salvas.map(item => <li key={item.id} className="caldeirao-salva">
            <button type="button" onClick={() => salva(item.id, item.nome)}>
              <span>{item.nome}</span>
              <small>{n(somar(item.itens as Lancamento[]).kcal)} kcal · {item.itens.map(i => i.nome).join(', ')}</small>
            </button>
            <button type="button" aria-label={`Apagar a refeição salva ${item.nome}`} onClick={() => useAppStore.getState().removeSavedMeal(item.id)}><Trash2 size={16} aria-hidden="true" /></button>
          </li>)}</ul>
        </section>}
        {grupos.map(([titulo, itens]) => itens.length > 0 && <section key={titulo}>
          <h3>{titulo}</h3>
          <ul className="caldeirao-resultados">{itens.map(item => {
            const ultimo = ultimas.get(item.id);
            const jaFoi = ultimo ? quantoFoi(ultimo) : '';
            const repete = !buscando && ultimo && jaFoi && (ultimo.unidade === item.base || item.medidas.some(opcao => opcao.nome === ultimo.unidade));
            return <li key={item.id} className={repete ? 'caldeirao-com-atalho' : undefined}>
              <button type="button" onClick={() => setEscolhido(item)}>
                <span>{item.nome}{item.marca ? <small> · {item.marca}</small> : null}</span>
                {item.tecnico && <small className="caldeirao-tecnico">{item.tecnico}</small>}
                <small>{porcaoDe(item)}{item.origem === 'taco' ? '' : ` · ${item.origem}`}</small>
                {jaFoi && <small className="caldeirao-ultima">última vez: {jaFoi}</small>}
              </button>
              {repete && ultimo && <button type="button" className="caldeirao-de-novo" aria-label={`Lançar ${jaFoi} de ${item.nome} em ${refeicao.nome.toLowerCase()}`} onClick={() => lancarDeNovo(item, ultimo)}>+ {jaFoi}</button>}
            </li>;
          })}</ul>
        </section>)}
        {vazio && <p className="caldeirao-dica">{buscando ? 'Não está nas tabelas. Se for de pacote (leite de aveia, barra de proteína), cadastre pelo rótulo uma vez: ele vai para a sua despensa e passa a aparecer aqui.' : 'Digite para buscar, ou cadastre o primeiro alimento pelo rótulo.'}</p>}
        {buscando && <button type="button" className="ds-elo" onClick={() => setModo('novo')}><Plus size={16} aria-hidden="true" />Cadastrar “{busca.trim()}” pelo rótulo</button>}
        <nav className="caldeirao-outras" aria-label="Outras formas de adicionar">
          <span>Outras formas:</span>
          <button type="button" onClick={() => { setModo('descrever'); setErro(''); setCamera(false); }}>Descrever</button>
          <button type="button" onClick={() => { setModo('rapido'); setErro(''); setCamera(false); }}>Só calorias</button>
          <button type="button" onClick={() => { setModo('novo'); setErro(''); setCamera(false); }}>Pelo rótulo</button>
        </nav>
        {taco?.length === 0 && <p className="caldeirao-dica">As tabelas de alimentos ainda não estão neste aparelho.</p>}
        {!!taco?.length && <p className="caldeirao-credito">TACO: Tabela Brasileira de Composição de Alimentos, NEPA/Unicamp, 4ª edição. IBGE: Tabelas de Composição Nutricional dos Alimentos Consumidos no Brasil, 2011. USDA FoodData Central (domínio público). Medidas caseiras: IBGE, POF 2008-2009.</p>}
        <p className="caldeirao-credito">Código de barras: Open Food Facts (licença ODbL). Só o número do código sai do aparelho.</p>
      </>}
      {modo === 'descrever' && <Descrever fontes={todos} aoLancar={itens => {
        try {
          for (const { alimento, gramas } of itens) useAppStore.getState().addFood(destino, alimento, porId.get(alimento.id)?.origem ?? 'taco', { quantidade: gramas });
          aoFechar(`${itens.length} ${itens.length === 1 ? 'item entrou' : 'itens entraram'} em ${refeicao.nome.toLowerCase()}.`);
        } catch (falha) { setErro(falhou(falha)); }
      }} />}
      {modo === 'descrever' && erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
      {modo === 'rapido' && <form className="caldeirao-form" noValidate onSubmit={rapido}>
        <p className="caldeirao-dica">Para restaurante ou festa, quando não dá para saber os detalhes.</p>
        <label className="ds-campo"><span>Calorias (kcal)</span><input name="kcal" inputMode="decimal" required /></label>
        <label className="ds-campo"><span>Proteína em g (opcional)</span><input name="proteina" inputMode="decimal" /></label>
        <label className="ds-campo"><span>Nome (opcional)</span><input name="nome" maxLength={80} placeholder="Almoço fora" /></label>
        {erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">Lançar</button>
      </form>}
      {modo === 'novo' && <>
        {rascunho && <p className="caldeirao-aviso" role="status">{rascunho.nota}</p>}
        <FormularioDeAlimento key={rascunho?.alimento.codigo ?? ''} inicial={rascunho?.alimento} nomeInicial={rascunho ? '' : busca.trim()}
          aoSalvar={alimento => { setModo('buscar'); setRascunho(null); setEscolhido(daDespensa(alimento)); }} />
      </>}
    </>;

  return <Sheet open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system caldeirao caldeirao-folha">
      <SheetTitle>{refeicao.nome}</SheetTitle>
      <SheetDescription className="sr-only">Adicionar um alimento a esta refeição.</SheetDescription>
      {corpo}
    </SheetContent>
  </Sheet>;
}

/** Quanto foi: gramas (ou ml), porções ou medidas caseiras, com os valores mudando ao vivo. */
function Quanto({ item, favorito, anterior, aoVoltar, aoLancar }: {
  item: Item; favorito: boolean; anterior?: { quantidade: number | null; unidade: string | null };
  aoVoltar: () => void; aoLancar: (quanto: Quantidade) => void;
}) {
  // Começa como da última vez; sem história, uma porção da embalagem, ou 100 g.
  const indiceAnterior = item.medidas.findIndex(medida => medida.nome === anterior?.unidade);
  const [medida, setMedida] = useState<number | undefined>(anterior ? (indiceAnterior >= 0 ? indiceAnterior : undefined) : item.medidas.length ? 0 : undefined);
  const [quantidade, setQuantidade] = useState(String(anterior?.quantidade ?? (item.medidas.length ? 1 : 100)).replace('.', ','));
  const [erro, setErro] = useState('');
  const gramas = (() => { try { return gramasDe(item, { quantidade: numero(quantidade), medida }).gramas; } catch { return null; } })();
  const previa = gramas === null ? null : porQuantidade(item, gramas);
  const escolhida = medida === undefined ? undefined : item.medidas[medida];

  return <form className="caldeirao-form" noValidate onSubmit={event => {
    event.preventDefault();
    try { aoLancar({ quantidade: numero(quantidade), medida }); }
    catch (falha) { setErro(falhou(falha)); }
  }}>
    <div className="caldeirao-acoes">
      <button type="button" className="ds-elo" onClick={aoVoltar}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>
      <button type="button" className="ds-elo" aria-pressed={favorito} onClick={() => useAppStore.getState().toggleFavoriteFood(item.id)}>
        <Star size={16} aria-hidden="true" fill={favorito ? 'currentColor' : 'none'} />{favorito ? 'Favorito' : 'Favoritar'}</button>
    </div>
    <h3>{item.nome}</h3>
    <div className="caldeirao-quanto">
      <label className="ds-campo"><span>Quantidade</span><input inputMode="decimal" value={quantidade} onChange={event => setQuantidade(event.target.value)} /></label>
      <label className="ds-campo"><span>Medida</span><Seletor rotulo="Medida" value={medida === undefined ? '' : String(medida)} onChange={valor => {
        const nova = valor === '' ? undefined : Number(valor);
        setMedida(nova); setQuantidade(nova === undefined ? '100' : '1');
      }} opcoes={[{ valor: '', rotulo: item.base === 'g' ? 'gramas' : 'ml' }, ...item.medidas.map((opcao, i) => ({ valor: String(i), rotulo: opcao.nome, detalhe: `${n(opcao.quantidade)} ${item.base}` }))]} /></label>
    </div>
    <p className="caldeirao-previa" role="status">
      {escolhida && gramas !== null && <>{numero(quantidade) === 1 ? `1 ${escolhida.nome}` : `${n(numero(quantidade))} × ${escolhida.nome}`} · {n(gramas)} {item.base}<br /></>}
      {previa ? `${n(previa.kcal)} kcal · P ${n(previa.proteina)} g · C ${n(previa.carbo)} g · G ${n(previa.gordura)} g` : ''}
    </p>
    {medida === undefined && <p className="caldeirao-dica">Uma balança de cozinha deixa o registro mais certeiro.</p>}
    {erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Adicionar</button>
  </form>;
}
