import { useMemo, useState } from 'react';
import { Orbit } from 'lucide-react';
import { useLiveDate } from '@/components/temporal/celestial/useLiveDate';
import { dicasDoMapa } from '@/lib/astrologia/dicas';
import { calcularMapa } from '@/lib/astrologia/mapa';
import { mapaPronto } from '@/lib/astrologia/nascimento';
import { DIAS_ADIANTE, ORBE_DE_TRANSITO, transitosDe, type PontoNatal, type Transito } from '@/lib/astrologia/transitos';
import { Ciclos } from './Ciclos';
import { Dicas } from './Dicas';
import { GlifoAspecto, GlifoCorpo } from './Glifos';
import { diaCurto, itemDoTransito, nomeDoPonto, periodoDoTransito, tituloDoTransito, type Item } from './itens';
import { Leitura } from './Leitura';
import { Secao } from './Listas';
import { useAstrologia } from './useAstrologia';

const POUCOS = 4;

/** Os astros de hoje sobre o mapa da pessoa. Calculado no aparelho, uma vez por dia. */
export function Transitos({ onCadastrar }: { onCadastrar: () => void }) {
  const { dados, nascimento } = useAstrologia();
  const { now } = useLiveDate();
  const dia = Math.floor(now.getTime() / 86_400_000);
  const agora = useMemo(() => new Date(dia * 86_400_000 + 43_200_000), [dia]);
  const mapa = useMemo(() => nascimento && mapaPronto(dados, nascimento) ? calcularMapa(nascimento, dados) : null, [dados, nascimento]);
  const lista = useMemo(() => mapa ? transitosDe(mapa, agora) : [], [mapa, agora]);
  const dicas = useMemo(() => dicasDoMapa(lista, nomeDoPonto), [lista]);
  const [aberto, setAberto] = useState<Item | null>(null);

  if (!mapa) {
    return <div className="astro-aba">
      <div className="ds-convite">
        <i className="ds-convite-medalhao" aria-hidden="true"><Orbit size={28} /></i>
        <p>Os trânsitos comparam o céu de hoje com o do seu nascimento. Para isso, o Astrolábio precisa do seu mapa.</p>
        <button type="button" className="ds-botao" data-tipo="primario" onClick={onCadastrar}>Cadastrar meu mapa</button>
      </div>
    </div>;
  }

  const abrir = (t: Transito) => setAberto(itemDoTransito(t, agora));
  const emCurso = lista.filter(t => t.situacao === 'agora');
  const adiante = lista.filter(t => t.situacao === 'adiante').sort((a, b) => a.inicio!.getTime() - b.inicio!.getTime());

  return <div className="astro-aba">
    {!mapa.angulos && <p className="astro-aviso">Sem a hora de nascimento, ficam de fora a Lua, o Ascendente e o Meio do Céu, e as datas são aproximadas.</p>}

    {dicas.length > 0 && <Secao titulo="Dicas para o seu mapa"><Dicas dicas={dicas} /></Secao>}

    <Secao titulo="De fundo, por meses">
      <Lista transitos={emCurso.filter(t => t.lento)} agora={agora} onAbrir={abrir} vazio="Nenhum trânsito longo agora." />
    </Secao>
    <Secao titulo="Passando por estes dias">
      <Lista transitos={emCurso.filter(t => !t.lento)} agora={agora} onAbrir={abrir} vazio="Nenhum trânsito curto hoje." />
    </Secao>
    <Secao titulo={`Começam nos próximos ${DIAS_ADIANTE} dias`}>
      <Lista transitos={adiante} agora={agora} onAbrir={abrir} vazio="Nenhum por enquanto." />
    </Secao>

    <Ciclos mapa={mapa} nascimento={nascimento!} agora={agora} />

    <p className="astro-nota">Contam os astros a até {ORBE_DE_TRANSITO}° do ângulo exato. Na régua, o losango é o pico (vazado quando só chega perto) e o traço claro é hoje. A Lua fica de fora, porque o trânsito dela dura horas.</p>
    <Leitura item={aberto} doCeu onClose={() => setAberto(null)} />
  </div>;
}

function Lista({ transitos, agora, onAbrir, vazio }: { transitos: readonly Transito[]; agora: Date; onAbrir: (t: Transito) => void; vazio: string }) {
  const [todos, setTodos] = useState(false);
  if (!transitos.length) return <p className="astro-nota">{vazio}</p>;
  return <>
    <ul className="astro-transitos">{(todos ? transitos : transitos.slice(0, POUCOS)).map(t => {
      const estado = t.situacao === 'adiante' ? '' : t.orbe === null ? 'entre uma passagem e outra' : `hoje a ${t.orbe.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}°`;
      return <li key={`${t.chave}-${t.inicio?.getTime()}`}><button type="button" onClick={() => onAbrir(t)}>
        <span className="astro-par"><GlifoCorpo corpo={t.astro} /><GlifoAspecto tipo={t.tipo} /><Ponto ponto={t.ponto} /></span>
        <span>{tituloDoTransito(t)}</span>
        <Regua transito={t} agora={agora} />
        <small>{[periodoDoTransito(t, agora), estado, t.picos.length > 1 ? `${t.picos.length} picos` : t.picos[0] ? `pico ${diaCurto(t.picos[0].quando, agora)}` : ''].filter(Boolean).join(' · ')}</small>
      </button></li>;
    })}</ul>
    {transitos.length > POUCOS && <button type="button" className="astro-link" onClick={() => setTodos(!todos)}>{todos ? 'Mostrar menos' : `Ver todos (${transitos.length})`}</button>}
  </>;
}

function Ponto({ ponto }: { ponto: PontoNatal }) {
  if (ponto === 'ascendente') return <b aria-hidden="true">As</b>;
  if (ponto === 'meioDoCeu') return <b aria-hidden="true">MC</b>;
  return <GlifoCorpo corpo={ponto} />;
}

/** O período inteiro numa linha: picos e o dia de hoje. A mesma informação está em texto logo abaixo. */
function Regua({ transito, agora }: { transito: Transito; agora: Date }) {
  const { inicio, fim, picos } = transito;
  if (!inicio || !fim) return <span aria-hidden="true" />;
  const de = Math.min(inicio.getTime(), agora.getTime());
  const total = fim.getTime() - de || 1;
  const em = (data: Date) => ({ left: `${Math.round(((data.getTime() - de) / total) * 1000) / 10}%` });
  return <span className="astro-regua" aria-hidden="true">
    {picos.map(pico => <i key={pico.quando.getTime()} style={em(pico.quando)} data-perto={pico.exato ? undefined : ''} />)}
    <u style={em(agora)} />
  </span>;
}
