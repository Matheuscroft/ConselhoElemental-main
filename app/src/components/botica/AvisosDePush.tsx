import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { assinaturaDosAvisos, type AvisoDePush } from '@/lib/push/avisos';
import { desligarPush, enviarAvisos, estadoDoPush, ligarPush, type EstadoDoPush } from '@/lib/push/push-client';

const TEXTO: Record<Exclude<EstadoDoPush, 'indisponivel' | 'sem-chave'>, string> = {
  desligado: 'Receba um aviso na hora de cada dose, mesmo com o app fechado. O aviso só diz que há um lembrete; o nome do remédio nunca sai deste aparelho.',
  ligado: 'Avisos ligados neste aparelho. Eles valem para os próximos 3 dias e se renovam sempre que você abre o app.',
  bloqueado: 'As notificações estão bloqueadas neste navegador. Libere nas configurações do navegador para receber avisos.',
};

/**
 * Liga e desliga o aviso com o app fechado. Some por inteiro enquanto o aparelho não suporta ou a chave do servidor
 * não está configurada: nada é pedido ao navegador sem a pessoa tocar no botão.
 */
export function AvisosDePush({ avisos, aoAvisar, explicacao, oculto = false, sincronizar = true, semSuporte = null }: { avisos: readonly AvisoDePush[]; aoAvisar: (texto: string, erro: boolean) => void; /** Troca o texto do estado desligado. */ explicacao?: string; /** Mantém o servidor em dia sem mostrar nada. */ oculto?: boolean; /** Falso quando outra cópia na tela já reenvia a agenda. */ sincronizar?: boolean; /** No lugar de nada quando o aparelho não recebe avisos. */ semSuporte?: ReactNode }) {
  const [estado, setEstado] = useState<EstadoDoPush | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const conta = useContext(AccountConnectionContext)?.account ?? null;
  const ultimaAssinatura = useRef('');
  const assinatura = assinaturaDosAvisos(avisos);
  const avisosRef = useRef(avisos);
  avisosRef.current = avisos;

  useEffect(() => { void estadoDoPush().then(setEstado); }, []);

  // Com os avisos ligados, o servidor recebe a agenda nova só quando ela mudou (e depois de uma pausa curta).
  useEffect(() => {
    if (!sincronizar || estado !== 'ligado' || assinatura === ultimaAssinatura.current) return;
    const espera = window.setTimeout(() => {
      enviarAvisos(conta, avisosRef.current).then(() => { ultimaAssinatura.current = assinatura; }, () => { /* tenta de novo na próxima mudança */ });
    }, 1500);
    return () => window.clearTimeout(espera);
  }, [sincronizar, estado, assinatura, conta]);

  if (oculto || !estado) return null;
  if (estado === 'indisponivel' || estado === 'sem-chave') return <>{semSuporte}</>;
  const ligado = estado === 'ligado';

  const alternar = async () => {
    setOcupado(true);
    try {
      if (ligado) { await desligarPush(conta); ultimaAssinatura.current = ''; aoAvisar('Avisos desligados neste aparelho.', false); }
      else { await ligarPush(conta, avisos); ultimaAssinatura.current = assinatura; aoAvisar('Avisos ligados neste aparelho.', false); }
    } catch (error) {
      aoAvisar(error instanceof Error ? error.message : 'Não foi possível mudar os avisos.', true);
    } finally {
      setEstado(await estadoDoPush());
      setOcupado(false);
    }
  };

  return <section className="botica-push" aria-labelledby="botica-push-titulo">
    <div className="ds-secao"><h2 id="botica-push-titulo">Avisos com o app fechado</h2>
      {estado !== 'bloqueado' && <button type="button" className="ds-elo" aria-pressed={ligado} disabled={ocupado} onClick={() => void alternar()}>
        {ligado ? <BellOff size={16} aria-hidden="true" /> : <Bell size={16} aria-hidden="true" />}{ligado ? 'Desligar' : 'Ligar neste aparelho'}</button>}</div>
    <p className="botica-limites">{estado === 'desligado' && explicacao ? explicacao : TEXTO[estado]}</p>
  </section>;
}
