/** Um ritual cerimonial guiado (ADR-031, seção 31): a tela cheia dos rituais, com o templo vivo no fundo, o nome que soa e a opção de andar sozinho. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { NOMES, quadroDoPasso, ritualDoAltar, segundosDe, type EscolhasDoRitual, type Momento, type NomeEntoado, type Quadro, type RitualGuiado } from '@/lib/altar/guias/cerimonial-rituais';
import { FazerRitual } from './FazerRitual';
import { ABERTURA, FECHO, inicioDoNome, montarPalco, tempoDoTraco, type PalcoVivo } from './palco-cerimonial';
import { criarVoz, duracaoDaSilaba, silabasDe, TONS, type TomDaVoz, type Voz } from './voz';
import './cerimonial.css';

const ANJOS: readonly string[] = [NOMES.rafael, NOMES.gabriel, NOMES.miguel, NOMES.auriel].map(item => item.nome);
/** Os nomes dos anjos soam com coro. */
export const temCoro = (nome: NomeEntoado) => ANJOS.includes(nome.nome);
/** Uma voz por tela, criada no primeiro toque e fechada na saída. */
export function useVoz() {
  const voz = useRef<Voz | null>(null);
  useEffect(() => () => { voz.current?.desmontar(); voz.current = null; }, []);
  return () => voz.current ??= criarVoz();
}

/** Onde o texto do passo começa: o desenho fica acima dele. */
const acimaDoTexto = (tela: HTMLCanvasElement) => { const texto = tela.closest('.altar-ritual')?.querySelector('.altar-palco > .altar-cena'); return texto ? texto.getBoundingClientRect().top - tela.getBoundingClientRect().top - 14 : undefined; };

/** O palco. `quadro` diz o que mostrar; trocar de quadro recomeça a animação. */
export function PalcoCerimonial({ quadro, soCorpo, nome }: { quadro: Quadro; /** Só a figura, sem o templo: para a sala dos gestos. */ soCorpo?: boolean; nome?: string }) {
  const tela = useRef<HTMLCanvasElement>(null), palco = useRef<PalcoVivo | null>(null), parado = useMotionPreference(), atual = useRef(quadro);
  useEffect(() => { palco.current = montarPalco(tela.current!, { parado, soCorpo }); palco.current?.mostrar(atual.current, acimaDoTexto(tela.current!)); return () => { palco.current?.desmontar(); palco.current = null; }; }, [parado, soCorpo]);
  useEffect(() => { if (atual.current === quadro) return; atual.current = quadro; palco.current?.mostrar(quadro, acimaDoTexto(tela.current!)); }, [quadro]);
  return <canvas ref={tela} role={nome ? 'img' : undefined} aria-label={nome} aria-hidden={nome ? undefined : true} />;
}

/** O nome em letras grandes, com as sílabas que se acendem no tempo da voz. */
export function NomeQueSoa({ nome, espera = 0, aceso = true }: { nome: NomeEntoado; espera?: number; aceso?: boolean }) {
  const silabas = silabasDe(nome.silabas), cada = duracaoDaSilaba(silabas.length);
  return <div className="cerimonial-nome">
    {nome.letras && <span lang="he" dir="rtl">{nome.letras}</span>}
    <strong>{nome.nome}</strong>
    <span className="cerimonial-silabas" data-aceso={aceso || undefined} aria-label={`Como se lê: ${silabas.join(' ')}`}>{silabas.map((silaba, i) => <i key={i} aria-hidden="true" style={{ '--em': `${(espera + i * cada).toFixed(2)}s`, '--dura': `${cada.toFixed(2)}s` } as CSSProperties}>{silaba}</i>)}</span>
  </div>;
}

/** Quanto dura um passo quando a tela anda sozinha: o nome inteiro sempre cabe. */
const duracaoDoPasso = (momento: Momento) => { const silabas = momento.nome ? silabasDe(NOMES[momento.nome].silabas).length : 0; return Math.max(momento.seg, silabas ? inicioDoNome(momento) + silabas * duracaoDaSilaba(silabas) + 1.4 : 0); };

