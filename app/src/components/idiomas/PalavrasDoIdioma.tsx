import { useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { useSaidaComVolta } from './desfazer';
import { Folha } from './Folha';
import { RevisaoDePalavras } from './RevisaoDePalavras';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { INTERVALOS_DE_REVISAO, diasEntre, palavrasParaRevisar, type Palavra } from '@/lib/idiomas/conveniencia';
import type { Idioma } from '@/lib/idiomas/idiomas';
import { useAppStore } from '@/stores/appStore';

const COM_BUSCA = 8, POR_VEZ = 40;

/** As palavras e frases da pessoa, com revisão espaçada: lembrou, volta mais tarde; não lembrou, volta amanhã. Não muda pontos. */
export function PalavrasDoIdioma({ idioma, abrirRevisao = false }: { idioma: Idioma; abrirRevisao?: boolean }) {
  const hoje = dailyDateKey(new Date()), { saindo, apagar } = useSaidaComVolta(id => useAppStore.getState().removePalavra(idioma.id, id));
  const palavras = (idioma.palavras ?? []).filter(item => !saindo.includes(item.id)), vencidas = palavrasParaRevisar({ ...idioma, palavras }, hoje);
  const [fila, setFila] = useState<readonly string[]>(() => abrirRevisao ? palavrasParaRevisar(idioma, hoje).map(item => item.id) : []), [revendo, setRevendo] = useState(() => abrirRevisao && fila.length > 0);
  const [editando, setEditando] = useState<Palavra | 'nova' | null>(null), [busca, setBusca] = useState(''), [ate, setAte] = useState(POR_VEZ), [rodada, setRodada] = useState(0);
  const achadas = [...palavras].reverse().filter(item => `${item.termo} ${item.traducao}`.toLowerCase().includes(busca.trim().toLowerCase()));
  const proxima = palavras.map(item => item.proxima).sort()[0], dias = proxima ? diasEntre(hoje, proxima) : 0, editada = editando && editando !== 'nova' ? editando : undefined;

  return <>
    <section className="idi-rever" aria-label="Revisão">
      <span className="idi-maco" aria-hidden="true" data-vazio={vencidas.length ? undefined : ''}><i /><i /><i><b>{vencidas.length || ''}</b></i></span>
      <div className="idi-dia-texto"><h2>{vencidas.length ? `${vencidas.length} ${vencidas.length === 1 ? 'palavra' : 'palavras'} para rever` : palavras.length ? 'Tudo em dia' : 'Guarde a primeira palavra'}</h2>
        <p>{vencidas.length ? 'Quem você lembra volta cada vez mais tarde.' : palavras.length ? `A próxima volta ${dias === 1 ? 'amanhã' : `em ${dias} dias`}.` : 'Uma palavra ou frase que você encontrou e quer lembrar.'}</p></div>
      {vencidas.length > 0 ? <button type="button" className="ds-botao" data-tipo="primario" onClick={() => { setFila(vencidas.map(item => item.id)); setRodada(n => n + 1); setRevendo(true); }}>Rever agora</button>
        : !palavras.length && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setEditando('nova')}>Guardar uma palavra</button>}
    </section>

    {palavras.length > 0 && <section className="ds-moldura idi-moldura" aria-labelledby="idi-palavras">
      <h2 id="idi-palavras" className="ds-titulo-ornado">Suas palavras · {palavras.length}</h2>
      <div className="idi-moldura-pe"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditando('nova')}><Plus size={16} aria-hidden="true" />Palavra</button></div>
      {palavras.length > COM_BUSCA && <label className="idi-busca"><Search size={18} aria-hidden="true" /><input type="search" placeholder="Procurar" aria-label="Procurar uma palavra" value={busca} onChange={evento => { setBusca(evento.target.value); setAte(POR_VEZ); }} /></label>}
      <ul className="idi-lista">{achadas.slice(0, ate).map(item => { const falta = diasEntre(hoje, item.proxima); return <li key={item.id}><button type="button" onClick={() => setEditando(item)}>
        <span><strong lang={idioma.codigo ?? undefined}>{item.termo}</strong><small>{item.traducao || 'Sem tradução'}</small></span>
        <span className="idi-forca"><span aria-hidden="true">{INTERVALOS_DE_REVISAO.map((_, i) => <i key={i} data-feito={i < item.caixa ? '' : undefined} />)}</span><small>{falta <= 0 ? 'para rever' : falta === 1 ? 'amanhã' : `${falta} dias`}</small></span></button></li>; })}</ul>
      {!achadas.length && <p className="idi-vazio">Nenhuma palavra com “{busca.trim()}”.</p>}
      {achadas.length > ate && <button type="button" className="ds-elo idi-centro" onClick={() => setAte(n => n + POR_VEZ)}>Mostrar mais {Math.min(POR_VEZ, achadas.length - ate)}</button>}
    </section>}

    <RevisaoDePalavras key={rodada} idioma={idioma} aberta={revendo} fila={fila} aoFechar={() => setRevendo(false)} />
    <Folha aberta={!!editando} aoFechar={() => setEditando(null)} titulo={editada ? 'Corrigir palavra' : 'Nova palavra'} descricao={editada ? 'A revisão dela continua de onde estava.' : 'Entra na revisão de hoje.'} mostrarDescricao>
      <FormularioDePalavra idioma={idioma} palavra={editada} aoSalvar={() => setEditando(null)} aoRemover={editada ? () => { setEditando(null); apagar(editada.id, 'Palavra removida.'); } : undefined} /></Folha>
  </>;
}

function FormularioDePalavra({ idioma, palavra, aoSalvar, aoRemover }: { idioma: Idioma; palavra?: Palavra; aoSalvar: () => void; aoRemover?: () => void }) {
  const [entrada, setEntrada] = useState({ termo: palavra?.termo ?? '', traducao: palavra?.traducao ?? '', exemplo: palavra?.exemplo ?? '' }), [erro, setErro] = useState(''), lingua = idioma.codigo ?? undefined;
  return <form className="idi-form" onSubmit={evento => { evento.preventDefault(); const { addPalavra, updatePalavra } = useAppStore.getState();
    try { if (palavra) updatePalavra(idioma.id, palavra.id, entrada); else addPalavra(idioma.id, entrada); aoSalvar(); } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); } }}>
    <label className="idi-campo ds-campo"><span>Palavra ou frase</span><input required maxLength={120} lang={lingua} autoCapitalize="none" value={entrada.termo} onChange={evento => setEntrada({ ...entrada, termo: evento.target.value })} /></label>
    <label className="idi-campo ds-campo"><span>Tradução</span><input maxLength={200} value={entrada.traducao} onChange={evento => setEntrada({ ...entrada, traducao: evento.target.value })} /></label>
    <label className="idi-campo ds-campo"><span>Exemplo</span><input maxLength={300} lang={lingua} value={entrada.exemplo} onChange={evento => setEntrada({ ...entrada, exemplo: evento.target.value })} /></label>
    {erro && <p className="idi-erro" role="alert">{erro}</p>}
    <div className="idi-salvar"><button type="submit" className="ds-botao" data-tipo="primario">{palavra ? 'Salvar' : 'Guardar palavra'}</button></div>
    {aoRemover && <button type="button" className="ds-elo idi-remover" onClick={aoRemover}><Trash2 size={16} aria-hidden="true" />Remover palavra</button>}
  </form>;
}
