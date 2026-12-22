import { chaveDoRelogio } from '@/lib/atelie/relogios';
import type { Arte } from '@/lib/atelie/tipos';
import { relogio, useRelogio } from './relogio';

/** Uma sessão que ficou aberta: o tempo dela, vivo, e a volta para a janela. */
export function SessaoAberta({ arte, aoVoltar }: { arte: Arte; aoVoltar: () => void }) {
  const { segundos, rodando } = useRelogio(chaveDoRelogio('sessao', arte.id));
  return <button type="button" className="atelie-aberta" data-parada={!rodando || undefined} onClick={aoVoltar} aria-label={`Voltar para a sessão de ${arte.nome}, ${relogio(segundos)}${rodando ? '' : ', em pausa'}`}>
    <b>{relogio(segundos)}</b><small>{rodando ? 'Voltar' : 'Em pausa'}</small>
  </button>;
}
