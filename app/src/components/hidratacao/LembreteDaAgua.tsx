import { useState } from 'react';
import { Bell } from 'lucide-react';
import { AvisosDePush } from '@/components/botica/AvisosDePush';
import { CampoHora } from '@/components/cycles/CampoHora';
import { INTERVALOS, LEMBRETE_SUGERIDO, gravarLembreteDeAgua, lerLembreteDeAgua, type LembreteDeAgua } from '@/lib/push/agua';
import { avisosConfigurados } from '@/lib/push/push-client';
import '@/styles/folha-de-ajustes.css';

const emHoras = (minutos: number) => minutos % 60 ? `${Math.floor(minutos / 60)}h${minutos % 60}` : `${minutos / 60} h`;

/** O lembrete de água por intervalo (item E.2): conta do último gole e para quando a meta do dia é batida. */
export function LembreteDaAgua() {
  const [lembrete, setLembrete] = useState(lerLembreteDeAgua);
  const [retorno, setRetorno] = useState('');
  if (!avisosConfigurados()) return null;
  const mudar = (novo: LembreteDeAgua | null) => { gravarLembreteDeAgua(novo); setLembrete(novo); };
  return <section className="ajuste hidra-lembrete" aria-labelledby="hidra-lembrete">
    <div className="ajuste-linha">
      <Bell size={20} aria-hidden="true" />
      <div><h3 id="hidra-lembrete">Lembrar de beber</h3><p>{lembrete ? `${emHoras(lembrete.cada)} depois do último gole, até bater a meta` : 'Desligado'}</p></div>
      <button type="button" role="switch" className="ajuste-chave" aria-checked={!!lembrete} aria-labelledby="hidra-lembrete" onClick={() => mudar(lembrete ? null : LEMBRETE_SUGERIDO)}><span /></button>
    </div>
    {lembrete && <>
      <div className="ds-fichas ds-fichas--linha hidra-metas" role="group" aria-label="De quanto em quanto tempo">{INTERVALOS.map(cada =>
        <button key={cada} type="button" aria-pressed={lembrete.cada === cada} onClick={() => mudar({ ...lembrete, cada })}>{emHoras(cada)}</button>)}</div>
      <div className="hidra-lembrete-horas">
        <span>Das</span><CampoHora rotulo="Começo dos lembretes" value={lembrete.de} onChange={de => { if (de) mudar({ ...lembrete, de }); }} />
        <span>às</span><CampoHora rotulo="Fim dos lembretes" value={lembrete.ate} onChange={ate => { if (ate) mudar({ ...lembrete, ate }); }} />
      </div>
      <AvisosDePush aoAvisar={setRetorno} explicacao="Ligue as notificações para o lembrete chegar com o app fechado."
        semSuporte={<p className="ajuste-nota">Este aparelho não recebe avisos com o app fechado. No iPhone, instale o app na tela inicial primeiro.</p>} />
      {retorno && <p className="ajuste-nota" role="status">{retorno}</p>}
    </>}
  </section>;
}
