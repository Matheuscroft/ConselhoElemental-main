import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import { ArcaneIcon, type ArcaneIconName } from '@/components/elemental/ArcaneIcon';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { FundoSantuario } from '@/components/entry/FundoSantuario';
import { vibrarDeLeve } from '@/lib/audio';
import { CHEGADA_S, PASSEIO, proximaParada } from '@/lib/sanctuary/altar';
import { getOpeningName } from '@/lib/sanctuary/first-run';
import type { ElementId } from '@/types';
// The welcome path loads the foundation but not the motion tokens, and every
// beat below is one of them. The bundler keeps a single copy of the file.
import '@/styles/elemental-motion.css';
import '@/styles/botao-ceu.css';
import './boas-vindas.css';

interface Elemento {
  readonly id: ElementId;
  readonly nome: string;
  readonly papel: string;
  readonly fala: string;
  /** Um gostinho do que mora ali, em palavra de todo dia. */
  readonly mostra: ReadonlyArray<readonly [icone: ArcaneIconName, palavra: string]>;
}

/** Na ordem em que se leem na cena, da esquerda para a direita. */
const ELEMENTOS: readonly Elemento[] = [
  { id: 'terra', nome: 'Terra', papel: 'sua base', fala: 'Corpo, casa e dinheiro: tudo o que sustenta o seu dia.', mostra: [['treino', 'Treino'], ['caldeirao', 'Comida'], ['cofre', 'Dinheiro'], ['morada', 'Casa']] },
  { id: 'fogo', nome: 'Fogo', papel: 'sua iniciativa', fala: 'Trabalho, metas e projetos: a coragem de começar e de ir até o fim.', mostra: [['jornada', 'Metas'], ['oficio', 'Trabalho'], ['obra', 'Projetos'], ['atelie', 'Arte']] },
  { id: 'ar', nome: 'Ar', papel: 'seu conhecimento', fala: 'Leitura, estudo e planos: a clareza para decidir o próximo passo.', mostra: [['livro', 'Leitura'], ['liceu', 'Estudos'], ['agenda', 'Planos'], ['grimorio', 'Memórias']] },
  { id: 'agua', nome: 'Água', papel: 'suas conexões', fala: 'As pessoas, as emoções e o descanso que cuidam de você.', mostra: [['lacos', 'Pessoas'], ['mare', 'Emoções'], ['arcadia', 'Lazer'], ['altar', 'Rituais']] },
];

/** Quem volta do acesso já vem da cena acesa (ver `data-cena` no index.html): ela não apaga para acender de novo. */
const veioDoAltar = () => document.documentElement.dataset.cena === 'boas-vindas';

/**
 * As boas-vindas, o cartão de visita do app: o mago com os quatro cristais, a marca, uma frase e dois caminhos. Os
 * cristais se tocam; o escolhido vem à frente, ele o olha e o texto conta o que mora ali. Quem não toca em nada vê esse
 * passeio acontecer sozinho, uma vez, e qualquer toque ou tecla o encerra. Nada aqui grava.
 */
export function EntryWelcome({ direto = false }: { /** A página abriu já aqui, sem o despertar antes. */ direto?: boolean } = {}) {
  const nome = getOpeningName();
  const reduzido = useMotionPreference();
  const cenaRef = useRef<HTMLDivElement>(null);
  const [foco, setFoco] = useState<ElementId | null>(null);
  const [toque, setToque] = useState<{ elemento: ElementId; vez: number } | null>(null);
  /** Depois do primeiro toque quem conduz é a pessoa. */
  const [conduz, setConduz] = useState(false);
  const [acesa] = useState(() => direto && veioDoAltar());
  const atual = ELEMENTOS.find((e) => e.id === foco) ?? null;

  useEffect(() => {
    if (reduzido || conduz) return;
    let parada: ElementId | null = null, relogio = 0;
    const andar = () => {
      parada = proximaParada(parada); setFoco(parada);
      if (parada) relogio = window.setTimeout(andar, PASSEIO.parada);
    };
    relogio = window.setTimeout(andar, CHEGADA_S * 1000 + PASSEIO.espera);
    return () => window.clearTimeout(relogio);
  }, [reduzido, conduz]);

  const escolher = (id: ElementId) => {
    const solta = conduz && foco === id;
    setConduz(true); setFoco(solta ? null : id);
    if (!solta) setToque((t) => ({ elemento: id, vez: (t?.vez ?? 0) + 1 }));
    vibrarDeLeve();
  };
  /** Tocar fora de tudo, Escape ou a primeira tecla devolvem a cena inteira. */
  const soltar = () => { setConduz(true); setFoco(null); };
  const aoTocarFora = (e: MouseEvent) => { if (!(e.target as Element).closest('a, button')) soltar(); };
  const aoTeclar = (e: KeyboardEvent) => { if (!conduz || e.key === 'Escape') soltar(); };

  return (
    <div
      className="boas" data-botao="ceu" data-acesa={acesa || undefined} data-foco={foco ?? undefined} ref={cenaRef} onClick={aoTocarFora} onKeyDown={aoTeclar}
      style={atual ? ({ '--botao-luz': `var(--element-${atual.id})` } as CSSProperties) : undefined}
    >
      <main className="boas-corpo" aria-labelledby="boas-titulo">
        <div className="boas-falas">
          <div className="boas-fala" data-ativa={atual ? undefined : ''}>
            <p className="boas-marca"><span>Conselho</span> <span>Elemental</span></p>
            <h1 id="boas-titulo">Seu cotidiano. Uma nova jornada.</h1>
            <p>{nome ? `${nome}, cada` : 'Cada'} hábito, meta e cuidado do dia faz seu personagem evoluir.</p>
          </div>
          {ELEMENTOS.map((e) => (
            <div key={e.id} className="boas-fala" data-ativa={foco === e.id ? '' : undefined} aria-hidden="true" style={{ '--boas-cor': `var(--element-${e.id})` } as CSSProperties}>
              <p className="boas-elemento"><strong>{e.nome}</strong> <span>{e.papel}</span></p>
              <p>{e.fala}</p>
              <ul className="boas-mostra">
                {e.mostra.map(([icone, palavra]) => <li key={palavra}><span><ArcaneIcon name={icone} size={22} /></span>{palavra}</li>)}
              </ul>
            </div>
          ))}
        </div>
        {/* O passeio não fala com o leitor de tela; o toque da pessoa, sim. */}
        <p className="boas-voz" aria-live="polite">{conduz && atual ? `${atual.nome}, ${atual.papel}. ${atual.fala}` : ''}</p>

        <div className="boas-acoes">
          <a className="ds-botao" data-tipo="primario" href="/auth?modo=cadastro">Começar</a>
          <a className="ds-botao" data-tipo="secundario" href="/auth">Já tenho conta</a>
        </div>
      </main>

      <FundoSantuario cenaRef={cenaRef} foco={foco} toque={toque} chegada={!acesa}>
        <div className="boas-nomes" role="group" aria-label="Os quatro elementos: toque para ver o que cada um cuida">
          {ELEMENTOS.map((e) => (
            <button key={e.id} type="button" data-e={e.id} aria-pressed={foco === e.id} onClick={() => escolher(e.id)}><span>{e.nome}</span></button>
          ))}
        </div>
      </FundoSantuario>
    </div>
  );
}
