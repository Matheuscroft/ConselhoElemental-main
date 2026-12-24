import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { InterruptorHemisferio } from '@/components/cycles/ceu/InterruptorHemisferio';
import { LuaLeitura } from '@/components/cycles/ceu/LuaLeitura';
import { LuaPalco } from '@/components/cycles/ceu/LuaPalco';
import { Lunario } from '@/components/cycles/ceu/Lunario';
import { PaginaDoCeu } from '@/components/cycles/ceu/PaginaDoCeu';
import { useViagemNoTempo } from '@/components/cycles/ceu/useViagemNoTempo';
import { IntencaoDaLua } from '@/components/metas-do-ceu/IntencaoDaLua';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { useHemisphereView } from '@/components/temporal/celestial/useHemisphereView';
import { useLiveDate } from '@/components/temporal/celestial/useLiveDate';
import { chaveDoDia } from '@/lib/metas-do-ceu/periodos';
import { TEXTOS_EM_REVISAO } from '@/lib/metas-do-ceu/textos';
import { HORA_MS, diaDe, horaDe } from '@/lib/temporal/ciclo-lunar';
import type { LugarDaLua } from '@/lib/temporal/lugares-da-lua';
import { useSanctuaryCityPreference } from '@/lib/temporal/sanctuary-city';

export const Lua = () => {
  const { now } = useLiveDate(), agora = now.getTime(), [hemisphere, setHemisphere] = useHemisphereView(), sul = hemisphere === 'south';
  const tempo = useViagemNoTempo(agora, HORA_MS), { mostrado, viajando, irPara } = tempo;
  const lua = useMemo(() => lunarSnapshot(new Date(mostrado)), [mostrado]), acesa = Math.round(lua.illuminated * 100);
  const { city } = useSanctuaryCityPreference(), [perto, setPerto] = useState(false), [lugar, setLugar] = useState<LugarDaLua | null>(null), trocarPerto = useCallback(() => { setPerto(antes => !antes); setLugar(null); }, []);
  const cena = useRef<HTMLDivElement>(null), reduzido = useMotionPreference();
  const ver = useCallback(() => cena.current?.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth', block: 'start' }), [reduzido]);
  const quando = viajando ? `${diaDe(mostrado, agora)}, às ${horaDe(mostrado)}` : `Agora, ${diaDe(agora, agora)}`;

  return <PaginaDoCeu titulo="Lua" frase="A fase, o mês e a sua intenção" className="lua-pagina" cena={<>
    <LuaPalco vista={cena} agora={agora} sul={sul} tempo={tempo} dito={`${diaDe(mostrado, agora)}, ${lua.name}, ${acesa}% acesa`} perto={perto} aoTrocarPerto={trocarPerto} lugar={lugar} aoEscolher={setLugar} />
    <div className="lv-nome" data-perto={perto || undefined} aria-live={perto ? 'polite' : undefined}><h2>{lugar?.nome ?? lua.name}</h2><p>{lugar?.fato ?? (perto && !viajando ? 'Os mares são planícies de lava fria. Toque num nome.' : quando)}</p></div>
  </>}>
    <LuaLeitura lua={lua} sul={sul} agora={agora} viajando={viajando} cidade={city} aoIr={irPara} />
    <Lunario dia={chaveDoDia(new Date(mostrado))} hoje={chaveDoDia(now)} sul={sul} nome={lua.name} acesa={acesa} aoEscolher={irPara} aoVer={ver} />
    <IntencaoDaLua now={now} south={sul} />
    <Link className="ceu-elo" to="/temporal/mes"><span><strong>Encontre espaço no seu mês</strong><small>Volte ao planejamento das suas atividades.</small></span><ArrowRight size={20} aria-hidden="true" /></Link>
    <details className="ceu-dobra ds-dobra"><summary>Como esta página funciona</summary>
      <InterruptorHemisferio valor={hemisphere} onChange={setHemisphere} />
      <p>A Lua é a de verdade: a posição do Sol, o lado que ela mostra e o tamanho são calculados para o instante escolhido. A inclinação dela no céu depende de onde você está e não aparece aqui. O nascer e o pôr são os de {city.name}, a cidade do santuário, que se escolhe na sua conta, no alto da tela. Os outros horários seguem o fuso do aparelho, {Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/^.*\//, '').replaceAll('_', ' ')}.</p>
      <p>A intenção e as frases não dão pontos: quem pontua é o que você faz nos ciclos e encargos.{TEXTOS_EM_REVISAO ? ' Os textos dos momentos estão em revisão.' : ''}</p>
      <p>Cálculos feitos no aparelho com Astronomy Engine. Mapas da superfície: <a href="https://svs.gsfc.nasa.gov/4720/" target="_blank" rel="noreferrer">NASA’s Scientific Visualization Studio, CGI Moon Kit</a>, com dados LRO, LROC e LOLA.</p>
    </details>
  </PaginaDoCeu>;
};
