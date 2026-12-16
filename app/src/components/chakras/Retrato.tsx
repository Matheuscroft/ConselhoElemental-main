import { useEffect, useRef, useState, type AnimationEvent, type ReactNode } from 'react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { CHAKRAS, GESTOS, chakraPorId, type Chakra, type ChakraId } from '@/lib/chakras/chakras';
import { ESTADOS, gestosDoEstado, pedeCuidado, type Estado, type LeituraDosChakras } from '@/lib/chakras/leitura';
import { Vitral } from './Vitral';

interface Acoes {
  aoTrocar: (foco: ChakraId | null) => void;
  aoPraticar: (chakra: ChakraId) => void;
  aoConhecer: (chakra: ChakraId) => void;
}

/** O que a ficha diz sobre um estado, com os textos de "Os sete". */
const sobreOEstado = (chakra: Chakra, estado: Estado): readonly string[] =>
  estado === 'recolhido' ? [chakra.falta] : estado === 'intenso' ? [chakra.excesso] : estado === 'em-fluxo' ? [chakra.equilibrio]
    : estado === 'oscilando' ? [chakra.falta, chakra.excesso] : ['Suas respostas não bastaram para mostrar um estado.'];

function Folha({ titulo, legenda, children }: { titulo: string; legenda?: string; children: ReactNode }) {
  return <div className="chak-folha">
    <h2 tabIndex={-1}>{titulo}</h2>
    {legenda && <p className="chak-legenda">{legenda}</p>}
    {children}
  </div>;
}

function Conteudo({ leitura, chakra, comecar, aoTrocar, aoPraticar, aoConhecer }: Acoes & { leitura?: LeituraDosChakras; chakra?: Chakra; comecar?: ReactNode }) {
  const conhecer = chakra && <button type="button" className="ds-elo" onClick={() => aoConhecer(chakra.id)}>Conhecer melhor</button>;
  if (!leitura) return chakra
    ? <Folha titulo={chakra.nome} legenda={`${chakra.sanscrito} · ${chakra.tema}`}>
        <p>{chakra.equilibrio}</p>
        <div className="chak-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoPraticar(chakra.id)}>Ver práticas</button>{conhecer}</div>
      </Folha>
    : <Folha titulo="O vitral espera a sua luz"><p>Toque em um ponto para conhecer, ou responda 21 frases sobre as últimas duas semanas.</p>{comecar}</Folha>;

  if (!chakra) return <Folha titulo="Sem foco"><p>{CHAKRAS.some(item => pedeCuidado(leitura.estados[item.id]))
    ? 'Você ficou sem foco. Se quiser, toque em uma rosácea para escolher.' : 'Pelas suas respostas, nenhum pede cuidado agora. Se quiser, toque em uma rosácea para escolher.'}</p></Folha>;

  const estado = leitura.estados[chakra.id], legenda = `${ESTADOS[estado]} · ${chakra.tema}`;
  if (leitura.foco !== chakra.id) return <Folha titulo={chakra.nome} legenda={legenda}>
    {sobreOEstado(chakra, estado).map(texto => <p key={texto}>{texto}</p>)}
    <div className="chak-acoes"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoTrocar(chakra.id)}>Cuidar deste</button>{conhecer}</div>
  </Folha>;

  const gestos = gestosDoEstado(estado);
  return <Folha titulo={`Seu foco: ${chakra.nome}`} legenda={legenda}>
    {gestos.map(tipo => <p key={tipo} className="chak-gesto">
      {gestos.length > 1 && <small>{tipo === 'recolhido' ? 'Se parecer recolhido' : 'Se parecer intenso'}</small>}
      {GESTOS[chakra.id][tipo]}
    </p>)}
    <div className="chak-acoes"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoPraticar(chakra.id)}>Ver práticas</button><button type="button" className="ds-elo" onClick={() => aoTrocar(null)}>Ficar sem foco</button></div>
  </Folha>;
}

/**
 * O vitral e o pergaminho preso embaixo dele. Tocar numa rosácea troca o que o pergaminho diz. Com `acender`, a luz sobe
 * da raiz ao alto uma vez; um toque pula, e o leitor de tela já encontra tudo escrito.
 */
export function Retrato({ leitura, acender = false, comecar, ...acoes }: Acoes & { leitura?: LeituraDosChakras; acender?: boolean; /** O botão da primeira leitura, no pergaminho. */ comecar?: ReactNode }) {
  const parado = useMotionPreference();
  const [tocado, setTocado] = useState<ChakraId | null>(null);
  const [aceso, setAceso] = useState(!acender || parado);
  const folha = useRef<HTMLElement>(null), mexeu = useRef(false);
  const ativo = tocado ?? leitura?.foco ?? null;

  // O pergaminho fica logo abaixo do vitral: ao tocar, ele sobe só o quanto falta para caber na tela.
  useEffect(() => {
    if (tocado) folha.current?.scrollIntoView({ block: 'nearest', behavior: parado ? 'auto' : 'smooth' });
  }, [tocado, parado]);
  // O botão usado some quando o foco muda; o foco do teclado vai para o título novo.
  useEffect(() => {
    if (!mexeu.current) return;
    mexeu.current = false;
    folha.current?.querySelector('h2')?.focus({ preventScroll: true });
  }, [leitura?.foco]);

  const trocar = (foco: ChakraId | null) => { mexeu.current = true; setTocado(null); acoes.aoTrocar(foco); };
  const fim = (evento: AnimationEvent) => { if (evento.animationName === 'chak-desenrola') setAceso(true); };

  return <div className="chak-retrato" data-acendendo={!aceso || undefined} onAnimationEnd={fim}
    onClickCapture={aceso ? undefined : evento => { evento.stopPropagation(); setAceso(true); }}>
    <Vitral leitura={leitura} ativo={ativo} aoTocar={id => setTocado(tocado === id ? null : id)} />
    <section ref={folha} className="chak-pergaminho" aria-live="polite" aria-label="Sobre a rosácea escolhida">
      <Conteudo key={`${ativo}-${leitura?.foco}`} leitura={leitura} chakra={ativo ? chakraPorId(ativo) : undefined} comecar={comecar} {...acoes} aoTrocar={trocar} />
    </section>
  </div>;
}
