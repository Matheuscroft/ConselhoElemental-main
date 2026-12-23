import { useMemo } from 'react';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { JANELA_DE_DIAS, MINIMO_DE_DIAS, diferencaDoHumor, diferencaDoSono, oQueAndaJunto } from '@/lib/arcadia/cruzamentos';
import { horas } from '@/lib/arcadia/regras';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { Cruzamento } from '@/lib/mare/padroes';
import { useAppStore } from '@/stores/appStore';

const Linha = ({ nome, valor, apoio }: { nome: string; valor: string; apoio: string }) => <li className="arc-junto">
  <p><strong>{nome}</strong><span>{valor}</span></p><small>{apoio}</small></li>;
const dias = ({ diasCom, diasSem }: Cruzamento) => `${diasCom} dias com lazer, ${diasSem} sem registro`;

/** Os dias com lazer ao lado dos outros: humor, energia e a noite seguinte. Só para quem também usa a Maré ou o Repouso. */
export function AndaJunto() {
  const registros = useAppStore(state => state.arcadiaRegistros), momentosDoLacos = useAppStore(state => state.lacosMomentos);
  const mares = useAppStore(state => state.mares), noites = useAppStore(state => state.sleepEntries);
  useCalendarioLocal();
  const hoje = dailyDateKey(new Date());
  const { humor, energia, sono, porTipo } = useMemo(() => oQueAndaJunto({ registros, momentosDoLacos, mares, noites }, hoje), [registros, momentosDoLacos, mares, noites, hoje]);
  if (!registros.length || !(mares.length || noites.length)) return null;
  const tem = humor || energia || sono;
  return <section className="ds-moldura arcadia-secao" aria-labelledby="arcadia-junto">
    <h2 id="arcadia-junto" className="ds-titulo-ornado">O que anda junto</h2>
    {tem ? <>
      <ul className="arcadia-lista">
        {humor && <Linha nome="Humor" valor={diferencaDoHumor(humor)} apoio={dias(humor)} />}
        {energia && <Linha nome="Energia" valor={diferencaDoHumor(energia)} apoio={dias(energia)} />}
        {sono && <Linha nome="Sono na noite seguinte" valor={diferencaDoSono(sono)}
          apoio={`${horas(Math.round(sono.mediaCom))} depois de lazer, ${horas(Math.round(sono.mediaSem))} nas outras noites (${sono.diasCom} e ${sono.diasSem})`} />}
      </ul>
      {porTipo.length > 1 && <details><summary>Humor por tipo de lazer</summary>
        <ul className="arcadia-lista">{porTipo.map(item => <Linha key={item.id} nome={item.nome} valor={diferencaDoHumor(item)} apoio={`${item.diasCom} dias com, ${item.diasSem} sem nenhum lazer`} />)}</ul>
      </details>}
      <p className="arcadia-nota">Últimos {JANELA_DE_DIAS} dias, até ontem.{(humor || energia) && ' Humor e energia vão de −3 a +3, como na Maré.'} Andar junto não é causa: só mostra o que coincidiu nos seus registros.</p>
    </> : <p className="arcadia-nota">Aparece com {MINIMO_DE_DIAS} dias com lazer e {MINIMO_DE_DIAS} sem, quando também houver humor na Maré ou noites no Repouso.</p>}
  </section>;
}
