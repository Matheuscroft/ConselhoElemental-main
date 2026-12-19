import { useId, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getSeason } from '@/constants';
import { TemporalLayout } from '@/pages/temporal/TemporalLayout';
import { useLiveDate } from '@/components/temporal/celestial/useLiveDate';
import { useHemisphereView } from '@/components/temporal/celestial/useHemisphereView';
import { seasonCycle } from '@/components/temporal/celestial/season-presentation';
import { CenaDaTela } from '@/components/mais/CenaDaTela';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { EstacaoPalco } from '@/components/cycles/ceu/EstacaoPalco';
import { LinhaDoAno } from '@/components/cycles/ceu/LinhaDoAno';
import { CartasDeEstacao } from '@/components/cycles/ceu/CartasDeEstacao';
import { MetaDaEstacao } from '@/components/metas-do-ceu/MetaDaEstacao';
import { TemaDoAno } from '@/components/metas-do-ceu/TemaDoAno';
import { OAno } from '@/components/metas-do-ceu/OAno';
import '@/components/cycles/ceu/estacoes-pagina.css';

/** Leva a página ao palco e o palco à cena escolhida (a mesma ação do toque nas miniaturas). */
function rolarAteCena(indice: number, reduzido: boolean) {
  const rolo = document.querySelector<HTMLElement>('.esc-rolo');
  const palco = document.querySelector<HTMLElement>('.est-palco');
  if (!rolo || !palco) return;
  const comportamento = reduzido ? 'auto' : 'smooth';
  rolo.scrollTo({ left: indice * rolo.clientWidth, behavior: comportamento });
  const topo = Number.parseFloat(getComputedStyle(palco).scrollMarginTop) || 0;
  window.scrollTo({ top: Math.max(0, window.scrollY + palco.getBoundingClientRect().top - topo), behavior: comportamento });
}

export const Estacoes = () => {
  const { now } = useLiveDate();
  const [hemisphere, setHemisphere] = useHemisphereView();
  const reduzido = useMotionPreference();
  const seasons = useMemo(() => seasonCycle(now, (date) => getSeason(date, { hemisphere })), [now, hemisphere]);
  const current = seasons[0];
  const idLinha = useId();
  const idCartas = useId();
  return <TemporalLayout title="Estações" subtitle="Quatro capítulos para observar a passagem do tempo e olhar para sua jornada." className="temporal-seasons" variant="pilula">
    <CenaDaTela tela="estacoes" className="est-cena">
      <EstacaoPalco key={hemisphere} estacoes={seasons} now={now} hemisphere={hemisphere} onHemisphere={setHemisphere} />
      <TemaDoAno now={now} />
      <MetaDaEstacao now={now} />
      <section className="ee-sec ds-moldura" aria-labelledby={idLinha}>
        <h2 id={idLinha} className="ds-titulo-ornado">A linha do ano</h2>
        <LinhaDoAno estacoes={seasons} now={now} onIr={(i) => rolarAteCena(i, reduzido)} />
      </section>
      <section className="ee-sec est-explorar ds-moldura" aria-labelledby={idCartas}>
        <h2 id={idCartas} className="ds-titulo-ornado">Cartas das estações</h2>
        <CartasDeEstacao key={`${hemisphere}-${current?.start.toISOString()}`} estacoes={seasons} />
      </section>
      <OAno now={now} />
      <Link className="ee-ano ds-moldura" to="/temporal/ano">
        <span className="ee-ano-texto"><strong>Veja sua jornada ao longo do ano</strong><small>Meses, atividades e datas que você quer lembrar.</small></span>
        <LinhaDoAno estacoes={seasons} now={now} mini />
        <ArrowRight className="ee-ano-seta" size={20} aria-hidden="true" />
      </Link>
      <details className="ee-rodape ds-dobra"><summary>Como esta página funciona</summary>
        <p>As estações começam nos solstícios e equinócios, calculados para o seu horário; o dia em que acontecem já conta inteiro. Elas são opostas entre os hemisférios; o clima local pode seguir outros ritmos.</p>
        <p>O hemisfério inicial usa a latitude já salva no app; sem ela, o padrão é Sul. A seleção acima muda apenas esta visualização. Os textos são convites à reflexão. O tema do ano, as metas e as etapas não dão pontos, e o selo de um "Cumpri" é só visual: quem pontua é o que você faz nos ciclos e encargos.</p>
      </details>
    </CenaDaTela>
  </TemporalLayout>;
};
