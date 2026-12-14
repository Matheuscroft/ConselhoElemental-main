import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { Oraculo as Modulo } from '@/components/oraculo/Oraculo';
import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { APP_ROUTES } from '@/lib/app-routes';
import { chaveDoDia } from '@/lib/mare/registros';
import { lerLeituras } from '@/lib/oraculo/leitura';
import { lerNotas } from '@/lib/oraculo/notas';
import { lerTiragensProprias } from '@/lib/oraculo/tiragens-proprias';
import { lerCuidados } from '@/lib/oraculo/cuidado';
import { useAppStore } from '@/stores/appStore';
import '@/styles/elemental-design-system.css';

const rota = APP_ROUTES.find(r => r.id === 'oraculo')!;

/** Tarô (ADR-014): carta do dia, leituras, diário e as 78 cartas. Não dá pontos. */
export default function Oraculo() {
  const guardadas = useAppStore(state => state.leiturasDoOraculo);
  const guardadasNotas = useAppStore(state => state.notasDoOraculo);
  const guardadasTiragens = useAppStore(state => state.tiragensDoOraculo);
  const guardadosCuidados = useAppStore(state => state.cuidadosDoBaralho);
  const { guardarLeitura, mudarLeitura, apagarLeitura, apagarLeituras, salvarNotaDaCarta, salvarTiragem, apagarTiragem, registrarCuidado, apagarCuidado } = useAppStore.getState();
  // O que veio da conta é conferido: uma linha que não é uma leitura não aparece, mas também não é apagada.
  const leituras = useMemo(() => lerLeituras(guardadas), [guardadas]);
  const notas = useMemo(() => lerNotas(guardadasNotas), [guardadasNotas]);
  const tiragens = useMemo(() => lerTiragensProprias(guardadasTiragens), [guardadasTiragens]);
  const cuidados = useMemo(() => lerCuidados(guardadosCuidados), [guardadosCuidados]);
  // Com uma leitura aberta, a capa sai: a mesa fica no alto da tela.
  const [params] = useSearchParams(), lendo = leituras.some(item => item.id === params.get('leitura'));
  return <AppLayout>
    {!lendo && <CapaDeAba capa="oraculo" variante="difusa" titulo={rota.label} subtitulo="Tarô para olhar de outro ângulo" />}
    <Modulo hoje={chaveDoDia(new Date())} acervo={{ leituras, guardar: guardarLeitura, mudar: mudarLeitura, apagar: apagarLeitura, apagarTodas: apagarLeituras, notas, anotarCarta: (carta, texto) => salvarNotaDaCarta(carta, texto), tiragens, salvarTiragem, apagarTiragem, cuidados, registrarCuidado, apagarCuidado }} />
  </AppLayout>;
}
