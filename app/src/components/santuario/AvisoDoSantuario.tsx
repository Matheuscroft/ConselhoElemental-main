import { useState } from 'react';
import { Bell } from 'lucide-react';
import { AvisosDePush } from '@/components/botica/AvisosDePush';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';
import { avisosConfigurados } from '@/lib/push/push-client';
import { HORA_SUGERIDA_DO_SANTUARIO, gravarHoraDoSantuario, lerHoraDoSantuario } from '@/lib/push/santuario';

/** Um aviso por dia, na hora escolhida, só quando há um recado de atenção (ADR-023, fase 3). */
export function AvisoDoSantuario() {
  const [hora, setHora] = useState(lerHoraDoSantuario);
  const [retorno, setRetorno] = useState('');
  if (!avisosConfigurados()) return null;
  const mudar = (nova: string) => { gravarHoraDoSantuario(nova); setHora(nova); };
  return <section className="ajuste" aria-labelledby="rc-aviso">
    <div className="ajuste-linha">
      <Bell size={20} aria-hidden="true" />
      <div><h3 id="rc-aviso">Avisar no celular</h3><p>{hora ? `Às ${hora}, se algo pedir atenção` : 'Desligado'}</p></div>
      <button type="button" role="switch" className="ajuste-chave" aria-checked={!!hora} aria-labelledby="rc-aviso" onClick={() => mudar(hora ? '' : HORA_SUGERIDA_DO_SANTUARIO)}><span /></button>
    </div>
    {hora && <>
      <CarrosselDeHora rotulo="Hora do aviso" value={hora} onChange={mudar} />
      <AvisosDePush aoAvisar={setRetorno} explicacao="Ligue as notificações para o aviso chegar com o app fechado. Ele só diz que há um lembrete, nunca qual."
        semSuporte={<p className="ajuste-nota">Este aparelho não recebe avisos com o app fechado. No iPhone, instale o app na tela inicial primeiro.</p>} />
      {retorno && <p className="ajuste-nota" role="status">{retorno}</p>}
    </>}
  </section>;
}
