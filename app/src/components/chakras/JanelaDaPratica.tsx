import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { PalcoDoTempo } from '@/components/foco/PalcoDoTempo';
import { useGiro } from '@/components/foco/PecaViva';
import { useSino } from '@/components/foco/useSino';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { chakraPorId, type ChakraId } from '@/lib/chakras/chakras';
import { PRATICAS, faseDaRespiracao, linhaDaMeditacao, roteiroDaMeditacao } from '@/lib/chakras/praticas';
import { continuarSessao, pausarSessao, ritmoDe, segundosDaSessao, sinoLigado, totalDaSessao, type SessaoDePratica } from '@/lib/chakras/sessao';
import { horaDoFim } from '@/lib/foco/ampulheta';
import { petalasDe } from './desenho';
import { IncensoVivo } from './IncensoVivo';
import '@/pages/liceu.css';

const canais = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(' ');
const ARO = 2 * Math.PI * 60;

/** Os segundos da prática, contados pelo relógio do aparelho: com a tela apagada o tempo continua certo. */
export function useSegundos(sessao: SessaoDePratica | null, passo = 200) {
  const [agora, setAgora] = useState(Date.now), correndo = sessao?.desde != null;
  useEffect(() => { if (!correndo) return; const bater = window.setInterval(() => setAgora(Date.now()), passo); return () => window.clearInterval(bater); }, [correndo, passo]);
  return sessao ? segundosDaSessao(sessao, agora) : 0;
}

/** A flor que respira: abre ao inspirar e recolhe ao soltar, com a brasa em volta marcando o tempo. Parada, fica aberta. */
function Flor({ chakra, fase, passo, parte }: { chakra: ChakraId; fase: 'inspirar' | 'soltar' | 'parada'; passo: number; parte: number }) {
  const petalas = petalasDe(chakra), a = parte * Math.PI * 2 - Math.PI / 2;
  return <div className="chak-flor" data-fase={fase} style={{ '--chak-passo': `${passo}s` } as CSSProperties} aria-hidden="true">
    <i />
    <svg viewBox="-54 -54 108 108" focusable="false">
      {petalas.map(({ d }) => <path key={d} d={d} fill={`url(#chak-g-${chakra})`} stroke="#04060b" strokeWidth="1.4" />)}
      <path d={petalas.map(({ veio }) => veio).join('')} fill="#fffdf2" opacity=".34" />
    </svg>
    <b />
    <svg className="chak-aro-do-tempo" viewBox="-66 -66 132 132" focusable="false">
      <circle r="60" /><circle r="60" data-feito transform="rotate(-90)" strokeDasharray={`${ARO * parte} ${ARO}`} />
      <g transform={`translate(${60 * Math.cos(a)} ${60 * Math.sin(a)})`}><circle r="5.5" data-halo /><circle r="2.2" data-brasa /></g>
    </svg>
  </div>;
}

