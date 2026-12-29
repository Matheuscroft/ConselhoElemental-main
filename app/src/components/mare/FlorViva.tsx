import { useEffect, useRef, useState, type RefObject } from 'react';
import { AguaDoHumor, corDaAgua, corViva, usaMovimentoReduzido } from './AguaDoHumor';
import type { FlorEmCena } from './flor-cena';

/** A pose das miniaturas (public/mare): a flor viva começa nela e não há salto quando toma o lugar da imagem. */
const POSE = 2.3;
const PX_MAXIMO = 720;
/** As cores vão ao shader de 0 a 1. */
const tres = (cor: string) => (cor.match(/\d+/g) ?? []).slice(0, 3).map(n => Number(n) / 255) as [number, number, number];

const tingir = (no: HTMLElement | null | undefined, valor: number, acesa: number) => {
  no?.style.setProperty('--mare-cor', corDaAgua(Math.min(2, valor))); no?.style.setProperty('--mare-viva', corViva(valor)); no?.style.setProperty('--mare-acesa', acesa.toFixed(2));
};

/**
 * A flor d'água viva: segue o valor com uma mola curta, respira e some em luz no fim do registro.
 * Para sozinha fora da tela e com a aba escondida. Com movimento reduzido fica parada e só muda quando o valor muda;
 * sem WebGL, mostra a imagem. `chave` diz de quem é a flor: quando troca, ela nasce pronta em vez de se transformar.
 * `tinge` recebe a cor da vez nas variáveis `--mare-cor` (o fundo, que nunca passa do turquesa: a base do app é azul) e `--mare-viva`.
 */
export function FlorViva({ valor, energia = null, desfeita = false, pausada = false, chave = '', tinge, rotulo }: {
  valor: number | null; energia?: number | null; desfeita?: boolean; pausada?: boolean; chave?: string; tinge?: RefObject<HTMLElement | null>; rotulo: string;
}) {
  const palco = useRef<HTMLSpanElement>(null);
  const alvo = useRef({ valor, energia, desfeita, pausada, chave, tinge });
  const [semWebgl, setSemWebgl] = useState(false);
  useEffect(() => { alvo.current = { valor, energia, desfeita, pausada, chave, tinge }; });

  useEffect(() => {
    const no = palco.current;
    if (!no) return;
    const reduzido = usaMovimentoReduzido();
    let vivo = true, quadro = 0, antes = 0, tempo = POSE, visivel = true, flor: FlorEmCena | null = null, canvas: HTMLCanvasElement | null = null;
    let dono = alvo.current.chave, ultima = '';
    const agora = { valor: alvo.current.valor ?? 0, energia: 0, acesa: alvo.current.valor === null ? 0 : 1, desfeita: 0 };
    let lado = 0;
    const medir = () => { lado = Math.min(PX_MAXIMO, Math.round(no.clientWidth * Math.min(2, window.devicePixelRatio || 1))); if (lado && flor) { flor.medir(lado); ultima = ''; } };

    const laco = (instante: number) => {
      quadro = requestAnimationFrame(laco);
      const dt = Math.min(.05, antes ? (instante - antes) / 1000 : .016); antes = instante;
      const { valor: v, energia: e, desfeita: some, pausada: quieta, chave: quem, tinge: alvoDaCor } = alvo.current;
      if (quieta || !flor || !lado) return;
      const novo = quem !== dono;
      if (novo) { dono = quem; tempo = POSE; agora.energia = 0; }
      const perto = (de: number, para: number, forca: number) => {
        if (reduzido || novo) return para;
        const passo = de + (para - de) * (1 - Math.exp(-dt * forca));
        return Math.abs(para - passo) < .0015 ? para : passo;
      };
      agora.valor = perto(agora.valor, v ?? 0, 11);
      agora.energia = reduzido ? e ?? 0 : agora.energia + ((e ?? 0) - agora.energia) * (1 - Math.exp(-dt * 6));
      agora.acesa = perto(agora.acesa, v === null ? 0 : 1, 5);
      agora.desfeita = reduzido ? 0 : Math.max(0, Math.min(1, agora.desfeita + (some ? dt / 1.9 : -dt * 4)));
      if (!reduzido) tempo += dt;
      const cor = corDaAgua(agora.valor), brilho = corDaAgua(agora.valor, 'brilho');
      const cara = `${cor}${agora.acesa.toFixed(2)}${reduzido ? agora.energia : ''}`;
      if (cara !== ultima) tingir(alvoDaCor?.current, agora.valor, agora.acesa); else if (reduzido) return;
      ultima = cara;
      flor.desenhar(tempo, { ...agora, cor: tres(cor), brilho: tres(brilho) });
    };
    const parar = () => { cancelAnimationFrame(quadro); quadro = 0; antes = 0; };
    const seguir = () => { if (!visivel || document.hidden) parar(); else if (!quadro && flor) quadro = requestAnimationFrame(laco); };

    void import('./flor-cena').then(({ montarFlor }) => {
      if (!vivo) return;
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      flor = montarFlor(canvas);
      if (!flor) { setSemWebgl(true); return; }
      canvas.addEventListener('webglcontextlost', () => { parar(); canvas?.remove(); if (vivo) setSemWebgl(true); }, { once: true });
      no.append(canvas); medir(); seguir();
    });
    const tamanho = new ResizeObserver(medir); tamanho.observe(no);
    const olho = new IntersectionObserver((avisos) => { const item = avisos[avisos.length - 1]; visivel = item.isIntersecting; seguir(); }); olho.observe(no);
    document.addEventListener('visibilitychange', seguir);
    return () => {
      vivo = false; parar(); tamanho.disconnect(); olho.disconnect(); document.removeEventListener('visibilitychange', seguir);
      flor?.soltar(); canvas?.remove();
    };
  }, []);

  // Sem a flor viva não há laço: a cor do fundo acompanha o valor aqui.
  useEffect(() => { if (semWebgl) tingir(tinge?.current, valor ?? 0, valor === null ? 0 : 1); }, [semWebgl, valor, tinge]);

  return <span ref={palco} className="mare-flor-viva" role="img" aria-label={rotulo}>
    {semWebgl && <AguaDoHumor valor={valor === null ? null : Math.round(valor)} titulo="" />}
  </span>;
}
