import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, Bell, BellOff, Check, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { ELEMENTS, formatTime } from '@/constants';
import { useSino } from '@/components/foco/useSino';
import { numero, tentar } from '@/components/liceu/comum';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ciclosDoRitual } from '@/lib/altar/ciclos';
import { LIMITES_DO_CIRCULO } from '@/lib/altar/circulos';
import { LIMITES, caminhosDe, minutosDosPassos, nomeDoPasso, type Consagrado, type Passo, type Ritual, type Sentir } from '@/lib/altar/tipos';
import { RITMOS, faseDaRespiracao } from '@/lib/chakras/praticas';
import { useAppStore } from '@/stores/appStore';
import { CampoDeMinutos, EscolhaDoSentir } from './comum';

/** O toque no começo e no fim do tempo. Desligado até a pessoa pedir, e guardado só neste aparelho. */
const CHAVE_DO_SINO = 'altar-sino';
const lerSino = () => { try { return localStorage.getItem(CHAVE_DO_SINO) === 'sim'; } catch { return false; } };

/** As repetições de um passo, a um toque: terço, japamala, 3, 7, 9 ou 108. Passar do número não é erro. */
function Contador({ vezes }: { vezes: number }) {
  const [feitas, setFeitas] = useState(0);
  return <div className="altar-tempo">
    <button type="button" className="altar-conta" onClick={() => setFeitas(feitas + 1)} aria-label={`Contar uma vez. ${feitas} de ${vezes}`} style={{ '--altar-parte': Math.min(1, feitas / vezes) } as CSSProperties}><strong>{feitas}</strong><small>de {vezes}</small><Plus size={16} aria-hidden="true" /></button>
    {feitas > 0 && <button type="button" className="ds-elo" onClick={() => setFeitas(feitas - 1)}>Tirar uma</button>}
    {feitas >= vezes && <p role="status">Completou. Siga quando quiser.</p>}
  </div>;
}

/** O tempo de um passo, pelo relógio do aparelho. É só companhia: a pessoa segue quando quiser. O ritmo do ar é o suave dos Chakras. */
export function Tempo({ passo }: { passo: Pick<Passo, 'tipo' | 'minutos'> }) {
  const [desde, setDesde] = useState<number | null>(null), [agora, setAgora] = useState(0), total = (passo.minutos ?? 0) * 60;
  const segundos = desde === null ? 0 : Math.min(total, (agora - desde) / 1000), fim = desde !== null && segundos >= total, correndo = desde !== null && !fim, respirar = passo.tipo === 'respiracao', { preparar, tocar } = useSino(), [sino, setSino] = useState(lerSino);
  useEffect(() => { if (!correndo) return; const bater = window.setInterval(() => setAgora(Date.now()), 250); return () => window.clearInterval(bater); }, [correndo]);
  // Só no instante em que o tempo acaba: trocar o sino depois não toca de novo.
  const avisar = useRef(() => {});
  useEffect(() => { avisar.current = () => { if (sino) tocar(396, 3, .28); }; });
  useEffect(() => { if (fim) avisar.current(); }, [fim]);
  const trocarSino = () => { try { localStorage.setItem(CHAVE_DO_SINO, sino ? 'nao' : 'sim'); } catch { /* fica só nesta tela */ } if (!sino) preparar(); setSino(!sino); };
  const ritmo = RITMOS[0], ar = faseDaRespiracao(ritmo, segundos);
  if (!total) return null;
  return <div className="altar-tempo">
    {respirar && <i className="altar-sopro" data-fase={correndo ? ar.fase : 'parada'} style={{ '--altar-passo': `${ritmo.inspirar}s` } as CSSProperties} aria-hidden="true" />}
    {respirar && correndo && <p aria-live="polite">{ar.fase === 'inspirar' ? 'Inspire' : 'Solte'}</p>}
    {fim ? <p role="status">O tempo passou. Siga quando quiser.</p>
      : correndo ? <p className="altar-relogio" role="timer">{formatTime(Math.ceil(total - segundos))}</p>
        : <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { const inicio = Date.now(); if (sino) { preparar(); window.setTimeout(() => tocar(528, 2.4, .24), 60); } setAgora(inicio); setDesde(inicio); }}>Contar {passo.minutos} min</button>}
    {!fim && <button type="button" className="ds-elo" aria-pressed={sino} onClick={trocarSino}>{sino ? <Bell size={16} aria-hidden="true" /> : <BellOff size={16} aria-hidden="true" />}{sino ? 'Com sino' : 'Sem sino'}</button>}
  </div>;
}

