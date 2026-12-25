import { useState } from 'react';
import { PencilLine, Trash2 } from 'lucide-react';
import { APRENDIZADO_MAX, emPercentual, paginaDoPercentual, percentualDaPagina, type Aprendizado, type Livro } from '@/lib/leitura/livros';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';

const dataBr = (dia: string) => dia.split('-').reverse().join('/');
const guardar = (livro: Livro, aprendizados: Aprendizado[]) => useAppStore.getState().updateBook(livro.id, { aprendizados });

/** O que a pessoa tirou do livro, com as palavras dela. Novo, ou a correção de um que já existe. Não paga pontos. */
export function EscreverAprendizado({ livro, aprendizado, aoTerminar }: { livro: Livro; aprendizado?: Aprendizado; aoTerminar?: () => void }) {
  const percentual = emPercentual(livro);
  const naTela = (valor: number) => String(percentual ? percentualDaPagina(valor, livro.paginas) : valor);
  const [texto, setTexto] = useState(aprendizado?.texto ?? '');
  const [ponto, setPonto] = useState(aprendizado?.pagina ? naTela(aprendizado.pagina) : '');
  const [erro, setErro] = useState('');
  const [guardado, setGuardado] = useState(false);

  return <form className="biblioteca-citacao" onSubmit={event => {
    event.preventDefault();
    if (!texto.trim()) return;
    try {
      // Sem mexer no ponto, a página guardada fica exata: ida e volta pelo percentual arredonda.
      const pagina = !ponto.trim() ? undefined : aprendizado?.pagina && ponto === naTela(aprendizado.pagina) ? aprendizado.pagina
        : percentual ? Math.max(1, paginaDoPercentual(Number(ponto), livro.paginas)) : Number(ponto);
      const escrito: Aprendizado = { id: aprendizado?.id ?? crypto.randomUUID(), texto: texto.trim(), dia: aprendizado?.dia ?? dailyDateKey(new Date()), ...(pagina ? { pagina } : {}) };
      const atuais = livro.aprendizados ?? [];
      guardar(livro, aprendizado ? atuais.map(item => item.id === aprendizado.id ? escrito : item) : [...atuais, escrito]);
      setErro('');
      if (!aprendizado) { setTexto(''); setPonto(''); setGuardado(true); }
      aoTerminar?.();
    } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível guardar.'); }
  }}>
    <label>{aprendizado ? 'O que aprendi' : 'O que você aprendeu ou pensou'}<textarea rows={4} maxLength={APRENDIZADO_MAX} value={texto} onChange={event => { setTexto(event.target.value); setGuardado(false); }} /></label>
    <label>{percentual ? 'Em que ponto, em % (opcional)' : 'Página (opcional)'}<input type="number" inputMode="numeric" min={percentual ? 0 : 1} max={percentual ? 100 : livro.paginas} value={ponto} onChange={event => setPonto(event.target.value)} /></label>
    <div className="biblioteca-acoes" data-curto="">
      <button type="submit" className="ds-botao" data-tipo="secundario" disabled={!texto.trim()}>{aprendizado ? 'Salvar' : 'Guardar aprendizado'}</button>
      {aprendizado && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoTerminar}>Cancelar</button>}
    </div>
    <p className="biblioteca-guardado" role="status">{guardado ? 'Guardado no livro.' : ''}</p>
    {erro && <p className="biblioteca-erro" role="alert">{erro}</p>}
  </form>;
}

function Item({ livro, aprendizado }: { livro: Livro; aprendizado: Aprendizado }) {
  const [modo, setModo] = useState<'ler' | 'editar' | 'apagar'>('ler');
  const comeco = aprendizado.texto.slice(0, 40);
  if (modo === 'editar') return <li className="biblioteca-trecho"><EscreverAprendizado livro={livro} aprendizado={aprendizado} aoTerminar={() => setModo('ler')} /></li>;
  const ponto = aprendizado.pagina ? emPercentual(livro) ? `${percentualDaPagina(aprendizado.pagina, livro.paginas)}% · ` : `Página ${aprendizado.pagina} · ` : '';
  return <li className="biblioteca-trecho">
    <p className="biblioteca-aprendizado">{aprendizado.texto}</p>
    <span>{ponto}{dataBr(aprendizado.dia)}</span>
    {modo === 'apagar'
      ? <div className="biblioteca-acoes" data-curto="" role="group" aria-label="Apagar este aprendizado?">
        <span>Apagar? Não dá para desfazer.</span>
        <button type="button" className="ds-botao" data-tipo="secundario" autoFocus onClick={() => setModo('ler')}>Manter</button>
        <button type="button" className="ds-botao" data-tipo="perigo" onClick={() => guardar(livro, (livro.aprendizados ?? []).filter(item => item.id !== aprendizado.id))}>Apagar</button>
      </div>
      : <div className="biblioteca-acoes">
        <button type="button" className="ds-elo" aria-label={`Editar o aprendizado: ${comeco}`} onClick={() => setModo('editar')}><PencilLine size={16} aria-hidden="true" />Editar</button>
        <button type="button" className="ds-elo" aria-label={`Apagar o aprendizado: ${comeco}`} onClick={() => setModo('apagar')}><Trash2 size={16} aria-hidden="true" />Apagar</button>
      </div>}
  </li>;
}

/** Na ficha do livro: o que se aprendeu com ele, do mais novo ao mais antigo. Aberto quando já há algo escrito. */
export function Aprendizados({ livro }: { livro: Livro }) {
  const lista = livro.aprendizados ?? [];
  const [aberto, setAberto] = useState(lista.length > 0);
  return <details className="biblioteca-ritmo" open={aberto} onToggle={event => setAberto(event.currentTarget.open)}>
    <summary>O que aprendi{lista.length ? ` (${lista.length})` : ''}</summary>
    {lista.length > 0 && <ul className="biblioteca-aprendizados">{[...lista].reverse().map(item => <Item key={item.id} livro={livro} aprendizado={item} />)}</ul>}
    <EscreverAprendizado livro={livro} />
  </details>;
}
