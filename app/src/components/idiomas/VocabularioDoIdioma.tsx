import { useId, useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { diasEntre, palavrasParaRevisar } from '@/lib/idiomas/conveniencia';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { Idioma } from '@/lib/idiomas/idiomas';
import { useAppStore } from '@/stores/appStore';

/** Revisão em andamento: as palavras do dia numa fila fixa, uma por vez. */
interface Revisao { fila: readonly string[]; indice: number; mostrando: boolean; lembrou: number }

/** As palavras e frases da pessoa, com revisão espaçada: lembrou, volta mais tarde; não lembrou, volta amanhã. Não muda pontos. */
export function VocabularioDoIdioma({ idioma }: { idioma: Idioma }) {
  const id = useId();
  const [termo, setTermo] = useState('');
  const [traducao, setTraducao] = useState('');
  const [exemplo, setExemplo] = useState('');
  const [erro, setErro] = useState('');
  const [revisao, setRevisao] = useState<Revisao | null>(null);
  const hoje = dailyDateKey(new Date());
  const palavras = idioma.palavras ?? [];
  const vencidas = palavrasParaRevisar(idioma, hoje);
  const atual = revisao ? palavras.find(item => item.id === revisao.fila[revisao.indice]) : undefined;
  const { addPalavra, removePalavra, revisarPalavra } = useAppStore.getState();

  const responder = (lembrou: boolean) => {
    if (!revisao || !atual) return;
    revisarPalavra(idioma.id, atual.id, lembrou);
    setRevisao({ ...revisao, indice: revisao.indice + 1, mostrando: false, lembrou: revisao.lembrou + (lembrou ? 1 : 0) });
  };

  return <section aria-labelledby={`${id}-voc`}>
    <div className="ds-secao"><h2 id={`${id}-voc`}>Vocabulário</h2></div>
    <p className="idiomas-nota">Suas palavras e frases. Quem você lembra volta cada vez mais tarde; quem esquece volta amanhã. Não muda pontos.</p>

    {revisao ? (revisao.indice >= revisao.fila.length ? <div className="idiomas-da-vez">
      <strong>Revisão feita</strong>
      <small>Você lembrou de {revisao.lembrou} de {revisao.fila.length}.</small>
      <div className="idiomas-acoes"><button type="button" className="ds-elo" onClick={() => setRevisao(null)}>Fechar</button></div>
    </div> : atual && <div className="idiomas-da-vez idiomas-cartao-revisao">
      <small>{revisao.indice + 1} de {revisao.fila.length}</small>
      <strong lang={idioma.codigo ?? undefined}>{atual.termo}</strong>
      {revisao.mostrando ? <>
        <span>{atual.traducao || 'Sem tradução anotada.'}</span>
        {atual.exemplo && <small className="idiomas-exemplo" lang={idioma.codigo ?? undefined}>{atual.exemplo}</small>}
        <div className="idiomas-acoes">
          <button type="button" className="ds-botao" data-tipo="primario" onClick={() => responder(true)}><Check size={16} aria-hidden="true" />Lembrei</button>
          <button type="button" className="ds-elo" onClick={() => responder(false)}><X size={16} aria-hidden="true" />Não lembrei</button>
        </div>
      </> : <div className="idiomas-acoes">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setRevisao({ ...revisao, mostrando: true })}>Mostrar</button>
        <button type="button" className="ds-elo" onClick={() => setRevisao(null)}>Parar</button>
      </div>}
    </div>) : <div className="idiomas-da-vez">
      <strong>{vencidas.length ? `${vencidas.length} ${vencidas.length === 1 ? 'palavra' : 'palavras'} para revisar hoje` : palavras.length ? 'Nada para revisar hoje' : 'Nenhuma palavra ainda'}</strong>
      {vencidas.length > 0 && <div className="idiomas-acoes"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setRevisao({ fila: vencidas.map(item => item.id), indice: 0, mostrando: false, lembrou: 0 })}>Revisar agora</button></div>}
    </div>}

    <form className="idiomas-form idiomas-nova-palavra" onSubmit={event => {
      event.preventDefault();
      try { addPalavra(idioma.id, { termo, traducao, exemplo }); setTermo(''); setTraducao(''); setExemplo(''); setErro(''); }
      catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
    }}>
      <label>Palavra ou frase<input required maxLength={120} lang={idioma.codigo ?? undefined} value={termo} onChange={event => setTermo(event.target.value)} /></label>
      <label>Tradução (opcional)<input maxLength={200} value={traducao} onChange={event => setTraducao(event.target.value)} /></label>
      <label>Exemplo (opcional)<input maxLength={300} lang={idioma.codigo ?? undefined} value={exemplo} onChange={event => setExemplo(event.target.value)} /></label>
      {erro && <p className="idiomas-erro" role="alert">{erro}</p>}
      <div className="idiomas-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar palavra</button></div>
    </form>

    {palavras.length > 0 && <ul className="idiomas-topicos">{[...palavras].reverse().map(palavra => <li key={palavra.id}>
      <div className="idiomas-dados">
        <strong lang={idioma.codigo ?? undefined}>{palavra.termo}</strong>
        <small>{[palavra.traducao, palavra.proxima <= hoje ? 'para revisar' : `volta em ${diasEntre(hoje, palavra.proxima)} ${diasEntre(hoje, palavra.proxima) === 1 ? 'dia' : 'dias'}`].filter(Boolean).join(' · ')}</small>
      </div>
      <button type="button" className="ds-elo" aria-label={`Remover ${palavra.termo}`} onClick={() => removePalavra(idioma.id, palavra.id)}><Trash2 size={16} aria-hidden="true" /></button>
    </li>)}</ul>}
  </section>;
}
