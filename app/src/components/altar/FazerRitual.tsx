import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { toast } from 'sonner';
import { ELEMENTS, formatTime } from '@/constants';
import { numero, tentar } from '@/components/liceu/comum';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { LIMITES, caminhosDe, minutosDosPassos, nomeDoPasso, type Consagrado, type Passo, type Ritual, type Sentir } from '@/lib/altar/tipos';
import { RITMOS, faseDaRespiracao } from '@/lib/chakras/praticas';
import { useAppStore } from '@/stores/appStore';
import { CampoDeMinutos, EscolhaDoSentir } from './comum';

/** O tempo de um passo, pelo relógio do aparelho. É só companhia: a pessoa segue quando quiser. O ritmo do ar é o suave dos Chakras. */
export function Tempo({ passo }: { passo: Pick<Passo, 'tipo' | 'minutos'> }) {
  const [desde, setDesde] = useState<number | null>(null), [agora, setAgora] = useState(0), total = (passo.minutos ?? 0) * 60;
  const segundos = desde === null ? 0 : Math.min(total, (agora - desde) / 1000), fim = desde !== null && segundos >= total, correndo = desde !== null && !fim, respirar = passo.tipo === 'respiracao';
  useEffect(() => { if (!correndo) return; const bater = window.setInterval(() => setAgora(Date.now()), 250); return () => window.clearInterval(bater); }, [correndo]);
  const ritmo = RITMOS[0], ar = faseDaRespiracao(ritmo, segundos);
  if (!total) return null;
  return <div className="altar-tempo">
    {respirar && <i className="altar-sopro" data-fase={correndo ? ar.fase : 'parada'} style={{ '--altar-passo': `${ritmo.inspirar}s` } as CSSProperties} aria-hidden="true" />}
    {respirar && correndo && <p aria-live="polite">{ar.fase === 'inspirar' ? 'Inspire' : 'Solte'}</p>}
    {fim ? <p role="status">O tempo passou. Siga quando quiser.</p>
      : correndo ? <p className="altar-relogio" role="timer">{formatTime(Math.ceil(total - segundos))}</p>
        : <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { const inicio = Date.now(); setAgora(inicio); setDesde(inicio); }}>Contar {passo.minutos} min</button>}
  </div>;
}

/** O ritual em tela cheia, um passo por vez. Todo passo pode ser pulado; no fim, a pessoa anota se quiser. */
export function FazerRitual({ ritual, objeto, aoFechar }: { ritual: Ritual; /** O objeto que se consagra ou renova com ele. */ objeto?: Consagrado; aoFechar: () => void }) {
  const [i, setI] = useState(0), [nota, setNota] = useState(''), [sentir, setSentir] = useState<Sentir>(), [erro, setErro] = useState(''), [dia, setDia] = useState(() => dailyDateKey(new Date())), [minutos, setMinutos] = useState(() => String(minutosDosPassos(ritual.passos) || '')), guia = useRef<HTMLParagraphElement>(null);
  const passo: Passo | undefined = ritual.passos[i], total = ritual.passos.length, itens = useAppStore(state => state.altarItens);
  // O que a pessoa escreveu que o elemento é para ela, no caminho deste ritual.
  const sentido = passo?.elemento && caminhosDe(itens).find(caminho => caminho.id === ritual.caminhoId)?.elementos?.[passo.elemento];
  useEffect(() => { guia.current?.focus({ preventScroll: true }); }, [i]);
  const concluir = () => { const falha = tentar(() => { useAppStore.getState().registrarRitual(ritual.id, { dia, nota, sentir, minutos: numero(minutos) }); if (objeto) useAppStore.getState().renovarConsagrado(objeto.id, dia); }); setErro(falha); if (!falha) { toast(objeto ? `Anotado no diário, e na ficha de "${objeto.nome}".` : 'Anotado no diário.'); aoFechar(); } };
  return <Dialog open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela modulo-altar ds-folha altar-janela" data-element={passo?.elemento ?? 'agua'}>
      <DialogHeader><DialogTitle>{ritual.nome}</DialogTitle><DialogDescription>{passo ? `Passo ${i + 1} de ${total}${ritual.intencao ? ` · ${ritual.intencao}` : ''}` : 'Fim do ritual'}</DialogDescription></DialogHeader>
      <div className="altar-andamento" aria-hidden="true">{ritual.passos.map((outro, n) => <i key={outro.id} data-feito={n < i ? '' : undefined} data-agora={n === i ? '' : undefined} />)}</div>
      {passo ? <div className="altar-cena" key={passo.id}>
        <small>{nomeDoPasso(passo.tipo)}</small>
        <p ref={guia} tabIndex={-1} className="altar-guia">{passo.texto}</p>
        {sentido && passo.elemento && <p className="altar-sentido">{ELEMENTS[passo.elemento].name}, para você: {sentido}</p>}
        {i === 0 && objeto && <p className="liceu-nota">Com você: {objeto.nome}</p>}
        {i === 0 && ritual.associacoes && <p className="liceu-nota">Associações: {ritual.associacoes.join(', ')}</p>}
        {passo.tipo === 'visualizacao' && <p className="liceu-nota">Não veio imagem? Vale um som, uma sensação ou uma palavra.</p>}
        <Tempo passo={passo} />
        {i === 0 && <button type="button" className="ds-elo" onClick={() => setI(total)}>Já fiz, só anotar</button>}
      </div> : <div className="altar-cena">
        <p ref={guia} tabIndex={-1} className="altar-guia">Fique um instante antes de seguir.</p>
        <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" required max={dailyDateKey(new Date())} value={dia} onChange={setDia} /></label>
        <CampoDeMinutos valor={minutos} aoMudar={setMinutos} />
        <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={3} maxLength={LIMITES.nota} value={nota} onChange={e => setNota(e.target.value)} /></label>
        <EscolhaDoSentir valor={sentir} aoMudar={setSentir} />
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      </div>}
      <div className="altar-pe">
        {i > 0 ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setI(i - 1)}><ArrowLeft size={16} aria-hidden="true" />Voltar</button> : <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Sair</button>}
        {passo ? <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setI(i + 1)}>{i === total - 1 ? 'Encerrar' : 'Seguir'}</button>
          : <button type="button" className="ds-botao" data-tipo="primario" onClick={concluir}><Check size={16} aria-hidden="true" />Anotar no diário</button>}
      </div>
    </DialogContent>
  </Dialog>;
}
