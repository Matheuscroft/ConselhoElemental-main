import { ESTADOS, type LeituraDosChakras } from '@/lib/chakras/leitura';
import type { ChakraId } from '@/lib/chakras/chakras';
import { humorDaJanela, janelaDe, paralelosDoChakra, type DadosDoApp } from '@/lib/chakras/paralelos';
import { chaveDoDia } from '@/lib/mare/registros';
import { noDiaDaLeitura } from '@/lib/oraculo/com-o-app';
import { useAppStore } from '@/stores/appStore';

const curto = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

function useDadosDoApp(): DadosDoApp {
  return {
    sleepEntries: useAppStore(state => state.sleepEntries), cofreLancamentos: useAppStore(state => state.cofreLancamentos),
    foodEntries: useAppStore(state => state.foodEntries), mares: useAppStore(state => state.mares), habits: useAppStore(state => state.habits),
    tasks: useAppStore(state => state.tasks), workShifts: useAppStore(state => state.workShifts), idiomas: useAppStore(state => state.idiomas),
    leiturasDoOraculo: useAppStore(state => state.leiturasDoOraculo) as DadosDoApp['leiturasDoOraculo'], diarioDoCeu: useAppStore(state => state.diarioDoCeu),
  };
}

/** Na ficha: o que os outros módulos anotaram nas mesmas duas semanas, ao lado do que a pessoa respondeu. */
export function NoApp({ chakra, leitura }: { chakra: ChakraId; leitura?: LeituraDosChakras }) {
  const dados = useDadosDoApp();
  const janela = janelaDe(leitura?.dia ?? chaveDoDia(new Date()));
  const linhas = paralelosDoChakra(chakra, dados, janela);
  if (!linhas.length) return null;
  return <div className="chak-no-app">
    <dt>{leitura ? 'No app, nas duas semanas da sua leitura' : 'No app, nas últimas duas semanas'} ({curto(janela.de)} a {curto(janela.ate)})</dt>
    <dd>
      {leitura && <small>Suas respostas: {ESTADOS[leitura.estados[chakra]]}.</small>}
      <ul>{linhas.map(linha => <li key={linha}>{linha}</li>)}</ul>
      <small>É só o que foi anotado. Não muda o resultado.</small>
    </dd>
  </div>;
}

/** No histórico: a Lua e a Maré ao lado de cada leitura, sem dizer que uma causou a outra. */
export function AoLado({ dia }: { dia: string }) {
  const mares = useAppStore(state => state.mares);
  const { lua, mare, usaMare } = noDiaDaLeitura(dia, mares);
  const semanas = usaMare ? humorDaJanela(mares, janelaDe(dia)) : null;
  return <p className="chak-ao-lado">
    Naquele dia: Lua {lua}{mare ? `, Maré “${mare.nome}”` : ''}.
    {semanas?.nome && ` Coincide com um humor em torno de “${semanas.nome}” nas duas semanas (${semanas.dias} dias registrados).`}
  </p>;
}
