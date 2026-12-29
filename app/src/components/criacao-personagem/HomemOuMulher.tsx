import { DO_MAGO } from '@/lib/personagem3d/opcoes';
import type { Forma } from '@/lib/personagem/personagem';

const FORMAS: readonly Forma[] = ['masculino', 'feminino'];

/**
 * A primeira pergunta da criação, sozinha na tela: homem ou mulher, os dois de corpo inteiro, cada um no seu arco.
 * As imagens saem do mesmo motor 3D, então ninguém espera para escolher; quem vai para o palco se monta enquanto isso.
 * Com `parado`, é o cenário por trás da carta, e tocar nele abre a pergunta.
 */
export function HomemOuMulher({ valor, onEscolher, parado, onAbrir }: { valor: Forma | null; onEscolher?: (f: Forma) => void; parado?: boolean; onAbrir?: () => void }) {
  return (
    <div className="cp3-dupla" role={parado ? undefined : 'radiogroup'} aria-label={parado ? undefined : 'Homem ou mulher'} aria-hidden={parado || undefined} data-escolhido={valor ?? undefined} onClick={parado ? onAbrir : undefined}>
      <svg className="cp3-ceus" aria-hidden="true">
        <linearGradient id="cp3-noite" x2="0" y2="1"><stop stopColor="#142436" /><stop offset=".45" stopColor="#2a4a66" /><stop offset="1" stopColor="#101c29" /></linearGradient>
        <linearGradient id="cp3-noite-acesa" x2="0" y2="1"><stop stopColor="#1c4058" /><stop offset=".45" stopColor="#3f7fa3" /><stop offset="1" stopColor="#16303f" /></linearGradient>
      </svg>
      {FORMAS.map((f) => (
        <label key={f} className="cp3-arco">
          {!parado && <input type="radio" name="forma" checked={f === valor} onChange={() => onEscolher?.(f)} aria-label={`${DO_MAGO[f].pessoa}: ${DO_MAGO[f].nome.toLowerCase()}`} />}
          <svg viewBox="0 0 160 420" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 417V84C3 54 38 42 80 4c42 38 77 50 77 80v333Z" />
            <path d="M10 410V86c0-26 32-39 70-72 38 33 70 46 70 72v324Z" />
          </svg>
          <svg className="cp3-vitral" viewBox="0 0 160 132" aria-hidden="true">
            <path d="M10 132c0-20 38-28 70-56 32 28 70 36 70 56" />
            <circle cx="80" cy="50" r="19" /><circle cx="80" cy="50" r="15.500" />
            <path d="M61 50c-10 0-19 8-28 24 14-1 24-6 31-13M99 50c10 0 19 8 28 24-14-1-24-6-31-13M80 69v7" />
          </svg>
          <img src={`/personagem/v1/peca/inteiro-${f}.webp`} width={450} height={960} alt="" decoding="async" draggable={false} />
          <span aria-hidden="true"><b>{DO_MAGO[f].pessoa}</b>{DO_MAGO[f].nome}</span>
        </label>
      ))}
    </div>
  );
}
