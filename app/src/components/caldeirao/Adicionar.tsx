import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Plus, Star } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { buscarAlimentos, porQuantidade, type Alimento } from '@/lib/alimentacao/alimentos';
import { gramasDe, recentes, type Quantidade, type Refeicao } from '@/lib/alimentacao/dia';
import type { Meta } from '@/lib/alimentacao/metas';
import { carregarTaco } from '@/lib/alimentacao/taco';
import { useAppStore } from '@/stores/appStore';
import { FormularioDeAlimento } from './FormularioDeAlimento';

type Item = Alimento & { origem: 'despensa' | 'taco' };
const n = (valor: number | null) => valor === null ? '–' : valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const numero = (texto: string): number => Number(texto.replace(',', '.'));
const falhou = (falha: unknown) => falha instanceof Error ? falha.message : 'Não foi possível lançar.';

/** A folha de adicionar: uma busca em todas as fontes, a quantidade, o lançamento rápido e o cadastro pelo rótulo. */
export function Adicionar({ refeicao, dia, meta, aoFechar }: { refeicao: Refeicao; dia: string; meta: Meta | null; aoFechar: (mensagem?: string) => void }) {
  const despensa = useAppStore(state => state.pantryFoods);
  const lancamentos = useAppStore(state => state.foodEntries);
  const favoritos = useAppStore(state => state.user.alimentacao?.favoritos);
  const [taco, setTaco] = useState<Alimento[] | null>(null);
  const [modo, setModo] = useState<'buscar' | 'rapido' | 'novo'>('buscar');
  const [busca, setBusca] = useState('');
  const [escolhido, setEscolhido] = useState<Item | null>(null);
  const [erro, setErro] = useState('');
  useEffect(() => { let vivo = true; void carregarTaco().then(lista => { if (vivo) setTaco(lista); }); return () => { vivo = false; }; }, []);

  const todos = useMemo<Item[]>(() => [
    ...despensa.filter(item => !item.arquivado).map(item => ({ ...item, origem: 'despensa' as const })),
    ...(taco ?? []).map(item => ({ ...item, origem: 'taco' as const })),
  ], [despensa, taco]);
  const porId = new Map(todos.map(item => [item.id, item]));
  const destino = { dia, refeicaoId: refeicao.id, meta };
  const usados = recentes(lancamentos, 200);

  const grupos: Array<[string, Item[]]> = busca.trim()
    ? [['Despensa', buscarAlimentos(todos.filter(item => item.origem === 'despensa'), busca)], ['Tabela TACO', buscarAlimentos(todos.filter(item => item.origem === 'taco'), busca)]]
    : (() => {
      const favs = (favoritos ?? []).flatMap(id => porId.get(id) ?? []);
      const ja = new Set(favs.map(item => item.id));
      const rec = usados.slice(0, 12).flatMap(item => porId.get(item.alimentoId!) ?? []).filter(item => !ja.has(item.id));
      rec.forEach(item => ja.add(item.id));
      return [['Favoritos', favs], ['Recentes', rec], ['Despensa', todos.filter(item => item.origem === 'despensa' && !ja.has(item.id))]];
    })();
  const vazio = grupos.every(([, itens]) => !itens.length);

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
      <div className="caldeirao-abas" role="group" aria-label="Como adicionar">
        {([['buscar', 'Buscar'], ['rapido', 'Só calorias'], ['novo', 'Novo pelo rótulo']] as const).map(([id, nome]) =>
          <button key={id} type="button" aria-pressed={modo === id} onClick={() => { setModo(id); setErro(''); }}>{nome}</button>)}
      </div>
      {modo === 'buscar' && <>
        <input type="search" className="caldeirao-busca" aria-label="Buscar alimento" placeholder="Arroz, banana, iogurte…" value={busca} onChange={event => setBusca(event.target.value)} />
        {grupos.map(([titulo, itens]) => itens.length > 0 && <section key={titulo}>
          <h3>{titulo}</h3>
          <ul className="caldeirao-resultados">{itens.map(item => <li key={item.id}><button type="button" onClick={() => setEscolhido(item)}>
            <span>{item.nome}{item.marca ? <small> · {item.marca}</small> : null}</span>
            <small>{n(item.kcal)} kcal por 100 {item.base} · {item.origem === 'taco' ? 'TACO' : 'despensa'}</small>
          </button></li>)}</ul>
        </section>)}
        {vazio && <p className="caldeirao-dica">{busca.trim() ? 'Nada encontrado.' : 'Digite para buscar, ou cadastre o primeiro alimento pelo rótulo.'}</p>}
        {busca.trim() && <button type="button" className="ds-elo" onClick={() => setModo('novo')}><Plus size={16} aria-hidden="true" />Cadastrar “{busca.trim()}” pelo rótulo</button>}
        {taco?.length === 0 && <p className="caldeirao-dica">A tabela TACO ainda não está neste aparelho.</p>}
        {!!taco?.length && <p className="caldeirao-dica">TACO: Tabela Brasileira de Composição de Alimentos, NEPA/Unicamp, 4ª edição.</p>}
      </>}
      {modo === 'rapido' && <form className="caldeirao-form" noValidate onSubmit={rapido}>
        <p className="caldeirao-dica">Para restaurante ou festa, quando não dá para saber os detalhes.</p>
        <label>Calorias (kcal)<input name="kcal" inputMode="decimal" required /></label>
        <label>Proteína em g (opcional)<input name="proteina" inputMode="decimal" /></label>
        <label>Nome (opcional)<input name="nome" maxLength={80} placeholder="Almoço fora" /></label>
        {erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao">Lançar</button>
      </form>}
      {modo === 'novo' && <FormularioDeAlimento nomeInicial={busca.trim()} aoSalvar={alimento => { setModo('buscar'); setEscolhido({ ...alimento, origem: 'despensa' }); }} />}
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
  const previa = (() => { try { return porQuantidade(item, gramasDe(item, { quantidade: numero(quantidade), medida }).gramas); } catch { return null; } })();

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
      <label>Quantidade<input inputMode="decimal" value={quantidade} onChange={event => setQuantidade(event.target.value)} /></label>
      <label>Medida<select value={medida ?? ''} onChange={event => {
        const nova = event.target.value === '' ? undefined : Number(event.target.value);
        setMedida(nova); setQuantidade(nova === undefined ? '100' : '1');
      }}>
        <option value="">{item.base === 'g' ? 'gramas' : 'ml'}</option>
        {item.medidas.map((opcao, i) => <option key={i} value={i}>{opcao.nome} ({n(opcao.quantidade)} {item.base})</option>)}
      </select></label>
    </div>
    <p className="caldeirao-previa" role="status">{previa
      ? `${n(previa.kcal)} kcal · P ${n(previa.proteina)} g · C ${n(previa.carbo)} g · G ${n(previa.gordura)} g` : ''}</p>
    {medida === undefined && <p className="caldeirao-dica">Uma balança de cozinha deixa o registro mais certeiro.</p>}
    {erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao">Adicionar</button>
  </form>;
}
