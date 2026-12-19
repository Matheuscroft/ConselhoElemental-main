import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { TemporalLayout } from '@/pages/temporal/TemporalLayout';
import { lunarSnapshot, nextLunarQuarters } from '@/components/temporal/celestial/lunar-presentation';
import { useLiveDate } from '@/components/temporal/celestial/useLiveDate';
import { useHemisphereView } from '@/components/temporal/celestial/useHemisphereView';
import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { CenaDaTela } from '@/components/mais/CenaDaTela';
import { LuaCiclo, LuaPalco } from '@/components/cycles/ceu/LuaPalco';
import { IntencaoDaLua } from '@/components/metas-do-ceu/IntencaoDaLua';

export const Lua = () => {
  const { now, refresh } = useLiveDate();
  const [hemisphere, setHemisphere] = useHemisphereView();
  const moon = useMemo(() => lunarSnapshot(now), [now]);
  const upcoming = useMemo(() => nextLunarQuarters(now), [now]);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const south = hemisphere === 'south';

  return <TemporalLayout title="Lua" subtitle="Acompanhe a luz, a fase e os próximos marcos do ciclo lunar." className="temporal-lunar" capa={<CapaDeAba capa="lua" variante="difusa" titulo="Lua" subtitulo="Luz, fase e próximos marcos do ciclo" />}>
    <CenaDaTela tela="lua" className="lua-cena">
      <LuaPalco moon={moon} south={south} now={now} proxima={upcoming[0]} proximas={upcoming} hemisphere={hemisphere} onHemisphere={setHemisphere} onAtualizar={refresh} />
      <p className="temporal-note">Vista 3D calculada para o instante atual. A inclinação aparente no céu depende da sua localização e não é reproduzida nesta vista. Horários em {timeZone}.</p>
      <IntencaoDaLua now={now} south={south} />
      <LuaCiclo moon={moon} south={south} />
      <Link className="temporal-journey-link" to="/temporal/mes"><span><strong>Encontre espaço no seu mês</strong><small>Volte ao planejamento das suas atividades.</small></span><ArrowRight size={20} /></Link>
      <details className="temporal-source ds-dobra"><summary>Sobre esta visualização</summary><p>Efemérides calculadas localmente com Astronomy Engine. Mapas de superfície: <a href="https://svs.gsfc.nasa.gov/4720/" target="_blank" rel="noreferrer">NASA’s Scientific Visualization Studio — CGI Moon Kit</a>, com dados LRO/LROC/LOLA. Sem transmissão de vídeo, simulação de eclipses ou efeitos sobre pontos e recursos do jogo.</p></details>
    </CenaDaTela>
  </TemporalLayout>;
};
