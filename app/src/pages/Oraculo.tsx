import { useMemo } from 'react';
import { AppLayout } from '@/components/layout';
import { useAstrologia } from '@/components/astrologia/useAstrologia';
import { calcularMapa } from '@/lib/astrologia/mapa';
import { mapaPronto } from '@/lib/astrologia/nascimento';
import { Oraculo as Modulo } from '@/components/oraculo/Oraculo';
import { chaveDoDia } from '@/lib/mare/registros';
import { lerLeituras } from '@/lib/oraculo/leitura';
import { lerNotas } from '@/lib/oraculo/notas';
import { lerTiragensProprias } from '@/lib/oraculo/tiragens-proprias';
import { lerCuidados } from '@/lib/oraculo/cuidado';
import { lerEstudo } from '@/lib/oraculo/estudo';
import { lerBaralhos } from '@/lib/oraculo/meus-baralhos';
import { lerConsultas } from '@/lib/oraculo/outras-artes';
import { useAppStore } from '@/stores/appStore';
import '@/styles/elemental-design-system.css';

/** Tarô (ADR-014): carta do dia, leituras, diário e as 78 cartas. Não dá pontos. */
export default function Oraculo() {
  const guardadas = useAppStore(state => state.leiturasDoOraculo);
  const guardadasNotas = useAppStore(state => state.notasDoOraculo);
  const guardadasTiragens = useAppStore(state => state.tiragensDoOraculo);
  const guardadosCuidados = useAppStore(state => state.cuidadosDoBaralho);
  const mares = useAppStore(state => state.mares);
  const guardadoEstudo = useAppStore(state => state.estudoDoOraculo);
  const estudo = useMemo(() => lerEstudo(guardadoEstudo), [guardadoEstudo]);
  const guardadosBaralhos = useAppStore(state => state.baralhosDoOraculo);
  const baralhos = useMemo(() => lerBaralhos(guardadosBaralhos), [guardadosBaralhos]);
  const { dados, nascimento } = useAstrologia();
  const mapa = useMemo(() => nascimento && mapaPronto(dados, nascimento) ? calcularMapa(nascimento, dados) : null, [dados, nascimento]);
  const { guardarLeitura, mudarLeitura, apagarLeitura, apagarLeituras, salvarNotaDaCarta, salvarTiragem, apagarTiragem, registrarCuidado, apagarCuidado, guardarEstudo, salvarBaralho, apagarBaralho, guardarConsulta, apagarConsulta } = useAppStore.getState();
  const guardadasConsultas = useAppStore(state => state.consultasDoOraculo), consultas = useMemo(() => lerConsultas(guardadasConsultas), [guardadasConsultas]);
  // O que veio da conta é conferido: uma linha que não é uma leitura não aparece, mas também não é apagada.
  const leituras = useMemo(() => lerLeituras(guardadas), [guardadas]);
  const notas = useMemo(() => lerNotas(guardadasNotas), [guardadasNotas]);
  const tiragens = useMemo(() => lerTiragensProprias(guardadasTiragens), [guardadasTiragens]);
  const cuidados = useMemo(() => lerCuidados(guardadosCuidados), [guardadosCuidados]);
  return <AppLayout>
    <Modulo hoje={chaveDoDia(new Date())} acervo={{ consultas, guardarConsulta, apagarConsulta, leituras, guardar: guardarLeitura, mudar: mudarLeitura, apagar: apagarLeitura, apagarTodas: apagarLeituras, notas, anotarCarta: (carta, texto) => salvarNotaDaCarta(carta, texto), tiragens, salvarTiragem, apagarTiragem, cuidados, registrarCuidado, apagarCuidado, mares, mapa, estudo, guardarEstudo, baralhos, salvarBaralho, apagarBaralho }} />
  </AppLayout>;
}
