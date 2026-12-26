import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Pause, Play } from 'lucide-react';
import { GlifoAstro } from '@/components/astrologia/Glifos';
import { OrbitasLeitura } from '@/components/astrologia/OrbitasLeitura';
import { OrbitasMapa, type Escala, type Foco, type Vista } from '@/components/astrologia/OrbitasMapa';
import { AppLayout } from '@/components/layout';
import { useHemisphereView } from '@/components/temporal/celestial/useHemisphereView';
import { ASTROS, nomeDoAstro, type AstroId } from '@/lib/astrologia/astros';
import { instanteDoCeu } from '@/lib/astrologia/ceu';
import {
  ANO_MS, DATA_MAXIMA, DATA_MINIMA, dentroDoIntervalo, estaRetrogradoEm, retrogradosEntre, temRetrogrado, trechoDe,
} from '@/lib/astrologia/orbitas';
import '@/styles/elemental-design-system.css';
import '@/components/astrologia/astrologia.css';
import '@/components/astrologia/orbitas.css';
import { CampoDeData } from '@/components/ui/CampoDeData';

const DIA_MS = 86_400_000;
/** A barra cobre um período curto e, para quem tem volta longa, um período inteiro. Em anos. */
const PERIODOS: Record<Foco, number[]> = {
  geral: [2, 30], sol: [1], lua: [1 / 6], mercurio: [1], venus: [2, 8], marte: [2, 15], jupiter: [2, 12],
  saturno: [2, 30], urano: [2, 84], netuno: [2, 165], plutao: [2, 248],
};
/** Segundos para o tempo atravessar a barra. */
const SEGUNDOS = 26;

const diaLongo = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const paraCampo = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function Orbitas() {
  return <AppLayout><Palco /></AppLayout>;
}

