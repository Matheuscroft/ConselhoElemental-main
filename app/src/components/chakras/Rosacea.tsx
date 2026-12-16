import { memo } from 'react';
import { CHAKRAS, type ChakraId } from '@/lib/chakras/chakras';
import type { Estado } from '@/lib/chakras/leitura';
import { RAIOS, ladoEsquerdo, mistura, petalasDe } from './desenho';

const CLARO = '#fffdf2', NOITE = '#0a1020', CHUMBO = '#04060b';

/**
 * Os vidros desenhados uma vez só por página; cada `Rosacea` é uma cópia leve. A base é o vidro apagado, e a luz vem numa
 * camada por cima, para poder acender sem redesenhar.
 */
export const VidrosDasRosaceas = memo(function VidrosDasRosaceas() {
  return <svg className="chak-vidros" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="chak-latao" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#f0dca8" /><stop offset=".38" stopColor="#c9a962" /><stop offset=".72" stopColor="#9c7f45" /><stop offset="1" stopColor="#6e5730" />
      </linearGradient>
      <linearGradient id="chak-brilho" x1=".15" y1=".05" x2=".7" y2=".8">
        <stop stopColor="#fff" stopOpacity=".34" /><stop offset=".45" stopColor="#fff" stopOpacity=".05" /><stop offset="1" stopColor="#000" stopOpacity=".28" />
      </linearGradient>
      {CHAKRAS.map(({ id, cor }) => {
        const petalas = petalasDe(id), escura = mistura(cor, NOITE, .76), chumbo = { stroke: CHUMBO, strokeWidth: 1.8 };
        const luz = (forte: boolean) => <radialGradient id={`chak-g-${id}${forte ? '-forte' : ''}`} gradientUnits="userSpaceOnUse" cx="-6" cy="-8" r="50">
          <stop stopColor={mistura(cor, CLARO, forte ? .88 : .6)} /><stop offset=".5" stopColor={mistura(cor, CLARO, forte ? .3 : .05)} /><stop offset="1" stopColor={mistura(cor, NOITE, forte ? .05 : .34)} />
        </radialGradient>;
        const aura = (forte: boolean) => <radialGradient id={`chak-a-${id}${forte ? '-forte' : ''}`}>
          <stop stopColor={cor} stopOpacity={forte ? .72 : .34} /><stop offset=".45" stopColor={cor} stopOpacity={forte ? .32 : .12} /><stop offset="1" stopColor={cor} stopOpacity="0" />
        </radialGradient>;
        const acesas = (quais: typeof petalas, forte = false) => <>
          {quais.map(({ d }) => <path key={d} d={d} fill={`url(#chak-g-${id}${forte ? '-forte' : ''})`} {...chumbo} />)}
          <path d={quais.map(({ veio }) => veio).join('')} fill={mistura(cor, CLARO, .72)} opacity={forte ? .6 : .42} />
        </>;
        const miolo = (so: boolean) => <>
          <circle r="12.5" fill={mistura(cor, CLARO, so ? .1 : .38)} /><circle cx="-2" cy="-2.5" r="7" fill={mistura(cor, CLARO, so ? .62 : .9)} />
        </>;
        const vidro = (claro: boolean) => <>
          <circle r="50" fill="#070b14" /><circle r="48" fill={claro ? '#121a29' : mistura(escura, '#070b14', .35)} />
          {petalas.map(({ d }) => <path key={d} d={d} fill={claro ? '#202d42' : escura} {...chumbo} />)}
          <circle r="13.5" fill={claro ? '#2a3951' : mistura(escura, '#070b14', .15)} {...chumbo} />
        </>;
        return <g key={id}>
          {luz(false)}{luz(true)}{aura(false)}{aura(true)}
          <g id={`chak-v-${id}`}>{vidro(false)}</g>
          <g id={`chak-v-${id}-sem-sinal`}>{vidro(true)}</g>
          <g id={`chak-v-${id}-luar`}><circle r="50" fill="#070b14" /><circle r="48" fill={mistura(escura, '#22345a', .45)} />
            {petalas.map(({ d }) => <path key={d} d={d} fill={mistura(cor, '#1b2b52', .5)} {...chumbo} />)}<path d={petalas.map(({ veio }) => veio).join('')} fill={mistura(cor, '#c9d6f2', .45)} opacity=".28" />
            <circle r="13.5" fill={mistura(cor, '#2b3d68', .35)} {...chumbo} /><circle cx="-3" cy="-4" r="4.5" fill="#dfe8fb" opacity=".5" /></g>
          <g id={`chak-l-${id}-em-fluxo`}><circle r="84" fill={`url(#chak-a-${id})`} />{acesas(petalas)}{miolo(false)}</g>
          <g id={`chak-l-${id}-recolhido`}><circle r="26" fill={`url(#chak-a-${id})`} />{miolo(true)}</g>
          <g id={`chak-l-${id}-intenso`}><circle r="106" fill={`url(#chak-a-${id}-forte)`} />{acesas(petalas, true)}<path d={RAIOS} fill={mistura(cor, '#ffffff', .35)} opacity=".85" />{miolo(false)}</g>
          <g id={`chak-l-${id}-oscilando`}><circle r="72" fill={`url(#chak-a-${id})`} />{acesas(petalas.filter(ladoEsquerdo))}{miolo(false)}</g>
        </g>;
      })}
      <g id="chak-aro"><circle r="48" fill="url(#chak-brilho)" /><circle r="50" fill="none" stroke="url(#chak-latao)" strokeWidth="4" /></g>
      <circle id="chak-aro-sem-sinal" r="50" fill="none" stroke="#8996aa" strokeWidth="3" strokeDasharray="9 7.1" />
    </defs>
  </svg>;
});

/** Uma rosácea de vidro. Sem leitura, é só vidro ao luar; a forma da luz acompanha o estado, que a tela sempre escreve. */
export const Rosacea = memo(function Rosacea({ chakra, estado }: { chakra: ChakraId; estado?: Estado }) {
  const semSinal = estado === 'sem-sinal';
  return <svg className="chak-rosacea" data-estado={estado} viewBox="-54 -54 108 108" aria-hidden="true" focusable="false">
    <use href={`#chak-v-${chakra}${semSinal ? '-sem-sinal' : estado ? '' : '-luar'}`} />
    {estado && !semSinal && <use className="chak-luz" href={`#chak-l-${chakra}-${estado}`} />}
    <use href={semSinal ? '#chak-aro-sem-sinal' : '#chak-aro'} />
  </svg>;
});
