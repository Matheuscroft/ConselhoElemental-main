import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTelaAcesa } from '@/components/foco/useTelaAcesa';
import { Cena } from '@/components/sopro/Cena';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { AjustesDoVicio } from '@/lib/enfermaria/tipos';
import { TEMPO_DA_ONDA, arDaOnda, falaDaOnda, infoDoVicio } from '@/lib/enfermaria/vicios';
import { pintarOnda } from './cena-da-onda';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A vontade como uma onda (Marlatt): sobe, chega ao alto e passa. Sair sem responder não anota nada. */
export function GuiaDaOnda({ vicio, plano, aoPassar, aoUsar, aoSair }: { vicio: AjustesDoVicio; plano: string; aoPassar: () => void; aoUsar: () => void; aoSair: () => void }) {
  const [inicio, setInicio] = useState(Date.now), [agora, setAgora] = useState(inicio);
  const segundos = Math.max(0, (agora - inicio) / 1000), anda = Math.min(1, segundos / TEMPO_DA_ONDA), fim = anda >= 1, { entra } = arDaOnda(segundos);
  const lembrete = plano && anda > .3 && anda < .55 ? `O seu plano: ${plano.toLowerCase()}` : vicio.porque;
  useTelaAcesa(true);
  useEffect(() => { const relogio = window.setInterval(() => setAgora(Date.now()), 250); return () => window.clearInterval(relogio); }, []);
  const outra = () => { const quando = Date.now(); setInicio(quando); setAgora(quando); };

  return <Dialog open onOpenChange={aberto => { if (!aberto) aoSair(); }}>
    <DialogContent showCloseButton={false} tabIndex={-1} onOpenAutoFocus={evento => { evento.preventDefault(); (evento.currentTarget as HTMLElement).focus({ preventScroll: true }); }} className="elemental-system vicio-onda">
      <Cena className="vicio-onda-cena" desenhar={(c, w, h, s) => {
        const vivo = Math.max(0, (Date.now() - inicio) / 1000), parado = quieto();
        pintarOnda(c, w, h, parado ? 0 : s, Math.min(1, vivo / TEMPO_DA_ONDA), parado ? .5 : arDaOnda(vivo).cheio);
      }} />
      <div className="vicio-onda-barra"><button type="button" aria-label="Sair sem anotar" onClick={aoSair}><X size={22} aria-hidden="true" /></button><DialogTitle>A onda</DialogTitle><span /></div>
      <DialogDescription className="sr-only">A vontade sobe e passa em poucos minutos. Fique até o fim, ou saia quando quiser.</DialogDescription>
      <div className="vicio-onda-fala"><p className="vicio-onda-diz" aria-live="polite">{falaDaOnda(anda)}</p>{lembrete && <p>{lembrete}</p>}</div>
      <div className="vicio-onda-pe">
        <p className="vicio-onda-ar" aria-hidden="true">{entra ? 'O ar entra' : 'O ar sai, devagar'}</p>
        <div className="vicio-onda-anda" aria-hidden="true"><i style={{ inlineSize: `${anda * 100}%` }} /></div>
        <div className="vicio-onda-saidas"><button type="button" className="ds-botao" data-tipo="primario" onClick={aoPassar}>{fim ? 'Passou' : 'Já passou'}</button><button type="button" className="ds-botao" data-tipo="secundario" onClick={aoUsar}>{infoDoVicio(vicio).fiz}</button></div>
        {fim ? <button type="button" className="ds-elo" onClick={outra}>Ainda não. Mais uma onda</button> : vicio.tipo === 'cigarro' && <p className="enf-nota">A vontade de fumar raramente passa de 5 minutos.</p>}
      </div>
    </DialogContent>
  </Dialog>;
}
