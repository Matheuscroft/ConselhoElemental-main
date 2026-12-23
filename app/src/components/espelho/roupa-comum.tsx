import { useRef, useState, type ReactNode } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { CampoDeFotos, useDescartarFotosDoEspelho } from './Fotos';

export const SEM = '';
/** A janela de todas as fichas e formulários das roupas. */
export const Janela = ({ aoFechar, className = '', children }: { aoFechar: () => void; className?: string; children: ReactNode }) => <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
  <DialogContent className={`elemental-system liceu liceu-janela liceu-viva espelho ds-folha ${className}`}>{children}</DialogContent>
</Dialog>;

/** Guarda as fotos enviadas com a janela aberta: ao fechar, as que não ficaram são apagadas do servidor. */
export function useFotoDaJanela(inicial: string | undefined) {
  const descartar = useDescartarFotosDoEspelho(), enviadas = useRef<string[]>([]), [fotos, setFotos] = useState<string[]>(inicial ? [inicial] : []);
  return {
    foto: fotos[0], fechar: (guardou: boolean, soltas: readonly string[] = []) => descartar([...enviadas.current.filter(item => !guardou || item !== fotos[0]), ...soltas]),
    campo: <CampoDeFotos rotulo="Foto, se quiser" max={1} fotos={fotos} aoMudar={setFotos} aoEnviar={foto => enviadas.current.push(foto)} />,
  };
}

/** Uma escolha só, em casas de um toque. Tocar na escolhida desfaz, quando pode ficar sem nada. */
export function Escolha<T extends string>({ rotulo, opcoes, valor, aoMudar, livre }: { rotulo: string; opcoes: ReadonlyArray<{ id: T; nome: string }>; valor: T | ''; aoMudar: (valor: T | '') => void; /** Pode ficar sem escolha. */ livre?: boolean }) {
  return <div className="ds-campo"><span>{rotulo}</span>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label={rotulo}>{opcoes.map(opcao => <button key={opcao.id} type="button" aria-pressed={valor === opcao.id} onClick={() => aoMudar(livre && valor === opcao.id ? '' : opcao.id)}>{opcao.nome}</button>)}</div>
  </div>;
}
