/** A geomancia (ADR-031, seção 43): uma bandeja de areia com as 16 figuras é o desenho e o índice. Depois vêm a leitura riscada na hora, como perguntar, duas figuras que geram uma terceira, os parentes pelo mundo e a história. Mora em `/altar?geomancia=…`, com o nome de uma figura, de um parente ou `ler`. Ler não dá pontos, e só fica guardado o que a pessoa leva ao Oráculo. */
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, ExternalLink, RotateCcw, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { COMO_PERGUNTAR_A_TERRA, LINHAS_DA_FIGURA, PARENTES_DA_GEOMANCIA, TEXTOS_DA_GEOMANCIA, desenhoDaFigura, desenhoDoParente, fichaDaFigura } from '@/lib/altar/guias/geomancia';
import type { CenaDeSala } from '@/lib/altar/guias/salas';
import { FIGURAS, figuraPorCodigo, figuraPorId, juntar, trocar, virar, type FiguraDaTerra, type QuantasFiguras } from '@/lib/oraculo/figuras-da-terra';
import { CenasDaSala } from './CenasDaSala';
import './iching.css';
import { Areia, FolhaDaFigura, LeituraDaTerra, Pontos, TextoDaFigura } from './Geomancia';
import { UsarNaVida } from './UsarNaVida';

const ORACULO = { rotulo: 'A geomancia no Oráculo', para: '/oraculo?arte=geomancia' }, MODELO = 'pergunta-a-terra';
const PARENTES = { ...PARENTES_DA_GEOMANCIA, curto: '', lugar: '', x: 0, y: 0, tema: '' };
type AoAbrir = (figura: FiguraDaTerra) => void;