/** As órbitas (ADR-013): o mapa dos astros numa data, aberto pelo Céu de hoje. Não dá pontos. */
function Palco() {
  const [params, setParams] = useSearchParams();
  const local = useLocation();
  const navigate = useNavigate();
  const [hemisferio] = useHemisphereView();
  const pedido = params.get('astro');
  const foco: Foco = ASTROS.some(a => a.id === pedido) ? pedido as AstroId : 'geral';

  const [vista, setVista] = useState<Vista>('sol');
  const [escala, setEscala] = useState<Escala>('comprimida');
  const [quando, setQuando] = useState(() => instanteDoCeu(new Date()).getTime());
  const [ancora, setAncora] = useState(quando);
  const [inteiro, setInteiro] = useState(false);
  const [tocando, setTocando] = useState(false);
  /* A leitura acompanha o tempo correndo poucas vezes por segundo; o mapa, a cada quadro. */
  const [lido, setLido] = useState(quando);

  const periodos = PERIODOS[foco];
  const vao = periodos[inteiro ? periodos.length - 1 : 0] * ANO_MS;
  const leve = tocando && vao > 5 * ANO_MS;

  const vai = useCallback((ms: number) => {
    const novo = dentroDoIntervalo(ms);
    setTocando(false);
    setQuando(novo);
    setLido(novo);
    setAncora(antes => Math.abs(novo - antes) > vao / 2 ? novo : antes);
  }, [vao]);

  /* Trocar de astro não empilha histórico: um só "voltar" leva ao Céu de hoje. */
  const escolher = useCallback((novo: Foco) => {
    setTocando(false);
    setInteiro(false);
    setLido(quando);
    const [curto] = PERIODOS[novo];
    setAncora(antes => Math.abs(quando - antes) > curto * ANO_MS / 2 ? quando : antes);
    setParams(novo === 'geral' ? {} : { astro: novo }, { replace: true, state: local.state });
  }, [quando, setParams, local.state]);

  /* O tempo só anda a pedido. */
  const atual = useRef(quando);
  atual.current = quando;
  useEffect(() => {
    if (!tocando) return;
    const fim = Math.min(ancora + vao / 2, DATA_MAXIMA);
    let t = atual.current >= fim - DIA_MS / 4 ? dentroDoIntervalo(ancora - vao / 2) : atual.current;
    let antes = performance.now();
    let lidoEm = 0;
    let quadro = requestAnimationFrame(function passo(agora) {
      t += Math.min(80, Math.max(0, agora - antes)) / (SEGUNDOS * 1000) * vao;
      antes = agora;
      const acabou = t >= fim;
      if (acabou) t = fim;
      setQuando(t);
      if (acabou || agora - lidoEm > 220) { lidoEm = agora; setLido(t); }
      if (acabou) setTocando(false); else quadro = requestAnimationFrame(passo);
    });
    return () => cancelAnimationFrame(quadro);
  }, [tocando, ancora, vao]);
  const pausar = () => { setTocando(false); setLido(quando); };

  const retrogradoEm = useCallback((ms: number) => (id: AstroId) =>
    temRetrogrado(id) && (leve ? estaRetrogradoEm(id, ms) : trechoDe(id, ms).retrogrado), [leve]);

  /* A faixa laranja sob a barra, para quem cabe: até 15 anos, um astro só. */
  const de = ancora - vao / 2;
  const temFaixa = foco !== 'geral' && temRetrogrado(foco) && vao <= 15.1 * ANO_MS;
  const faixa = useMemo(() => temFaixa ? retrogradosEntre(foco as AstroId, de, de + vao) : [], [temFaixa, foco, de, vao]);
  const ponta = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', vao > 20 * ANO_MS ? { year: 'numeric' } : vao < ANO_MS / 2 ? { day: 'numeric', month: 'short' } : { month: 'short', year: 'numeric' });

  /* O mapa é um quadrado da largura da coluna. */
  const palco = useRef<HTMLDivElement>(null);
  const [lado, setLado] = useState(0);
  useEffect(() => {
    const el = palco.current;
    if (!el) return;
    const olho = new ResizeObserver(() => { if (el.clientWidth) setLado(Math.round(el.clientWidth)); });
    olho.observe(el);
    return () => olho.disconnect();
  }, []);

  const botoes = useRef<HTMLElement>(null);
  useEffect(() => {
    const barra = botoes.current;
    const ligado = barra?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (barra && ligado) barra.scrollLeft = ligado.offsetLeft - barra.clientWidth / 2 + ligado.clientWidth / 2;
  }, [foco]);

  const voltar = () => {
    if ((local.state as { doCeu?: boolean } | null)?.doCeu) navigate(-1);
    else navigate('/astrolabio?aba=ceu', { replace: true });
  };

  return <div className="elemental-system astro orb">
    <header className="orb-topo">
      <button type="button" className="orb-voltar" onClick={voltar}><ArrowLeft size={18} aria-hidden="true" />Céu de hoje</button>
      <h1>Órbitas</h1>
      <p className="orb-quando">{diaLongo(quando)}</p>
    </header>

    <nav className="orb-astros" ref={botoes} aria-label="Escolher o astro">
      <button type="button" aria-pressed={foco === 'geral'} onClick={() => escolher('geral')}>Todos</button>
      {ASTROS.map(({ id, nome }) => <button type="button" key={id} aria-pressed={foco === id} onClick={() => escolher(id)}><GlifoAstro astro={id} />{nome}</button>)}
    </nav>

    <section className="orb-mapa" aria-label="Mapa">
      <div className="orb-palco" ref={palco}>
        {lado > 0 && <OrbitasMapa foco={foco} vista={vista} escala={escala} quando={quando} ancora={ancora} largura={lado} altura={lado}
          retrogrado={retrogradoEm(quando)} hemisferioSul={hemisferio === 'south'} onEscolher={escolher}
          descricao={foco === 'geral' ? 'Mapa com todos os astros. As posições estão na lista.' : `Mapa de ${nomeDoAstro(foco)}. Os dados estão no texto.`} />}
      </div>

      <div className="orb-opcoes">
        {foco !== 'lua' && <div className="orb-seg" role="group" aria-label="De onde olhar">
          <button type="button" aria-pressed={vista === 'sol'} onClick={() => setVista('sol')}>Visto do Sol</button>
          <button type="button" aria-pressed={vista === 'terra'} onClick={() => setVista('terra')}>Visto da Terra</button>
        </div>}
        {foco === 'geral' && vista === 'sol' && <div className="orb-seg" role="group" aria-label="Distâncias">
          <button type="button" aria-pressed={escala === 'comprimida'} onClick={() => setEscala('comprimida')}>Distância ajustada</button>
          <button type="button" aria-pressed={escala === 'real'} onClick={() => setEscala('real')}>Distância real</button>
        </div>}
      </div>

      <div className="orb-tempo">
        <input type="range" min={0} max={10000} step={1} aria-label="Data no período" aria-valuetext={diaLongo(quando)}
          value={Math.round(Math.min(1, Math.max(0, (quando - de) / vao)) * 10000)}
          onChange={e => { const novo = dentroDoIntervalo(de + Number(e.target.value) / 10000 * vao); setTocando(false); setQuando(novo); setLido(novo); }} />
        {temFaixa && <div className="orb-faixa" aria-hidden="true">{faixa.map(t => {
          const a = Math.max(t.de, de), b = Math.min(t.ate, de + vao);
          return <i key={t.de} style={{ left: `${(a - de) / vao * 100}%`, width: `${(b - a) / vao * 100}%` }} />;
        })}</div>}
        {temFaixa && <p className="sr-only">Períodos retrógrados na barra: {faixa.length ? faixa.map(t => `de ${diaLongo(t.de)} a ${diaLongo(t.ate)}`).join('; ') : 'nenhum'}.</p>}
        <div className="orb-pontas"><span>{ponta(de)}</span>{temFaixa && <span className="orb-retro">laranja: retrógrado</span>}<span>{ponta(de + vao)}</span></div>
        <div className="orb-linha orb-passo" data-curto="">
          <button type="button" className="ds-botao" data-tipo="secundario" aria-label="Voltar um dia" disabled={quando <= DATA_MINIMA} onClick={() => vai(quando - DIA_MS)}>− 1 dia</button>
          <button type="button" className="ds-botao" data-tipo="primario" onClick={() => tocando ? pausar() : setTocando(true)}>
            {tocando ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}{tocando ? 'Pausar' : 'Mover o tempo'}
          </button>
          <button type="button" className="ds-botao" data-tipo="secundario" aria-label="Avançar um dia" disabled={quando >= DATA_MAXIMA} onClick={() => vai(quando + DIA_MS)}>+ 1 dia</button>
        </div>
        <div className="orb-linha orb-data">
          <CampoDeData rotulo="Ir para a data" required min="1800-01-02" max="2200-12-30" value={paraCampo(quando)}
            onChange={valor => {
              const [a, m, d] = valor.split('-').map(Number);
              // Enquanto a pessoa digita o ano, o campo passa por datas como o ano 2: só vale o intervalo.
              if (!(a >= 1800 && a <= 2200)) return;
              const antes = new Date(quando);
              vai(new Date(a, m - 1, d, antes.getHours(), antes.getMinutes()).getTime());
            }} />
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { const agora = instanteDoCeu(new Date()).getTime(); setAncora(agora); vai(agora); }}>Agora</button>
        </div>
        <div className="orb-linha">
          {periodos.length > 1 && <div className="orb-seg" role="group" aria-label="Período da barra">
            {periodos.map((anos, i) => <button type="button" key={anos} aria-pressed={inteiro === (i === 1)}
              onClick={() => { setTocando(false); setLido(quando); setInteiro(i === 1); setAncora(a => Math.abs(quando - a) > anos * ANO_MS / 2 ? quando : a); }}>{anos} anos</button>)}
          </div>}
        </div>
      </div>
    </section>

    <div className="orb-lado">
      <OrbitasLeitura foco={foco} vista={vista} escala={escala} quando={tocando ? lido : quando} leve={leve} hemisferioSul={hemisferio === 'south'}
        retrogrado={retrogradoEm(tocando ? lido : quando)} onEscolher={escolher} />
    </div>

    <p className="astro-nota orb-rodape">
      O tamanho dos astros está ampliado: no tamanho real, seriam invisíveis. Signo e constelação não são a mesma coisa: o signo é uma fatia de 30° contada a
      partir do equinócio, e a constelação é o desenho de estrelas que fica atrás do astro. Calculado neste aparelho, no zodíaco tropical, como no Céu de hoje.
      As órbitas não dão pontos.
    </p>
  </div>;
}