function Dentro({ sessao, aoMudar, aoAnotar, aoEncerrar }: { sessao: SessaoDePratica; aoMudar: (sessao: SessaoDePratica) => void; aoAnotar: () => void; aoEncerrar: () => void }) {
  const { chakra, pratica } = sessao, { nome, cor } = chakraPorId(chakra)!, respirar = pratica === 'respiracao', total = totalDaSessao(sessao), ritmo = ritmoDe(sessao);
  const segundos = useSegundos(sessao), fim = segundos >= total, correndo = sessao.desde !== null && !fim, resta = Math.ceil(total - segundos);
  const palco = useRef<HTMLDivElement>(null), corpo = useRef<HTMLDivElement>(null), { preparar, tocar } = useSino();
  const [rajada, setRajada] = useState({ n: 0, forca: 1 }), { giro, maos } = useGiro(() => setRajada(antes => ({ n: antes.n + 1, forca: .5 })));
  const [anotada, setAnotada] = useState(false), roteiro = roteiroDaMeditacao(chakra), linha = linhaDaMeditacao(total, roteiro.length, segundos), agora = faseDaRespiracao(ritmo, segundos);
  // O sino é aberto no toque que começou ou continuou a prática; aqui ele só acompanha o fim.
  useEffect(() => { if (sinoLigado()) preparar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const eraFim = useRef(fim);
  useEffect(() => {
    if (fim && !eraFim.current) { if (sinoLigado()) tocar(396, 5, .16); corpo.current?.querySelector<HTMLButtonElement>('.ds-folha-pe button')?.focus({ preventScroll: true }); }
    eraFim.current = fim;
  });
  const alternar = () => { if (sessao.desde !== null) return aoMudar(pausarSessao(sessao, Date.now())); if (sinoLigado()) preparar(); aoMudar(continuarSessao(sessao, Date.now())); };

  return <div ref={corpo} className="chak-em-pratica" data-fim={fim || undefined} data-pratica={pratica} style={{ '--chak-cor': cor } as CSSProperties}>
    <PalcoDoTempo palco={palco} nomeDaPeca="o relógio de incenso" coisa={respirar ? 'a respiração' : 'a meditação'} maos={respirar ? undefined : maos} segundos={resta} comecou correndo={correndo} aoAlternar={alternar}
      legenda={correndo ? `De ${sessao.minutos} min\u00a0· até ${horaDoFim(segundos, total, new Date())}` : 'Em pausa'} estilo={{ '--tp-luz': canais(cor), '--tp-feito': fim ? 1 : segundos / total } as CSSProperties}
      titulo={<DialogHeader><DialogTitle>{PRATICAS[pratica]} · {nome}</DialogTitle><DialogDescription className="sr-only">Fechar põe em pausa e guarda onde você parou.</DialogDescription></DialogHeader>}>
      {respirar ? <Flor chakra={chakra} fase={correndo ? agora.fase : 'parada'} passo={agora.fase === 'inspirar' ? ritmo.inspirar : ritmo.soltar} parte={segundos / total} />
        : <IncensoVivo chakra={chakra} fracao={segundos / total} correndo={correndo} cumprido={fim} palco={palco} giro={giro} rajada={rajada} />}
    </PalcoDoTempo>
    <div className="chak-voz">
      {fim ? <p className="chak-guia" role="status">Terminou. Fique um instante antes de seguir.</p>
        : respirar ? <p className="chak-guia" aria-live="polite">{correndo ? <><strong>{agora.fase === 'inspirar' ? 'Inspire' : 'Solte'}</strong> <span aria-hidden="true">{agora.resta}</span></> : <strong>Respire como quiser</strong>}</p>
        : <p key={linha} className="chak-guia" data-linha aria-live="polite">{roteiro[linha]}</p>}
    </div>
    <div className="ds-folha-pe liceu-pe">
      {!fim ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoEncerrar}>Encerrar</button>
        : anotada ? <><p className="chak-nota" role="status">Anotado no histórico.</p><button type="button" className="ds-botao" data-tipo="primario" onClick={aoEncerrar}>Voltar</button></>
        : <><button type="button" className="ds-botao" data-tipo="primario" onClick={() => { aoAnotar(); setAnotada(true); }}><Check size={18} aria-hidden="true" />Anotar que pratiquei</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoEncerrar}>Voltar sem anotar</button></>}
    </div>
  </div>;
}

/** A prática em tela cheia. Fechar põe em pausa; encerrar esquece. */
export function JanelaDaPratica({ sessao, aberta, aoFechar, ...resto }: { sessao: SessaoDePratica | null; aberta: boolean; aoFechar: () => void; aoMudar: (sessao: SessaoDePratica) => void; aoAnotar: () => void; aoEncerrar: () => void }) {
  return <Dialog open={aberta && !!sessao} onOpenChange={abrir => { if (!abrir) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva chak ds-folha tp-janela chak-janela-pratica" data-element="agua">
      {sessao && <Dentro sessao={sessao} {...resto} />}
    </DialogContent>
  </Dialog>;
}
