import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, ChevronDown, Download, Orbit, PencilLine, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Bandeira } from './Bandeira';
import { Folha } from './Folha';
import { resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { AREAS } from '@/constants';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { exportarIdioma, palavrasEmCsv } from '@/lib/idiomas/conveniencia';
import { AREA_COMUNICACAO, SUBAREA_IDIOMAS, topicosDe, type Idioma } from '@/lib/idiomas/idiomas';
import { findStudyHabit, idiomaDaVez, sequenciaDe } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';

/** O ciclo de estudo em poucas linhas, com as saídas. Com `idioma`, tira só ele da sequência; sem, tira o estudo inteiro. */
export function CicloNosAjustes({ idioma, aoEditar }: { idioma?: Idioma; aoEditar: () => void }) {
  const habits = useAppStore(state => state.habits), idiomas = useAppStore(state => state.idiomas);
  const habit = findStudyHabit(habits), daVez = idiomaDaVez(habits, idiomas), sequencia = habit && daVez ? sequenciaDe(idiomas) : [];
  const dentro = sequencia.length > 0 && (!idioma || sequencia.some(item => item.id === idioma.id));
  const tirar = () => {
    const { stopStudy, salvarCiclo } = useAppStore.getState(), restantes = idioma ? sequencia.filter(item => item.id !== idioma.id).map(item => item.id) : [];
    if (!habit || !restantes.length) stopStudy();
    else salvarCiclo(restantes, { recurrenceType: habit.recurrenceType, recurrenceConfig: habit.recurrenceConfig, minutos: habit.plannedTimeMinutes ?? 1 });
    toast(`${idioma ? idioma.nome : 'O estudo'} saiu dos Ciclos. As sessões feitas ficam.`);
  };
  return <section className="ajuste" aria-labelledby="idi-ciclo">
    <div className="ajuste-linha"><Orbit size={20} aria-hidden="true" /><div><h3 id="idi-ciclo">Ciclo de estudo</h3>
      <p>{dentro && habit ? `${resumoDaAgenda({ type: habit.recurrenceType, config: habit.recurrenceConfig })} · ${habit.plannedTimeMinutes} min` : idioma && sequencia.length ? `${idioma.nome} está fora do ciclo` : 'O estudo não está nos Ciclos'}</p></div></div>
    {dentro && sequencia.length > 1 && <ol className="idi-revezam">{sequencia.map(item => <li key={item.id} data-vez={item.id === daVez?.id ? '' : undefined}><Bandeira codigo={item.codigo} bandeira={item.bandeira} nome={item.nome} /><span>{item.nome}</span>{item.id === daVez?.id && <span className="sr-only">, da vez</span>}</li>)}</ol>}
    <div className="idi-par"><button type="button" className="ds-botao" data-tipo="secundario" onClick={aoEditar}>{dentro ? 'Editar' : sequencia.length ? 'Juntar ao ciclo' : 'Montar o ciclo'}</button>
      {dentro && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={tirar}>Tirar dos Ciclos</button>}</div>
  </section>;
}

/** Baixa um texto como arquivo, no próprio aparelho. */
function baixar(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo })), link = document.createElement('a');
  link.href = url; link.download = nome; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Livros da Biblioteca ligados ao idioma. Ligar um livro pode dividir os pontos da leitura (70/30). */
