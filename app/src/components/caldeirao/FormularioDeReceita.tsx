import { useEffect, useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { buscarAlimentos, porQuantidade, type Alimento } from '@/lib/alimentacao/alimentos';
import { nutrientesDe, pesoCru, totalDaReceita, type Ingrediente } from '@/lib/alimentacao/receitas';
import { carregarTabelas, nomeDaTabela } from '@/lib/alimentacao/taco';
import { useAppStore } from '@/stores/appStore';

const numero = (texto: string): number => Number(texto.replace(',', '.'));
const opcional = (texto: string): number | undefined => texto.trim() === '' ? undefined : numero(texto);
const texto = (valor: number | undefined) => valor === undefined ? '' : String(valor).replace('.', ',');
const n = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 0 });

/** O prato montado com ingredientes de qualquer fonte; pesar a panela pronta dá o valor certo por 100 g. */
export function FormularioDeReceita({ editando, aoSalvar }: { editando?: Alimento; aoSalvar: (receita: Alimento) => void }) {
  const despensa = useAppStore(state => state.pantryFoods);
  const [taco, setTaco] = useState<Alimento[]>([]);
  const [nome, setNome] = useState(editando?.nome ?? '');
  const [itens, setItens] = useState(() => (editando?.receita?.ingredientes ?? []).map(item => ({ ...item, texto: texto(item.gramas) })));
  const [rendimento, setRendimento] = useState(texto(editando?.receita?.rendimentoG));
  const [porcoes, setPorcoes] = useState(texto(editando?.receita?.porcoes));
  const [busca, setBusca] = useState('');
  const [erro, setErro] = useState('');
  useEffect(() => { let vivo = true; void carregarTabelas().then(lista => { if (vivo) setTaco(lista); }); return () => { vivo = false; }; }, []);

  const fontes = useMemo(() => [...despensa.filter(item => !item.arquivado && item.id !== editando?.id), ...taco], [despensa, taco, editando]);
  const achados = busca.trim() ? buscarAlimentos(fontes, busca, 8) : [];
  const ingredientes: Ingrediente[] = itens.map(item => ({ alimentoId: item.alimentoId, nome: item.nome, por100: item.por100, gramas: numero(item.texto) || 0 }));
  const total = totalDaReceita(ingredientes);
  const pronto = opcional(rendimento) || pesoCru(ingredientes);
  const partes = opcional(porcoes);

  // Líquido cadastrado por 100 ml se mede em ml.
  const unidade = (alimentoId: string) => despensa.find(item => item.id === alimentoId)?.base ?? 'g';

  const juntar = (alimento: Alimento) => {
    setItens(atual => [...atual, { alimentoId: alimento.id, nome: alimento.nome, por100: nutrientesDe(alimento), gramas: 0, texto: '' }]);
    setBusca('');
  };

  return <form className="caldeirao-form" noValidate onSubmit={event => {
    event.preventDefault();
    try {
      aoSalvar(useAppStore.getState().saveRecipe({ nome, ingredientes, rendimentoG: opcional(rendimento), porcoes: opcional(porcoes) }, editando?.id));
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  }}>
    <label className="ds-campo"><span>Nome da receita</span><input value={nome} maxLength={80} onChange={event => setNome(event.target.value)} placeholder="Marmita da semana" /></label>
    <fieldset className="caldeirao-rotulo">
      <legend>Ingredientes</legend>
      {itens.map((item, indice) => <div key={indice} className="caldeirao-ingrediente">
        <span>{item.nome} <small>({unidade(item.alimentoId)})</small></span>
        <input inputMode="decimal" aria-label={`Quantidade de ${item.nome} em ${unidade(item.alimentoId)}`} placeholder={unidade(item.alimentoId)} value={item.texto}
          onChange={event => setItens(atual => atual.map((outro, i) => i === indice ? { ...outro, texto: event.target.value } : outro))} />
        <button type="button" className="ds-elo" aria-label={`Tirar ${item.nome}`} onClick={() => setItens(atual => atual.filter((_, i) => i !== indice))}><Trash2 size={16} aria-hidden="true" /></button>
      </div>)}
      <input type="search" aria-label="Buscar ingrediente" placeholder="Buscar ingrediente…" value={busca} onChange={event => setBusca(event.target.value)} />
      {achados.length > 0 && <ul className="caldeirao-resultados">{achados.map(item => <li key={item.id}><button type="button" onClick={() => juntar(item)}>
        <span>{item.nome}</span><small>{n(porQuantidade(item, 100).kcal)} kcal por 100 {item.base}{/^(taco|ibge|usda):/.test(item.id) ? ` · ${nomeDaTabela(item.id)}` : ''}</small>
      </button></li>)}</ul>}
    </fieldset>
    <div className="caldeirao-quanto">
      <label className="ds-campo"><span>Peso pronto em g (opcional)</span><input inputMode="decimal" value={rendimento} onChange={event => setRendimento(event.target.value)} placeholder={pesoCru(ingredientes) ? n(pesoCru(ingredientes)) : ''} /></label>
      <label className="ds-campo"><span>Porções (opcional)</span><input inputMode="decimal" value={porcoes} onChange={event => setPorcoes(event.target.value)} /></label>
    </div>
    <p className="caldeirao-previa" role="status">{pronto > 0
      ? `Por 100 g: ${n(total.kcal / pronto * 100)} kcal.${partes && partes > 0 ? ` Por porção: ${n(total.kcal / partes)} kcal.` : ''}` : ''}</p>
    <p className="caldeirao-dica">Sem o peso pronto, vale a soma dos ingredientes. Pesar a panela pronta corrige a água que evaporou ou entrou.</p>
    {erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Salvar receita</button>
  </form>;
}
