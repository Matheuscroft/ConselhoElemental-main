import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, Bell, BellOff, Check, Plus, Volume2, VolumeX, X } from 'lucide-react';
import { toast } from 'sonner';
import { ELEMENTS, formatTime } from '@/constants';
import { useSino } from '@/components/foco/useSino';
import { useTelaAcesa } from '@/components/foco/useTelaAcesa';
import { numero, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { letrasDoSigilo } from '@/lib/altar/camada';
import { cenaDoPasso, escritosNaNota, lembraAFrase, lembraODesenho, luzesDoRitual, pedeDesenho, type Cena } from '@/lib/altar/cena';
import { ehCerimonia, luzDoObjeto } from '@/lib/altar/cerimonia';
import { ciclosDoRitual } from '@/lib/altar/ciclos';
import { LIMITES_DO_CIRCULO } from '@/lib/altar/circulos';
import { LIMITES, caminhosDe, minutosDosPassos, nomeDoPasso, type Passo, type Ritual, type Sentir } from '@/lib/altar/tipos';
import { RITMOS, faseDaRespiracao } from '@/lib/chakras/praticas';
import { guiaDoPasso } from '@/lib/sopro/ligacoes';
import { falaEm, noAr, ritmoDe, totalDe } from '@/lib/sopro/sessao';
import { useAppStore } from '@/stores/appStore';
import { CenaDoRitual } from './CenaDoRitual';
import { CampoDeMinutos, EscolhaDoSentir } from './comum';
import { DesenhoDoSigilo } from './DesenhoDoSigilo';
import { EscritaNoRitual } from './EscritaNoRitual';
import { fazer } from './fazer';
import { Marca } from './Marca';
import { SepareAntes } from './Materiais';
import { ObjetoNaLuz, type ObjetoDaCerimonia } from './ObjetoNaLuz';
import { criarSom } from './som-ritual';

/** O toque no começo e no fim do tempo e, no ritual, o som de cada cena. Desligado até a pessoa pedir, e guardado só neste aparelho. */
const CHAVE_DO_SINO = 'altar-sino';
const lerSino = () => { try { return localStorage.getItem(CHAVE_DO_SINO) === 'sim'; } catch { return false; } };
const guardarSino = (ligado: boolean) => { try { localStorage.setItem(CHAVE_DO_SINO, ligado ? 'sim' : 'nao'); } catch { /* fica só nesta tela */ } };

/** As repetições de um passo, a um toque: terço, japamala, 3, 7, 9 ou 108. Passar do número não é erro. */
function Contador({ vezes }: { vezes: number }) {
  const [feitas, setFeitas] = useState(0);
  return <div className="altar-tempo">
    <button type="button" className="altar-conta" onClick={() => setFeitas(feitas + 1)} aria-label={`Contar uma vez. ${feitas} de ${vezes}`} style={{ '--altar-parte': Math.min(1, feitas / vezes) } as CSSProperties}><strong>{feitas}</strong><small>de {vezes}</small><Plus size={16} aria-hidden="true" /></button>
    {feitas > 0 && <button type="button" className="ds-elo" onClick={() => setFeitas(feitas - 1)}>Tirar uma</button>}
    {feitas >= vezes && <p role="status">Completou. Siga quando quiser.</p>}
  </div>;
}

/**
 * O tempo de um passo, pelo relógio do aparelho. É só companhia: a pessoa segue quando quiser. O ritmo do ar é o suave dos Chakras, e
 * uma respiração sem minutos segue até a pessoa parar. No ritual, o som é escolhido uma vez só (`som`) e a cena acompanha o ar.
 * Com um guia do Sopro no passo (ADR-039), valem o ritmo ou as falas dele, e a respiração termina soltando o ar.
 */
export function Tempo({ passo, som, aoRespirar }: { passo: Pick<Passo, 'tipo' | 'minutos' | 'guia' | 'elemento'>; som?: boolean; aoRespirar?: (sopro: number) => void }) {
  const guia = guiaDoPasso(passo), doGuia = guia && ritmoDe(guia, passo.elemento ?? 'ar'), falas = doGuia ? undefined : guia?.falas, minutos = passo.minutos ?? (falas ? guia!.min[0] : 0);
  const respirar = !!doGuia || passo.tipo === 'respiracao', livre = respirar && !minutos, total = livre ? Infinity : doGuia ? totalDe(minutos, doGuia) : minutos * 60;
  const [desde, setDesde] = useState<number | null>(null), [agora, setAgora] = useState(0), { preparar, tocar } = useSino(), [meuSino, setMeuSino] = useState(lerSino), sino = som ?? meuSino;
  const segundos = desde === null ? 0 : Math.min(total, (agora - desde) / 1000), fim = desde !== null && segundos >= total, correndo = desde !== null && !fim, ritmo = RITMOS[0], ar = faseDaRespiracao(ritmo, segundos), arDoGuia = doGuia && noAr(doGuia, segundos), sobe = arDoGuia ? arDoGuia.sobe : ar.fase === 'inspirar';
  useEffect(() => { if (!correndo) return; const bater = window.setInterval(() => setAgora(Date.now()), 250); return () => window.clearInterval(bater); }, [correndo]);
  // Só no instante em que o tempo acaba: trocar o sino depois não toca de novo.
  const avisar = useRef(() => {});
  useEffect(() => { avisar.current = () => { if (sino) tocar(396, 3, .28); }; });
  useEffect(() => { if (fim) avisar.current(); }, [fim]);
  const sopro = !respirar || !correndo ? 0 : sobe ? 1 : -1;
  useEffect(() => { aoRespirar?.(sopro); return () => aoRespirar?.(0); }, [aoRespirar, sopro]);
  if (!total) return null;
  return <div className="altar-tempo">
    {respirar && <i className="altar-sopro" data-guia={doGuia ? '' : undefined} data-fase={correndo ? sobe ? 'inspirar' : 'soltar' : 'parada'} style={{ '--altar-passo': `${doGuia && arDoGuia ? doGuia[arDoGuia.fase].segundos : ritmo.inspirar}s`, '--altar-ate': correndo && doGuia && arDoGuia ? .7 + doGuia[arDoGuia.fase].ar * .45 : .7 } as CSSProperties} aria-hidden="true" />}
    {respirar && correndo && <p aria-live="polite">{arDoGuia ? arDoGuia.texto : sobe ? 'Inspire' : 'Solte'}</p>}
    {falas && correndo && <p className="altar-fala" aria-live="polite">{falas[falaEm(falas.length, segundos, total)]}</p>}
    {guia && desde === null && <p className="liceu-nota">{[`${guia.nome}, no Sopro.`, guia.como, guia.cuidado].filter(Boolean).join(' ')}</p>}
    {fim ? <p role="status">O tempo passou. Siga quando quiser.</p>
      : correndo ? livre ? <button type="button" className="ds-elo" onClick={() => setDesde(null)}>Parar</button> : <p className="altar-relogio" role="timer">{formatTime(Math.ceil(total - segundos))}</p>
        : <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { const inicio = Date.now(); if (sino) { preparar(); window.setTimeout(() => tocar(528, 2.4, .24), 60); } setAgora(inicio); setDesde(inicio); }}>{livre ? 'Respirar junto' : guia ? `Começar, ${minutos} min` : `Contar ${minutos} min`}</button>}
    {som === undefined && !fim && <button type="button" className="ds-elo" aria-pressed={sino} onClick={() => { guardarSino(!sino); if (!sino) preparar(); setMeuSino(!sino); }}>{sino ? <Bell size={16} aria-hidden="true" /> : <BellOff size={16} aria-hidden="true" />}{sino ? 'Com sino' : 'Sem sino'}</button>}
  </div>;
}

