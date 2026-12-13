import { camadasDoMago, type Escolhas } from '@/lib/personagem/personagem';

/** Every render is 864×1152 with the mage in the same place; each framing is a window on it. */
const QUADROS = { corpo: '116 26 632 1100', torso: '192 40 480 640' } as const;

export function Mago({ escolhas, quadro = 'corpo', rotulo, className }: {
  escolhas: Escolhas; quadro?: keyof typeof QUADROS; rotulo: string; className?: string;
}) {
  return (
    <svg className={className} viewBox={QUADROS[quadro]} role="img" aria-label={rotulo} data-quadro={quadro}>
      {camadasDoMago(escolhas).map((url) => <image key={url} href={url} width={864} height={1152} />)}
    </svg>
  );
}
