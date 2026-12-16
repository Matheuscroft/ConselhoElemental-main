import { useId, type ReactNode } from 'react';
import { MoonDisc } from '@/components/temporal/celestial/MoonDisc';
import { lunarSnapshot, nextLunarQuarters } from '@/components/temporal/celestial/lunar-presentation';
import { ASTROS, nomeDoAstro, type AstroId } from '@/lib/astrologia/astros';
import {
  apsidesDaLua, constelacaoDe, elongacaoDaLua, emVoltaDoSol, estaRetrogradoEm, KM_PER_AU, ondeALua, proximaMudancaDeSigno,
  retrogradoDaVez, vistoDaTerra, VOLTA_EM_DIAS,
} from '@/lib/astrologia/orbitas';
import { grauNoSigno, SIGNOS, textoDaPosicao, textoDoGrau } from '@/lib/astrologia/zodiaco';
import { GlifoAstro } from './Glifos';
import type { Escala, Foco, Vista } from './OrbitasMapa';

const diaLongo = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const diaEHora = (ms: number) => new Date(ms).toLocaleString('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const posicaoEm = (id: AstroId, ms: number) => textoDaPosicao(vistoDaTerra(id, ms).longitude);

function distancia(ua: number): string {
  const km = ua * KM_PER_AU;
  if (km < 1e6) return `${Math.round(km).toLocaleString('pt-BR')} km`;
  if (km < 1e9) return `${Math.round(km / 1e6).toLocaleString('pt-BR')} milhões de km`;
  return `${(km / 1e9).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} bilhões de km`;
}
function tempoDaLuz(ua: number): string {
  const s = ua * 499.005;
  if (s < 100) return `${s.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} segundo${s < 2 ? '' : 's'}`;
  const minutos = Math.round(s / 60);
  return minutos < 60 ? `${minutos} minutos` : `${Math.floor(minutos / 60)} h ${minutos % 60} min`;
}
function umaVolta(dias: number): string {
  if (dias < 100) return `${dias.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} dias`;
  if (dias < 730) return `${Math.round(dias)} dias`;
  const anos = dias / 365.256;
  return `${anos.toLocaleString('pt-BR', { maximumFractionDigits: anos < 30 ? 1 : 0 })} anos`;
}

const Item = ({ nome, children, nota }: { nome: string; children: ReactNode; nota?: string }) =>
  <div><dt>{nome}</dt><dd>{children}{nota && <small>{nota}</small>}</dd></div>;

interface Props {
  foco: Foco;
  vista: Vista;
  escala: Escala;
  quando: number;
  /** Com o tempo correndo num período longo, o começo e o fim de cada retrógrado ficam para a pausa. */
  leve: boolean;
  hemisferioSul: boolean;
  retrogrado: (id: AstroId) => boolean;
  onEscolher: (id: AstroId) => void;
}

/** A informação do mapa em texto. */
export function OrbitasLeitura({ foco, vista, escala, quando, leve, hemisferioSul, retrogrado, onEscolher }: Props) {
  const titulo = useId();
  if (foco === 'geral') {
    const retrogrados = ASTROS.filter(a => retrogrado(a.id)).map(a => a.nome);
    return <section className="orb-leitura" aria-labelledby={titulo}>
      <h2 id={titulo}>O céu nesta data</h2>
      <p className={retrogrados.length ? 'orb-retro' : undefined}>{retrogrados.length ? `Em movimento retrógrado: ${retrogrados.join(', ')}.` : 'Nenhum planeta retrógrado.'}</p>
      <ul className="astro-lista">{ASTROS.map(({ id, nome }) => {
        const v = vistoDaTerra(id, quando);
        const longe = vista === 'terra' || id === 'sol' || id === 'lua' ? `a ${distancia(v.distancia)} da Terra` : `a ${distancia(emVoltaDoSol(id, quando).distancia)} do Sol`;
        return <li key={id}><button type="button" onClick={() => onEscolher(id)}>
          <GlifoAstro astro={id} />
          <span>{nome}{retrogrado(id) && <small className="orb-retro">retrógrado</small>}</span>
          <span className="astro-lista-valor"><span>{textoDaPosicao(v.longitude)}</span><small>{longe}</small></span>
        </button></li>;
      })}</ul>
      <p className="astro-nota">
        {vista === 'terra' ? 'A direção de cada astro, e portanto o signo, é exata; a distância até a Terra está comprimida. O risco colorido mostra os últimos quatro meses.'
          : escala === 'comprimida' ? 'As direções em volta do Sol são reais. As distâncias estão comprimidas, para caber de Mercúrio a Plutão.'
            : 'Distâncias reais: os quatro planetas de dentro quase somem perto do Sol.'} Toque num astro para ver só ele.
      </p>
    </section>;
  }

  const nome = nomeDoAstro(foco);
  const v = vistoDaTerra(foco, quando);
  const { nome: signo } = grauNoSigno(v.longitude);
  const atras = estaRetrogradoEm(foco, quando);
  const doSol = foco === 'sol' ? null : <Item nome="Distância do Sol">{distancia(emVoltaDoSol(foco, quando).distancia)}</Item>;
  const daTerra = <Item nome="Distância da Terra" nota={`A luz leva ${tempoDaLuz(v.distancia)}`}>{distancia(v.distancia)}</Item>;
  const volta = foco === 'sol' ? <Item nome="Volta completa" nota="É a Terra que gira em volta dele">365 dias</Item>
    : <Item nome={foco === 'lua' ? 'Volta na Terra' : 'Volta ao Sol'}>{umaVolta(VOLTA_EM_DIAS[foco])}</Item>;
  const fundo = <Item nome="Constelação ao fundo">{constelacaoDe(foco, quando)}</Item>;
  const estado = foco === 'sol' || foco === 'lua' ? null : atras ? <>, <span className="orb-retro">retrógrado</span></> : ', andando para a frente';

  if (leve) return <section className="orb-leitura" aria-labelledby={titulo}>
    <h2 id={titulo}>{nome} em {signo}</h2>
    <p>{textoDaPosicao(v.longitude)}{estado}</p>
    <dl>{daTerra}{doSol}{fundo}</dl>
    <p className="astro-nota">Pause para ver as datas do retrógrado e da próxima mudança de signo.</p>
  </section>;

  const mudanca = proximaMudancaDeSigno(foco, quando);
  const proximo = <Item nome="Próximo signo">{SIGNOS[mudanca.signo]}<small>{foco === 'lua' ? diaEHora(mudanca.quando) : diaLongo(mudanca.quando)}</small></Item>;

  if (foco === 'lua') {
    const lua = lunarSnapshot(new Date(quando));
    return <section className="orb-leitura" aria-labelledby={titulo}>
      <div className="astro-lua">
        <MoonDisc phaseAngle={lua.phaseAngle} waxing={lua.waxing} south={hemisferioSul} />
        <div><h2 id={titulo}>Lua em {signo}</h2><p>{textoDoGrau(v.longitude)}. {lua.name}, {Math.round(lua.illuminated * 100)}% iluminada</p></div>
      </div>
      <dl><Item nome="Onde ela está">{ondeALua(elongacaoDaLua(quando))}</Item>{daTerra}{doSol}{proximo}{volta}{fundo}</dl>
      <h3>O que vem depois</h3>
      <dl>
        {nextLunarQuarters(new Date(quando)).map(fase => <Item key={fase.at.getTime()} nome={fase.name}>{diaEHora(fase.at.getTime())}</Item>)}
        {apsidesDaLua(quando).map(a => <Item key={a.quando} nome={a.maisLonge ? 'Mais longe da Terra' : 'Mais perto da Terra'} nota={`${Math.round(a.km).toLocaleString('pt-BR')} km`}>{diaEHora(a.quando)}</Item>)}
      </dl>
      <p className="astro-nota">A Lua aparece, no mapa e aqui, como é vista da Terra, no hemisfério {hemisferioSul ? 'sul' : 'norte'}. A órbita está em escala; o tamanho da Terra e da Lua e a distância do Sol, não.</p>
    </section>;
  }

  if (foco === 'sol') return <section className="orb-leitura" aria-labelledby={titulo}>
    <h2 id={titulo}>Sol em {signo}</h2>
    <p>{textoDaPosicao(v.longitude)}</p>
    <dl>{proximo}{daTerra}{volta}{fundo}</dl>
    <p className="astro-nota">O signo do Sol é a direção em que o vemos da Terra. Como é a Terra que anda, e sempre no mesmo sentido, o Sol nunca fica retrógrado.</p>
  </section>;

  const r = retrogradoDaVez(foco, quando)!;
  const interno = foco === 'mercurio' || foco === 'venus';
  return <section className="orb-leitura" aria-labelledby={titulo}>
    <h2 id={titulo}>{nome} em {signo}</h2>
    <p>{textoDaPosicao(v.longitude)}{estado}</p>
    <dl>
      <Item nome={atras ? 'Retrógrado' : 'Próximo retrógrado'} nota={`Recua de ${posicaoEm(foco, r.de)} até ${posicaoEm(foco, r.ate)}`}>De {diaLongo(r.de)} a {diaLongo(r.ate)}</Item>
      {proximo}{daTerra}{doSol}{volta}{fundo}
    </dl>
    <p className="astro-nota">
      {vista === 'sol' ? `A linha sai da Terra, passa por ${nome} e aponta o signo. Avance o tempo: quando ela gira ao contrário, ${nome} está retrógrado.${foco === 'plutao' ? ' A órbita dele é tão alongada que um pedaço passa por dentro da de Netuno.' : ''}`
        : `Este é o caminho de ${nome} em volta de nós. Os trechos em laranja são os retrógrados.`}
      {' '}Nada anda para trás de verdade: {interno ? `é ${nome}, mais veloz, que nos ultrapassa por dentro, entre a Terra e o Sol.` : `é a Terra, mais veloz, que passa por ${nome}.`}
    </p>
  </section>;
}
