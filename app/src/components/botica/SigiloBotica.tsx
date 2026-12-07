import type { CSSProperties } from 'react';

/** O sigilo da Botica: um frasco de boticário com o losango do Conselho no rótulo. Só traço; a cor vem do texto. */
export function SigiloBotica({ size = 24, className, style }: { size?: number; className?: string; style?: CSSProperties }) {
  return <svg className={className} style={style} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M9 2.5h6M10 2.5v3.2M14 2.5v3.2" />
    <path d="M10 5.7C7 6.8 5 9 5 12.5V19a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 19v-6.5c0-3.5-2-5.7-5-6.8" />
    <path d="M12 11.2l2.4 2.4L12 16l-2.4-2.4L12 11.2Z" />
    <path d="M7.5 18.4h9" />
  </svg>;
}