function LivrosDoIdioma({ idioma }: { idioma: Idioma }) {
  const livros = useAppStore(state => state.books), areasProprias = useAppStore(state => state.customAreas);
  const [dividir, setDividir] = useState(true);
  const ligados = (idioma.livros ?? []).map(id => livros.find(item => item.id === id)).filter(item => !!item), livres = livros.filter(item => !(idioma.livros ?? []).includes(item.id));
  const divide = (livro: { areaSecundariaId: string | null; subareaSecundariaId: string | null }) => livro.areaSecundariaId === AREA_COMUNICACAO && livro.subareaSecundariaId === SUBAREA_IDIOMAS;
  const outraArea = (livro: { areaSecundariaId: string | null; subareaSecundariaId: string | null }) => livro.areaSecundariaId && !divide(livro) ? [...AREAS, ...areasProprias].find(item => item.id === livro.areaSecundariaId)?.name ?? 'outra área' : null;
  const ligar = (id: string, ligado: boolean) => { try { useAppStore.getState().ligarLivroAoIdioma(idioma.id, id, ligado, dividir); } catch (error) { toast(error instanceof Error ? error.message : 'Não foi possível ligar.'); } };
  return <section className="ajuste" aria-labelledby="idi-livros">
    <div className="ajuste-linha"><BookOpen size={20} aria-hidden="true" /><div><h3 id="idi-livros">Livros deste idioma</h3><p>{ligados.length ? `${ligados.length} ${ligados.length === 1 ? 'ligado' : 'ligados'}` : 'A leitura também pode contar aqui'}</p></div>
      <Link className="ds-elo" to="/biblioteca" aria-label="Abrir a Biblioteca"><ArrowUpRight size={18} aria-hidden="true" /></Link></div>
    {ligados.length > 0 && <ul className="idi-lista idi-lista-livros">{ligados.map(item => <li key={item.id}><span><strong>{item.titulo}</strong><small>{[item.autores.join(', '), divide(item) ? '30% dos pontos vão para Idiomas' : 'sem dividir pontos'].filter(Boolean).join(' · ')}</small></span>
      <button type="button" className="idi-quieto" aria-label={`Desligar ${item.titulo}`} onClick={() => ligar(item.id, false)}><X size={18} aria-hidden="true" /></button></li>)}</ul>}
    {livres.length > 0 ? <details className="idi-abre"><summary>Ligar um livro<ChevronDown size={18} aria-hidden="true" /></summary>
      <div className="ajuste-linha" data-sem-icone=""><span /><p id="idi-dividir">Dividir os pontos da leitura: 70% Leitura, 30% Idiomas</p>
        <button type="button" role="switch" className="ajuste-chave" aria-checked={dividir} aria-labelledby="idi-dividir" onClick={() => setDividir(v => !v)}><span /></button></div>
      <ul className="idi-lista idi-lista-livros">{livres.map(item => { const troca = dividir ? outraArea(item) : null; return <li key={item.id}><span><strong>{item.titulo}</strong><small>{troca ? `Hoje divide com ${troca}; ligar troca por Idiomas` : item.autores.join(', ')}</small></span>
        <button type="button" className="ds-elo" aria-label={`Ligar ${item.titulo}`} onClick={() => ligar(item.id, true)}>Ligar</button></li>; })}</ul>
      <p className="ajuste-nota">A leitura paga uma vez só. Sessões já feitas não mudam.</p></details>
      : <p className="ajuste-nota">{livros.length ? 'Todos os seus livros já estão ligados.' : 'Você ainda não tem livros na Biblioteca.'}</p>}
  </section>;
}

/** Os ajustes de um idioma numa folha: meta, ciclo, livros, levar os dados e remover, um cartão para cada assunto. */
export function AjustesDoIdioma({ idioma, aberta, aoFechar, aoEditar, aoEditarCiclo, aoRemover }: { idioma: Idioma; aberta: boolean; aoFechar: () => void; aoEditar: () => void; aoEditarCiclo: () => void; aoRemover: () => void }) {
  const livros = useAppStore(state => state.books), hoje = dailyDateKey(new Date()), arquivo = (idioma.codigo ?? idioma.nome).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return <Folha aberta={aberta} aoFechar={aoFechar} titulo={`Ajustes de ${idioma.nome}`} descricao="Meta, ciclo, livros, exportar e remover.">
    <section className="ajuste" aria-labelledby="idi-dados"><div className="ajuste-linha"><PencilLine size={20} aria-hidden="true" />
      <div><h3 id="idi-dados">Meta e motivo</h3><p>{[idioma.nivelDesejado ? `Meta ${idioma.nivelDesejado}` : null, idioma.motivo].filter(Boolean).join(' · ') || 'Ainda sem meta'}</p></div>
      <button type="button" className="ds-elo" aria-label={`Editar ${idioma.nome}`} onClick={aoEditar}>Editar</button></div></section>
    <CicloNosAjustes idioma={idioma} aoEditar={aoEditarCiclo} />
    <LivrosDoIdioma idioma={idioma} />
    <section className="ajuste" aria-labelledby="idi-exportar"><div className="ajuste-linha"><Download size={20} aria-hidden="true" /><div><h3 id="idi-exportar">Levar meus dados</h3><p>Nada sai do aparelho sem você pedir</p></div></div>
      <div className="idi-par"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => baixar(`idioma-${arquivo}.json`, JSON.stringify(exportarIdioma(idioma, topicosDe(idioma), livros, hoje), null, 2), 'application/json')}>Tudo (JSON)</button>
        <button type="button" className="ds-botao" data-tipo="secundario" disabled={!(idioma.palavras ?? []).length} onClick={() => baixar(`palavras-${arquivo}.csv`, palavrasEmCsv(idioma), 'text/csv;charset=utf-8')}>Palavras (CSV)</button></div></section>
    <footer className="ajuste-dados"><button type="button" className="ds-elo" onClick={aoRemover}><Trash2 size={16} aria-hidden="true" />Remover {idioma.nome}</button></footer>
  </Folha>;
}