export default function PaginaDaGeomancia({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<Pick<CenaDeSala, 'nome' | 'observe' | 'gestos' | 'atalho'> | null>(null), [parente, setParente] = useState(aberta), [, setParams] = useSearchParams(), { key, state } = useLocation();
  const lugar = useRef<HTMLElement>(null), leitura = useRef<HTMLElement>(null), mundo = useRef<HTMLDivElement>(null);
  const figura = figuraPorId(aberta) ?? FIGURAS[0], ficha = fichaDaFigura(figura), virada = figuraPorCodigo(virar(figura.codigo))!, trocada = figuraPorCodigo(trocar(figura.codigo))!;
  const mudarPara: AoAbrir = outra => setParams({ geomancia: outra.id }, { replace: true, state: MESMO_LUGAR });
  const abrir: AoAbrir = outra => { mudarPara(outra); lugar.current?.scrollIntoView({ block: 'start' }); };
  const trocarLinha = (i: number) => mudarPara(figuraPorCodigo([...figura.codigo].map((ponto, j) => j === i ? trocar(ponto) : ponto).join(''))!);
  // Quem chega com uma figura, um parente ou a leitura pedida cai nela; sem pedido, começa na bandeja.
  useEffect(() => {
    if (state?.mesmoLugar) return;
    const alvo = figuraPorId(aberta) ? lugar : aberta === 'ler' ? leitura : PARENTES.cenas.some(item => item.id === aberta) ? mundo : null;
    if (alvo) alvo.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da geomancia"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Geomancia</h1><p>{TEXTOS_DA_GEOMANCIA.abertura}</p></header>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => leitura.current?.scrollIntoView({ block: 'start' })}>Fazer uma leitura agora</button></div>

    <section aria-labelledby="geo-figuras">
      <h2 id="geo-figuras" className="ds-titulo-ornado">As 16 figuras</h2>
      <div className="geo-bandeja" role="group" aria-label="Escolher a figura">{FIGURAS.map(item => <button key={item.id} type="button" aria-current={item.id === figura.id || undefined} aria-label={`${item.nome}, ${item.latim}`} onClick={() => abrir(item)}><Pontos codigo={item.codigo} /><span aria-hidden="true">{item.nome}</span></button>)}</div>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_GEOMANCIA.bandeja}</p>
    </section>

    <section ref={lugar} className="cenas wicca-faces" aria-labelledby="geo-aberta">
      <article>
        <img key={figura.id} className="geo-cena" src={desenhoDaFigura(figura.id)} alt="" width={960} height={720} decoding="async" />
        <header><small lang="la">{figura.latim}</small><h3 id="geo-aberta">{figura.nome}</h3><p>{figura.sentido}</p></header>
        <div className="geo-montar" role="group" aria-label="As quatro linhas, de cima para baixo">{LINHAS_DA_FIGURA.map((linha, i) => { const aceso = figura.codigo[i] === '1'; return <button key={linha.elemento} type="button" aria-label={`${linha.elemento}, ${linha.oQue}: ${aceso ? 'um ponto' : 'dois pontos'}. Trocar.`} onClick={() => trocarLinha(i)}><i aria-hidden="true" data-dois={!aceso || undefined} /><span>{linha.elemento} {aceso ? 'aceso' : 'em repouso'}<small>{linha.oQue}</small></span></button>; })}</div>
        <p className="liceu-nota altar-quieto">{TEXTOS_DA_GEOMANCIA.linhas} Toque numa linha para trocar.</p>
        <TextoDaFigura figura={figura} />
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setUsar({ nome: figura.nome, observe: ficha.observe, gestos: ficha.gestos, atalho: ORACULO })}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        <p className="liceu-nota altar-quieto">{TEXTOS_DA_GEOMANCIA.parentes}</p>
        <div className="geo-outras">{([['De ponta-cabeça', virada], ['Um por dois', trocada]] as const).map(([rotulo, outra]) => <button key={rotulo} type="button" onClick={() => abrir(outra)}><Pontos codigo={outra.codigo} /><span><small>{rotulo}</small><strong>{outra.id === figura.id ? 'Continua igual' : outra.nome}</strong></span></button>)}</div>
      </article>
    </section>

    <section ref={leitura} className="ds-moldura geo-ler" aria-labelledby="geo-ler">
      <h2 id="geo-ler" className="ds-titulo-ornado">Fazer uma leitura</h2>
      <Leitura />
    </section>

    <section className="ds-moldura" aria-labelledby="geo-perguntar">
      <h2 id="geo-perguntar" className="ds-titulo-ornado">Como perguntar</h2>
      <p>{COMO_PERGUNTAR_A_TERRA.abertura}</p>
      <ul className="iching-trocas">{COMO_PERGUNTAR_A_TERRA.trocas.map(troca => <li key={troca.fechada}><s>{troca.fechada}</s><strong>{troca.aberta}</strong><small>{troca.porque}</small></li>)}</ul>
      <dl>{COMO_PERGUNTAR_A_TERRA.regras.map(regra => <div key={regra.nome}><dt>{regra.nome}</dt><dd>{regra.texto}</dd></div>)}</dl>
      <p className="altar-frase">{COMO_PERGUNTAR_A_TERRA.cuidado}</p>
    </section>

    <Juntar aoAbrir={abrir} />

    <div ref={mundo} className="alquimia-sala"><CenasDaSala sala={PARENTES} aberta={parente} desenho={desenhoDoParente} rotulo="geo-parentes" aoAbrir={setParente} aoUsar={setUsar} /></div>

    <section className="ds-moldura" aria-labelledby="geo-historia">
      <h2 id="geo-historia" className="ds-titulo-ornado">A história, sem mito</h2>
      <dl>{TEXTOS_DA_GEOMANCIA.historia.map(parte => <div key={parte.nome}><dt>{parte.nome}</dt><dd>{parte.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_GEOMANCIA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_GEOMANCIA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DA_GEOMANCIA.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?elemental=mundo">Os quatro elementos pelo mundo</Link></nav>
    </section>
    {usar && <UsarNaVida cena={{ ...usar, modelo: MODELO }} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** Uma figura ou o escudo inteiro. A ficha abre numa folha, e a leitura continua embaixo. Nada fica guardado aqui: quem quiser leva o que saiu para o Oráculo. */
function Leitura() {
  const [quantas, setQuantas] = useState<QuantasFiguras>(1), [codigos, setCodigos] = useState<string[]>([]), [vez, setVez] = useState(0), [lendo, setLendo] = useState<FiguraDaTerra>();
  const recomecar = (outras = quantas) => { setQuantas(outras); setCodigos([]); setVez(vez + 1); };
  return <>
    <p>{TEXTOS_DA_GEOMANCIA.tirar}</p>
    <div className="taoismo-ordens" role="group" aria-label="Tamanho da leitura">{([[1, 'Uma figura'], [4, 'O escudo']] as const).map(([n, nome]) => <button key={n} type="button" aria-pressed={quantas === n} onClick={() => recomecar(n)}>{nome}</button>)}</div>
    <p className="liceu-nota altar-quieto">{quantas === 1 ? 'Rápida: quatro faixas e uma resposta.' : 'Completa: você risca quatro figuras, e delas nascem as outras doze.'}</p>
    {(quantas === 1 || !codigos.length) && <Areia key={vez} quantas={quantas} aoTerminar={setCodigos} />}
    {codigos.length > 0 && <>
      <LeituraDaTerra codigos={codigos} aoAbrir={setLendo} />
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to={ORACULO.para} state={{ figuras: codigos }}><BookOpen size={16} aria-hidden="true" />Guardar no Oráculo</Link><button type="button" className="ds-elo" onClick={() => recomecar()}><RotateCcw size={16} aria-hidden="true" />Alisar a areia</button></div>
    </>}
    {lendo && <FolhaDaFigura figura={lendo} aoFechar={() => setLendo(undefined)} />}
  </>;
}

/** A conta do escudo, em ponto pequeno. */
function Juntar({ aoAbrir }: { aoAbrir: AoAbrir }) {
  const [duas, setDuas] = useState<readonly [string, string]>(['menino', 'menina']), [a, b] = duas.map(id => figuraPorId(id)!), filha = figuraPorCodigo(juntar(a.codigo, b.codigo))!;
  const lado = (i: 0 | 1, figura: FiguraDaTerra) => <label className="ds-campo"><Pontos codigo={figura.codigo} /><select aria-label={i ? 'Segunda figura' : 'Primeira figura'} value={figura.id} onChange={evento => setDuas(i ? [duas[0], evento.target.value] : [evento.target.value, duas[1]])}>{FIGURAS.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>;
  return <section className="ds-moldura" aria-labelledby="geo-juntar">
    <h2 id="geo-juntar" className="ds-titulo-ornado">Duas geram uma</h2>
    <p>{TEXTOS_DA_GEOMANCIA.juntar}</p>
    <p className="liceu-nota altar-quieto">{TEXTOS_DA_GEOMANCIA.juntarUso}</p>
    <div className="geo-soma">{lado(0, a)}<b aria-hidden="true">+</b>{lado(1, b)}</div>
    <div className="geo-leitura" role="status"><div className="geo-saiu"><Pontos codigo={filha.codigo} /><p><small>Nasce</small><strong>{filha.nome}</strong><span>{fichaDaFigura(filha).diz}</span></p></div><button type="button" className="ds-elo" onClick={() => aoAbrir(filha)}>Ler a figura inteira</button></div>
    <p className="liceu-nota">{TEXTOS_DA_GEOMANCIA.curioso}</p>
  </section>;
}
