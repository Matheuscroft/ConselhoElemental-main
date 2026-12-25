/** O momento e a afinidade (ADR-031, fase 7). Convite, nunca condição: todo ritual vale em qualquer hora. */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ELEMENTS } from '@/constants';
import { useAstrologia } from '@/components/astrologia/useAstrologia';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { FEITOS_PARA_LER, TENDENCIAS, elementosPraticados, tendenciaDoMapa } from '@/lib/altar/afinidade';
import { diaPlanetario, horaEm, planetaDoDia, type HoraPlanetaria } from '@/lib/altar/momento';
import { deslocamentoEm } from '@/lib/astrologia/fuso';
import { calcularMapa } from '@/lib/astrologia/mapa';
import { mapaPronto } from '@/lib/astrologia/nascimento';
import { useSanctuaryCityPreference } from '@/lib/temporal/sanctuary-city';
import { useAppStore } from '@/stores/appStore';
import type { ElementId } from '@/types';

const maiuscula = (texto: string) => texto[0].toUpperCase() + texto.slice(1);
const nomes = (elementos: readonly ElementId[]) => elementos.map(id => ELEMENTS[id].name).join(' e ');

export default function Momento({ hoje, planetas = true }: { hoje: string; /** Sem eles, fica só a Lua: nem todo caminho usa astrologia. */ planetas?: boolean }) {
  const { city } = useSanctuaryCityPreference(), [agora, setAgora] = useState(() => new Date());
  useEffect(() => { const relogio = setInterval(() => setAgora(new Date()), 60_000); return () => clearInterval(relogio); }, []);
  const dia = useMemo(() => diaPlanetario(agora, city, instante => deslocamentoEm(instante.getTime(), city.timeZone) / 60_000), [agora, city]);
  const relogio = useMemo(() => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: city.timeZone }), [city]);
  const planeta = dia?.planeta ?? planetaDoDia(hoje), hora = dia ? horaEm(dia, agora) : undefined, faixa = (item: HoraPlanetaria) => `${relogio.format(item.inicio)} às ${relogio.format(item.fim)}`;
  return <section className="ds-moldura" aria-labelledby="altar-momento">
    <h2 id="altar-momento" className="ds-titulo-ornado">O momento</h2>
    <ul className="liceu-lista liceu-fios">
      {planetas && <li className="altar-linha"><div><strong>Dia {planeta.de}</strong><small>{maiuscula(planeta.temas)}</small></div></li>}
      {planetas && hora && <li className="altar-linha"><div><strong>Hora {hora.planeta.de}</strong><small>{maiuscula(hora.planeta.temas)} · até {relogio.format(hora.fim)}</small></div></li>}
      <li className="altar-linha"><div><strong>{lunarSnapshot(agora).name}</strong></div></li>
    </ul>
    {planetas && dia && <details className="altar-grupo altar-horas"><summary>As horas do dia</summary><div>
      <ul className="liceu-lista">{dia.horas.map(item => <li key={item.inicio.getTime()} data-agora={item === hora ? '' : undefined} aria-current={item === hora ? 'time' : undefined}><span>{item.planeta.nome}</span><span>{faixa(item)}</span></li>)}</ul>
      <p className="liceu-nota">Pelo sol de {city.name}: 12 partes do nascer ao pôr, outras 12 até nascer de novo. Por isso a hora não tem 60 minutos, e o dia do planeta começa ao nascer do sol.</p>
    </div></details>}
    <p className="liceu-nota">{planetas && 'É o que a tradição costuma ligar a cada planeta. '}Todo ritual vale em qualquer hora.</p>
  </section>;
}

/** O mapa sugere, a prática mostra. Lado a lado, sem somar e sem porcentagem. */
export function Afinidade() {
  const { dados, nascimento } = useAstrologia(), registros = useAppStore(state => state.altarRegistros);
  const mapa = useMemo(() => nascimento && mapaPronto(dados, nascimento) ? calcularMapa(nascimento, dados) : null, [dados, nascimento]);
  const doMapa = mapa ? tendenciaDoMapa(mapa.elementos) : [], daPratica = elementosPraticados(registros);
  return <section className="ds-moldura" aria-labelledby="altar-afinidade">
    <h2 id="altar-afinidade" className="ds-titulo-ornado">Mapa e prática</h2>
    <div className="altar-lado-a-lado">
      <div><h3>Seu mapa sugere</h3>{!mapa ? <p>Seu mapa ainda não está no app. <Link className="ds-elo" to="/astrolabio">Fazer o mapa</Link></p>
        : doMapa.length ? <><strong>{nomes(doMapa)}</strong>{doMapa.map(id => <p key={id}>{maiuscula(TENDENCIAS[id])}.</p>)}</> : <p>Os quatro elementos por igual.</p>}</div>
      <div><h3>Você pratica mais</h3>{daPratica.length ? <strong>{nomes(daPratica)}</strong> : <p>Aparece depois de {FEITOS_PARA_LER} práticas ou rituais.</p>}</div>
    </div>
    <p className="liceu-nota">Uma tendência, não um limite. Não muda pontos.</p>
  </section>;
}