function PassoGuiado({ momento, som, andando, aoAndar, seguir, voz, hz }: { momento: Momento; som: boolean; andando: boolean; aoAndar: (sim: boolean) => void; seguir: () => void; voz: () => Voz; hz: number }) {
  const [vez, setVez] = useState(0), nome = momento.nome && NOMES[momento.nome], comeco = useRef(0), proximo = useRef(seguir);
  useEffect(() => { proximo.current = seguir; });
  useEffect(() => { comeco.current = performance.now(); }, []);
  useEffect(() => {
    if (!som) return;
    const falar = voz(), passou = (performance.now() - comeco.current) / 1000, traco = tempoDoTraco(momento);
    if (traco && passou < 1) { falar.riscar(traco.dura, traco.de); falar.sino(traco.de + traco.dura); }
    if (nome) falar.entoar(silabasDe(nome.silabas), { hz, coro: temCoro(nome), espera: Math.max(0, inicioDoNome(momento) - passou) });
    return () => falar.calar();
    // A voz é a mesma a tela inteira; só o som ligado e o passo mudam o que se ouve.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [som, momento]);
  useEffect(() => { if (!andando) return; const falta = Math.max(900, duracaoDoPasso(momento) * 1000 - (performance.now() - comeco.current)), id = window.setTimeout(() => proximo.current(), falta); return () => window.clearTimeout(id); }, [andando, momento]);
  const ouvir = () => { if (!nome) return; const falar = voz(); falar.calar(); falar.entoar(silabasDe(nome.silabas), { hz, coro: temCoro(nome) }); setVez(vez + 1); };
  return <>
    {momento.dito && <blockquote className="altar-frase cerimonial-dito">{momento.dito}</blockquote>}
    {nome && <NomeQueSoa key={vez} nome={nome} espera={vez ? .05 : inicioDoNome(momento)} />}
    <div className="cerimonial-comandos">
      {nome && <button type="button" className="ds-elo" onClick={ouvir}><Volume2 size={16} aria-hidden="true" />Ouvir o nome</button>}
      <button type="button" className="ds-elo" aria-pressed={andando} onClick={() => aoAndar(!andando)}>{andando ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}{andando ? 'Pausar' : 'Andar sozinho'}</button>
    </div>
  </>;
}

export function FazerCerimonial({ guiado, escolhas, tom, aoFechar }: { guiado: RitualGuiado; escolhas: EscolhasDoRitual; tom: TomDaVoz; aoFechar: () => void }) {
  // As escolhas são as da hora em que se abriu: cada quadro precisa ser sempre o mesmo, ou a animação recomeçaria.
  const [{ momentos, quadros, ritual }] = useState(() => { const momentos = guiado.passos(escolhas); return { momentos, quadros: momentos.map((_, i) => quadroDoPasso(momentos, i)), ritual: ritualDoAltar(guiado, escolhas) }; });
  const [andando, setAndando] = useState(false), voz = useVoz(), hz = TONS[tom].hz;
  return <FazerRitual ritual={ritual} aoFechar={aoFechar} guiado={{
    minutos: Math.max(1, Math.round(segundosDe(momentos) / 60)),
    palco: i => <PalcoCerimonial quadro={i < 0 ? ABERTURA : quadros[i] ?? FECHO} />,
    entrada: (som, trocarSom) => <>
      <p className="liceu-nota">Escolha uma parede para ser o leste e fique de frente para ela, com espaço para se virar.</p>
      <div className="cerimonial-comandos">
        <button type="button" className="ds-elo" aria-pressed={som} onClick={trocarSom}>{som ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}{som ? 'Com som e voz' : 'Sem som. Ligar'}</button>
        <button type="button" className="ds-elo" aria-pressed={andando} onClick={() => setAndando(!andando)}>{andando ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}{andando ? 'Anda sozinho' : 'No meu tempo'}</button>
      </div>
    </>,
    passo: (i, som, seguir) => <PassoGuiado key={i} momento={momentos[i]} som={som} andando={andando} aoAndar={setAndando} seguir={seguir} voz={voz} hz={hz} />,
  }} />;
}
