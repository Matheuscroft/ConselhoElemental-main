import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EstacaoLeitura, QuatroEstacoes } from '@/components/cycles/ceu/EstacaoLeitura';
import { EstacoesPalco } from '@/components/cycles/ceu/EstacoesPalco';
import { InterruptorHemisferio } from '@/components/cycles/ceu/InterruptorHemisferio';
import { PaginaDoCeu } from '@/components/cycles/ceu/PaginaDoCeu';
import { estacaoNoDia, luzDaHora } from '@/components/cycles/ceu/estacao-no-dia';
import { useViagemNoTempo } from '@/components/cycles/ceu/useViagemNoTempo';
import { MetaDaEstacao } from '@/components/metas-do-ceu/MetaDaEstacao';
import { OAno } from '@/components/metas-do-ceu/OAno';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { useHemisphereView } from '@/components/temporal/celestial/useHemisphereView';
import { useLiveDate } from '@/components/temporal/celestial/useLiveDate';
import { TEXTOS_EM_REVISAO } from '@/lib/metas-do-ceu/textos';
import { DIA_MS, dataDe, diaDe } from '@/lib/temporal/ciclo-lunar';
import { useSanctuaryCityPreference } from '@/lib/temporal/sanctuary-city';

export const Estacoes = () => {
  const { now } = useLiveDate(), agora = now.getTime(), [hemisphere, setHemisphere] = useHemisphereView();
  const tempo = useViagemNoTempo(agora, DIA_MS / 2), { mostrado, viajando, irPara } = tempo;
  const estacao = useMemo(() => estacaoNoDia(mostrado, hemisphere), [mostrado, hemisphere]);
  const { city } = useSanctuaryCityPreference(), [escolha, setEscolha] = useState<'dia' | 'noite' | null>(null);
  // Agora, a ilha tem a luz desta hora na cidade; viajando, cada estação vem na hora mais bonita dela (o inverno, com a aurora). Quem escolhe dia ou noite manda.
  const hora = useMemo(() => luzDaHora(agora, city), [agora, city]), porSi = viajando ? estacao.indice === 3 : hora.dia < .5, escuro = escolha ? escolha === 'noite' : porSi;
  const luz = useMemo(() => escolha ? { dia: escolha === 'dia' ? 1 : 0, poente: 0, lua: true } : viajando ? undefined : hora, [escolha, viajando, hora]);
  const trocarLuz = useCallback(() => setEscolha(!escuro === porSi ? null : escuro ? 'dia' : 'noite'), [escuro, porSi]), voltar = useCallback(() => { setEscolha(null); irPara(null); }, [irPara]);
  const cena = useRef<HTMLDivElement>(null), reduzido = useMotionPreference();
  // A leitura fica abaixo da ilha: quem escolhe a próxima estação ali volta para ver a ilha mudar.
  const irVendo = useCallback((quando: number) => { irPara(quando); cena.current?.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth', block: 'start' }); }, [irPara, reduzido]);

  return <PaginaDoCeu titulo="Estações" frase="O Sol, o ano e as suas metas" className="estacoes-pagina" cena={<>
    <EstacoesPalco vista={cena} agora={agora} sul={hemisphere === 'south'} tempo={tempo} indice={estacao.indice} dia={estacao.dia} dias={estacao.dias} dito={`${diaDe(mostrado, agora)}, ${estacao.nome}, ${estacao.dia}º dia de ${estacao.dias}`} luz={luz} escuro={escuro} aoTrocarLuz={trocarLuz} aoVoltar={voltar} />
    <div className="lv-nome"><h2>{estacao.nome}</h2><p>{viajando ? dataDe(mostrado, agora) : `Hoje, ${dataDe(agora, agora)}`}, {estacao.dia}º dia de {estacao.dias}</p></div>
    <QuatroEstacoes agora={agora} mostrado={mostrado} indice={estacao.indice} hemisferio={hemisphere} aoIr={irPara} />
  </>}>
    <EstacaoLeitura estacao={estacao} mostrado={mostrado} agora={agora} viajando={viajando} hemisferio={hemisphere} cidade={city} aoIr={irVendo} />
    <MetaDaEstacao now={now} />
    <OAno now={now} />
    <Link className="ceu-elo" to="/temporal/ano"><span><strong>Veja sua jornada ao longo do ano</strong><small>Meses, atividades e datas que você quer lembrar.</small></span><ArrowRight size={20} aria-hidden="true" /></Link>
    <details className="ceu-dobra ds-dobra"><summary>Como esta página funciona</summary>
      <InterruptorHemisferio valor={hemisphere} onChange={setHemisphere} />
      <p>Hoje, a ilha tem a luz desta hora em {city.name}, de onde você olha o céu, e a Lua do céu dela vem na fase da data. Em outro dia, cada estação aparece na hora mais bonita dela. A lanterna da árvore e o botão do canto trocam o dia pela noite. A cidade se escolhe na sua conta, no alto da tela.</p>
      <p>As estações começam nos solstícios e equinócios, calculados para o seu horário; o dia em que acontecem já conta inteiro. Elas são opostas entre os hemisférios; o clima local pode seguir outros ritmos.</p>
      <p>O hemisfério inicial usa a latitude já salva no app; sem ela, o padrão é Sul. A seleção acima muda apenas esta visualização. Os textos são convites à reflexão{TEXTOS_EM_REVISAO ? ', e os dos signos estão em revisão' : ''}. O tema do ano, as metas e as etapas não dão pontos, e o selo de um "Cumpri" é só visual: quem pontua é o que você faz nos ciclos e encargos.</p>
    </details>
  </PaginaDoCeu>;
};