const ENTRADA = -1;
/** Um ritual que traz a própria tela, como os da magia cerimonial: o fundo, o que vai abaixo do texto e o tempo. No resto, vale o de sempre. */
export interface RitualComPalco { minutos: number; palco: (i: number) => ReactNode; entrada: (som: boolean, trocarSom: () => void) => ReactNode; passo: (i: number, som: boolean, seguir: () => void) => ReactNode }
/**
 * O ritual em tela cheia: a entrada, um passo por vez sobre a cena dele, o fecho e, por fim, o que anotar. Todo passo pode ser pulado, e
 * nada do que se escreve ou desenha fica guardado sem a pessoa anotar.
 */
export function FazerRitual({ ritual, guiado, objeto, grupo, aoConcluir, perguntarComigo, aoFechar }: { ritual: Ritual; guiado?: RitualComPalco; /** O encontro de um círculo (ADR-038): anota no diário e, se a pessoa quiser, conta ao grupo. */ grupo?: { nome: string; aoContar: (palavra: string) => Promise<void> }; /** O objeto que se consagra ou renova com ele: fica na tela e se acende a cada passo. */ objeto?: ObjetoDaCerimonia; /** Depois do diário: guardar ou renovar o objeto. */ aoConcluir?: (dia: string, comigo: boolean) => void; perguntarComigo?: boolean; aoFechar: () => void }) {
  const daCoisa = ehCerimonia(ritual) ? 'da cerimônia' : ritual.feitico ? 'do feitiço' : 'do ritual', total = ritual.passos.length, FECHO = total, ANOTAR = total + 1, [i, setI] = useState(ENTRADA), passo: Passo | undefined = ritual.passos[i], guia = useRef<HTMLParagraphElement>(null), palco = useRef<HTMLDivElement>(null);
  const [nota, setNota] = useState<string>(), [sentir, setSentir] = useState<Sentir>(), [erro, setErro] = useState(''), [dia, setDia] = useState(() => dailyDateKey(new Date())), [minutos, setMinutos] = useState(() => String(guiado?.minutos || minutosDosPassos(ritual.passos) || ''));
  const [escritos, setEscritos] = useState<Record<string, string>>({}), [tracos, setTracos] = useState<number[][]>([]), [guardarDesenho, setGuardarDesenho] = useState(true), [sopro, setSopro] = useState(0), [som, setSom] = useState(lerSino), [pedir, confirmacao] = useConfirmar();
  const itens = useAppStore(state => state.altarItens), escrito = nota ?? escritosNaNota(ritual.passos, escritos), luzes = useMemo(() => luzesDoRitual(ritual.passos), [ritual.passos]);
  const cena: Cena = passo ? cenaDoPasso(passo) : i === ENTRADA ? { id: 'estrelas' } : { id: 'fecho' };
  // O que já se escreveu antes deste passo: volta quando ele fala da frase, e dá as letras do símbolo.
  const antes = ritual.passos.slice(0, Math.max(0, i)).map(outro => escritos[outro.id]?.trim()).filter(Boolean).at(-1), comDesenho = !!passo && pedeDesenho(passo.texto);
  // O que a pessoa escreveu que o elemento é para ela, no caminho deste ritual.
  const sentido = passo?.elemento && caminhosDe(itens).find(caminho => caminho.id === ritual.caminhoId)?.elementos?.[passo.elemento];
  const jardim = useAppStore(state => state.jardimItens), plantas = (ritual.plantaIds ?? []).flatMap(id => jardim.find(item => item.kind === 'planta' && item.id === id) ?? []).map(planta => planta.kind === 'planta' ? planta.nome : '');
  // Os ciclos ligados aos passos já vêm marcados; a pessoa tira o que não fez.
  const habits = useAppStore(state => state.habits), ligados = ciclosDoRitual(ritual.passos, habits, dia), [fora, setFora] = useState<string[]>([]), [contar, setContar] = useState(true), [comigo, setComigo] = useState(true), [palavra, setPalavra] = useState('');
  useTelaAcesa(true);
  const sons = useRef<ReturnType<typeof criarSom> | null>(null);
  useEffect(() => () => { sons.current?.desmontar(); sons.current = null; }, []);
  useEffect(() => { if (som) (sons.current ??= criarSom()).ir(cena.id); else sons.current?.calar(); }, [som, cena.id]);
  useEffect(() => { palco.current?.scrollTo({ top: 0 }); guia.current?.focus({ preventScroll: true }); }, [i]);
  const trocarSom = () => { guardarSino(!som); setSom(!som); };
  const sair = () => { if (tracos.length || escrito.trim()) pedir({ titulo: `Sair ${daCoisa}?`, texto: 'O que você escreveu ou desenhou aqui não fica guardado.', acao: 'Sair', aoConfirmar: aoFechar }); else aoFechar(); };
  const concluir = () => {
    const falha = tentar(() => {
      if (grupo) { useAppStore.getState().registrarRitualDoCirculo(ritual, { dia, nota: escrito, sentir, minutos: numero(minutos) }); return; }
      if (!itens.some(item => item.id === ritual.id)) useAppStore.getState().registrarPronto(ritual, { dia, nota: escrito, sentir, minutos: numero(minutos) });
      else useAppStore.getState().registrarRitual(ritual.id, { dia, nota: escrito, sentir, minutos: numero(minutos), ciclos: ligados.filter(ciclo => !fora.includes(ciclo.id)).map(ciclo => ciclo.id) });
      aoConcluir?.(dia, !!perguntarComigo && comigo);
    });
    setErro(falha);
    if (falha) return;
    // Depois do diário, para uma falha no desenho não anotar o ritual duas vezes.
    if (tracos.length && guardarDesenho) fazer(() => useAppStore.getState().guardarSigilo({ nome: ritual.nome, tracos }));
    if (grupo && contar) void grupo.aoContar(palavra); else if (!perguntarComigo) toast(objeto ? `Anotado no diário, e na ficha de "${objeto.nome}".` : 'Anotado no diário.');
    aoFechar();
  };
  const tempo = guiado?.minutos ?? minutosDosPassos(ritual.passos);
  return <Dialog open onOpenChange={aberto => { if (!aberto) sair(); }}>
    <DialogContent showCloseButton={false} onOpenAutoFocus={evento => { evento.preventDefault(); (guia.current ?? palco.current)?.focus({ preventScroll: true }); }} className="elemental-system liceu modulo-altar altar-ritual" data-cena={cena.id} data-guiado={guiado ? '' : undefined} data-anotar={i === ANOTAR ? '' : undefined} data-escrita={passo?.tipo === 'escrita' ? '' : undefined} data-element={passo?.elemento ?? 'agua'}>
      {guiado ? <div className="altar-ritual-cena">{guiado.palco(i)}</div> : <CenaDoRitual cena={cena} luzes={luzes} sopro={sopro} />}
      <div className="altar-ritual-topo">
        <button type="button" aria-label={`Sair ${daCoisa}`} onClick={sair}><X size={20} aria-hidden="true" /></button>
        <div className="altar-andamento" aria-hidden="true">{ritual.passos.map((outro, n) => <i key={outro.id} data-feito={n < i ? '' : undefined} data-agora={n === i ? '' : undefined} />)}</div>
        <button type="button" aria-label="Som" aria-pressed={som} onClick={trocarSom}>{som ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}</button>
      </div>
      <div ref={palco} tabIndex={-1} className="altar-palco">
        <DialogHeader className={i === ENTRADA ? 'altar-ritual-nome' : 'sr-only'}><DialogTitle>{ritual.nome}</DialogTitle><DialogDescription>{passo ? `Passo ${i + 1} de ${total}` : i === ENTRADA ? `${total} ${total === 1 ? 'passo' : 'passos'}${tempo ? `, ${tempo} min` : ''}` : `Fim ${daCoisa}`}</DialogDescription></DialogHeader>
        {objeto && i !== ANOTAR && <ObjetoNaLuz objeto={objeto} luz={i === ENTRADA ? 0 : luzDoObjeto(i, total)} />}
        {i === ENTRADA ? <div className="altar-cena" key="entrada">
          {ritual.intencao && <p ref={guia} tabIndex={-1} className="altar-guia">{ritual.intencao}</p>}
          {ritual.marca && !objeto && <div className="altar-marca-grande"><Marca marca={ritual.marca} /></div>}
          {ritual.materiais && <SepareAntes materiais={ritual.materiais} />}
          {ritual.associacoes && <p className="liceu-nota">Associações: {ritual.associacoes.join(', ')}</p>}
          {guiado?.entrada(som, trocarSom)}
          {plantas.length > 0 && <p className="liceu-nota">Do seu Jardim: {plantas.join(', ')}</p>}
        </div> : passo ? <div className="altar-cena" key={passo.id}>
          {!guiado && <small>{nomeDoPasso(passo.tipo)}</small>}
          <p ref={guia} tabIndex={-1} className="altar-guia">{passo.texto}</p>
          {sentido && passo.elemento && <p className="altar-sentido">{ELEMENTS[passo.elemento].name}, para você: {sentido}</p>}
          {!guiado && passo.tipo === 'visualizacao' && <p className="liceu-nota">Não veio imagem? Vale um som, uma sensação ou uma palavra.</p>}
          {!guiado && passo.tipo === 'palavra' && !/voz|silêncio/i.test(passo.texto) && <p className="liceu-nota">Vale em voz alta, baixinho ou só por dentro.</p>}
          {passo.tipo !== 'escrita' && antes && lembraAFrase(passo.texto) && <blockquote className="altar-frase">{antes}</blockquote>}
          {passo.tipo !== 'escrita' && tracos.length > 0 && lembraODesenho(passo.texto) && <div className="altar-ritual-desenho" role="img" aria-label="O seu desenho"><DesenhoDoSigilo tracos={tracos} /></div>}
          {passo.tipo !== 'escrita' && !tracos.length && ritual.marca && lembraODesenho(passo.texto) && <div className="altar-ritual-desenho altar-ritual-marca"><Marca marca={ritual.marca} /></div>}
          {passo.tipo === 'escrita' && <EscritaNoRitual texto={escritos[passo.id] ?? ''} aoEscrever={texto => setEscritos({ ...escritos, [passo.id]: texto })} tracos={tracos} aoDesenhar={setTracos} letras={comDesenho && antes ? letrasDoSigilo(antes) : undefined} comecarDesenhando={comDesenho} />}
          {passo.vezes && <Contador vezes={passo.vezes} />}
          {guiado ? guiado.passo(i, som, () => setI(i + 1)) : <Tempo passo={passo} som={som} aoRespirar={setSopro} />}
        </div> : i === FECHO ? <div className="altar-cena" key="fecho">
          <p ref={guia} tabIndex={-1} className="altar-guia altar-feito">Está feito.</p>
          <p className="liceu-nota">{perguntarComigo ? 'Fique um instante. Depois, ele vai para o seu altar.' : 'Fique um instante antes de seguir.'}</p>
        </div> : <div className="altar-cena altar-anotar" key="anotar">
          <p ref={guia} tabIndex={-1} className="altar-guia">Para o diário</p>
          <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" required max={dailyDateKey(new Date())} value={dia} onChange={setDia} /></label>
          {ligados.length > 0 && <div role="group" aria-labelledby="altar-ciclos-do-ritual"><div className="ds-campo"><span id="altar-ciclos-do-ritual">Marcar também nos Ciclos</span></div>
            {ligados.map(ciclo => <label key={ciclo.id} className="altar-marcar"><input type="checkbox" disabled={ciclo.feito} checked={ciclo.feito || !fora.includes(ciclo.id)} onChange={e => setFora(e.target.checked ? fora.filter(id => id !== ciclo.id) : [...fora, ciclo.id])} /><span>{ciclo.nome}{ciclo.feito && <small> Já marcado neste dia.</small>}</span></label>)}
          </div>}
          <CampoDeMinutos valor={minutos} aoMudar={setMinutos} />
          <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={3} maxLength={LIMITES.nota} value={escrito} onChange={e => setNota(e.target.value)} />{nota === undefined && escrito && <small>Veio do que você escreveu no ritual. Apague o que não quiser guardar.</small>}</label>
          {tracos.length > 0 && <label className="altar-marcar altar-guardar-desenho"><input type="checkbox" checked={guardarDesenho} onChange={e => setGuardarDesenho(e.target.checked)} /><DesenhoDoSigilo tracos={tracos} /><span>Guardar o desenho em Sigilos</span></label>}
          <EscolhaDoSentir valor={sentir} aoMudar={setSentir} />
          {perguntarComigo && <label className="altar-marcar"><input type="checkbox" checked={comigo} onChange={e => setComigo(e.target.checked)} /><span>Ele está comigo neste dia</span></label>}
          {grupo && <div className="circulo-contar" role="group" aria-labelledby="circulo-contar">
            <label className="altar-marcar"><input type="checkbox" checked={contar} onChange={e => setContar(e.target.checked)} /><span id="circulo-contar">Contar em “{grupo.nome}” que eu estive</span></label>
            {contar && <label className="ds-campo"><span>Uma palavra para o círculo (opcional)</span><input value={palavra} maxLength={LIMITES_DO_CIRCULO.palavra} onChange={e => setPalavra(e.target.value)} /></label>}
            <p className="liceu-nota">O círculo vê só isto. A nota e como você ficou são suas.</p>
          </div>}
          {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        </div>}
      </div>
      <div className="altar-pe">
        {i === ENTRADA ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setI(ANOTAR)}>Já fiz, só anotar</button>
          : <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setI(i - 1)}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>}
        {i === ANOTAR ? <button type="button" className="ds-botao" data-tipo="primario" onClick={concluir}><Check size={16} aria-hidden="true" />{perguntarComigo ? 'Pôr no altar' : 'Anotar no diário'}</button>
          : <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setI(i + 1)}>{i === ENTRADA ? 'Começar' : i === total - 1 ? 'Encerrar' : 'Seguir'}</button>}
      </div>
      {confirmacao}
    </DialogContent>
  </Dialog>;
}