/** O ritual em tela cheia, um passo por vez. Todo passo pode ser pulado; no fim, a pessoa anota se quiser. */
export function FazerRitual({ ritual, objeto, grupo, aoFechar }: { ritual: Ritual; /** O encontro de um círculo (ADR-038): anota no diário e, se a pessoa quiser, conta ao grupo. */ grupo?: { nome: string; aoContar: (palavra: string) => Promise<void> }; /** O objeto que se consagra ou renova com ele. */ objeto?: Consagrado; aoFechar: () => void }) {
  const [i, setI] = useState(0), [nota, setNota] = useState(''), [sentir, setSentir] = useState<Sentir>(), [erro, setErro] = useState(''), [dia, setDia] = useState(() => dailyDateKey(new Date())), [minutos, setMinutos] = useState(() => String(minutosDosPassos(ritual.passos) || '')), guia = useRef<HTMLParagraphElement>(null);
  const passo: Passo | undefined = ritual.passos[i], total = ritual.passos.length, itens = useAppStore(state => state.altarItens);
  // O que a pessoa escreveu que o elemento é para ela, no caminho deste ritual.
  const sentido = passo?.elemento && caminhosDe(itens).find(caminho => caminho.id === ritual.caminhoId)?.elementos?.[passo.elemento];
  const jardim = useAppStore(state => state.jardimItens), plantas = (ritual.plantaIds ?? []).flatMap(id => jardim.find(item => item.kind === 'planta' && item.id === id) ?? []).map(planta => planta.kind === 'planta' ? planta.nome : '');
  // Os ciclos ligados aos passos já vêm marcados; a pessoa tira o que não fez.
  const habits = useAppStore(state => state.habits), ligados = ciclosDoRitual(ritual.passos, habits, dia), [fora, setFora] = useState<string[]>([]), [contar, setContar] = useState(true), [palavra, setPalavra] = useState('');
  useEffect(() => { guia.current?.focus({ preventScroll: true }); }, [i]);
  const concluir = () => { const falha = tentar(() => { if (grupo) { useAppStore.getState().registrarRitualDoCirculo(ritual, { dia, nota, sentir, minutos: numero(minutos) }); return; } useAppStore.getState().registrarRitual(ritual.id, { dia, nota, sentir, minutos: numero(minutos), ciclos: ligados.filter(ciclo => !fora.includes(ciclo.id)).map(ciclo => ciclo.id) }); if (objeto) useAppStore.getState().renovarConsagrado(objeto.id, dia); }); setErro(falha); if (!falha) { if (grupo && contar) void grupo.aoContar(palavra); else toast(objeto ? `Anotado no diário, e na ficha de "${objeto.nome}".` : 'Anotado no diário.'); aoFechar(); } };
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
        {passo.vezes && <Contador vezes={passo.vezes} />}
        <Tempo passo={passo} />
        {i === 0 && plantas.length > 0 && <p className="liceu-nota">Do seu Jardim: {plantas.join(', ')}</p>}
        {i === 0 && <button type="button" className="ds-elo" onClick={() => setI(total)}>Já fiz, só anotar</button>}
      </div> : <div className="altar-cena">
        <p ref={guia} tabIndex={-1} className="altar-guia">Fique um instante antes de seguir.</p>
        <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" required max={dailyDateKey(new Date())} value={dia} onChange={setDia} /></label>
        {ligados.length > 0 && <div role="group" aria-labelledby="altar-ciclos-do-ritual"><div className="ds-campo"><span id="altar-ciclos-do-ritual">Marcar também nos Ciclos</span></div>
          {ligados.map(ciclo => <label key={ciclo.id} className="altar-marcar"><input type="checkbox" disabled={ciclo.feito} checked={ciclo.feito || !fora.includes(ciclo.id)} onChange={e => setFora(e.target.checked ? fora.filter(id => id !== ciclo.id) : [...fora, ciclo.id])} /><span>{ciclo.nome}{ciclo.feito && <small> Já marcado neste dia.</small>}</span></label>)}
        </div>}
        <CampoDeMinutos valor={minutos} aoMudar={setMinutos} />
        <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={3} maxLength={LIMITES.nota} value={nota} onChange={e => setNota(e.target.value)} /></label>
        <EscolhaDoSentir valor={sentir} aoMudar={setSentir} />
        {grupo && <div className="circulo-contar" role="group" aria-labelledby="circulo-contar">
          <label className="altar-marcar"><input type="checkbox" checked={contar} onChange={e => setContar(e.target.checked)} /><span id="circulo-contar">Contar em “{grupo.nome}” que eu estive</span></label>
          {contar && <label className="ds-campo"><span>Uma palavra para o círculo (opcional)</span><input value={palavra} maxLength={LIMITES_DO_CIRCULO.palavra} onChange={e => setPalavra(e.target.value)} /></label>}
          <p className="liceu-nota">O círculo vê só isto. A nota e como você ficou são suas.</p>
        </div>}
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
