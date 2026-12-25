/** O I Ching (ADR-031, seção 28): o quadro dos 64 é o desenho e o índice, e a ficha aberta comanda o resto: montar, as linhas que mudam e os parentes. Depois vêm como perguntar, moedas ou varetas e a história. Mora em `/altar?iching=<número>`. Ler não dá pontos e nada do que se toca aqui é guardado. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Dices, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import {
  COMO_PERGUNTAR, JEITOS_DE_TIRAR, ORDENS_DOS_HEXAGRAMAS, TEXTOS_DO_ICHING, TIPOS_DE_LINHA, fichaDe, hexagramaPorNumero, linhasDe, mudar, parentesDe, quadroDe, trigramasDe, type JeitoDeTirar, type OrdemDosHexagramas,
} from '@/lib/altar/guias/iching';
import { TRIGRAMAS } from '@/lib/altar/guias/taoismo';
import { Paisagem, SeisLinhas, TextoDoHexagrama } from './Hexagrama';
import { UsarNaVida } from './UsarNaVida';

const ORACULO = { rotulo: 'Jogar as moedas no Oráculo', para: '/oraculo?arte=iching' };
const nomeDe = (numero: number) => hexagramaPorNumero(numero)!.nome;
/** Qual linha é, em voz alta, contando de baixo. */
const LUGAR = ['Primeira linha, a de baixo', 'Segunda linha', 'Terceira linha', 'Quarta linha', 'Quinta linha', 'Sexta linha, a de cima'];
type AoAbrir = (numero: number) => void;

export default function PaginaDoIChing({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState(false), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLElement>(null);
  const pedido = hexagramaPorNumero(aberta), item = pedido ?? hexagramaPorNumero(1)!, { numero } = item, { cima, baixo } = trigramasDe(numero), linhas = linhasDe(numero);
  const trocar = (outro: number) => setParams({ iching: String(outro) }, { replace: true, state: MESMO_LUGAR });
  const abrir: AoAbrir = outro => { trocar(outro); lugar.current?.scrollIntoView({ block: 'start' }); };
  // Quem chega de fora com um número pedido cai na ficha; sem número, começa no quadro.
  useEffect(() => { if (state?.mesmoLugar) return; if (hexagramaPorNumero(aberta)) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação do I Ching"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>I Ching</h1><p>{TEXTOS_DO_ICHING.abertura}</p></header>

    <Quadro numero={numero} aoAbrir={abrir} />

    <section ref={lugar} className="cenas wicca-faces" aria-labelledby="iching-aberto">
      <article>
        <Paisagem numero={numero} />
        <header><small>Hexagrama {numero}</small><h3 id="iching-aberto">{item.nome}</h3><p><span lang="zh-Hant">{item.chines}</span> <span lang="zh-Latn">{item.pinyin}</span></p></header>
        <div className="iching-montar">
          <div role="group" aria-label="As seis linhas, de cima para baixo">{[5, 4, 3, 2, 1, 0].map(i => <button key={i} type="button" aria-pressed={linhas[i]} aria-label={`${LUGAR[i]}: ${linhas[i] ? 'inteira' : 'partida'}`} data-inteira={linhas[i] || undefined} onClick={() => trocar(mudar(numero, [i]))}><i aria-hidden="true" /></button>)}</div>
          {[cima, baixo].map((trigrama, i) => <p key={i}><small>{i ? 'Embaixo' : 'Em cima'}</small><strong>{trigrama.nome}</strong><span>{trigrama.qualidade}</span></p>)}
        </div>
        <p className="liceu-nota altar-quieto">{TEXTOS_DO_ICHING.montar}</p>
        <TextoDoHexagrama numero={numero} />
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setUsar(true)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        <nav className="iching-vizinhos" aria-label="Passar de hexagrama">
          {numero > 1 && <button type="button" className="ds-elo" onClick={() => abrir(numero - 1)}><ChevronLeft size={16} aria-hidden="true" />{numero - 1}. {nomeDe(numero - 1)}</button>}
          {numero < 64 && <button type="button" className="ds-elo" onClick={() => abrir(numero + 1)}>{numero + 1}. {nomeDe(numero + 1)}<ChevronRight size={16} aria-hidden="true" /></button>}
        </nav>
      </article>
    </section>

    <Mudancas key={numero} numero={numero} aoAbrir={abrir} />

    <section className="ds-moldura" aria-labelledby="iching-parentes">
      <h2 id="iching-parentes" className="ds-titulo-ornado">Os parentes</h2>
      <p>{TEXTOS_DO_ICHING.parentes}</p>
      <ul className="iching-parentes">{parentesDe(numero).map(parente => <li key={parente.id}><button type="button" disabled={parente.numero === numero} onClick={() => abrir(parente.numero)}><SeisLinhas numero={parente.numero} /><span><small>{parente.nome}</small><strong>{parente.numero}. {nomeDe(parente.numero)}</strong><span>{parente.texto}</span><em>{parente.pergunta}</em></span></button></li>)}</ul>
    </section>

    <section className="ds-moldura" aria-labelledby="iching-perguntar">
      <h2 id="iching-perguntar" className="ds-titulo-ornado">Como perguntar</h2>
      <p>{COMO_PERGUNTAR.abertura}</p>
      <ul className="iching-trocas">{COMO_PERGUNTAR.trocas.map(troca => <li key={troca.fechada}><s>{troca.fechada}</s><strong>{troca.aberta}</strong><small>{troca.porque}</small></li>)}</ul>
      <dl>{COMO_PERGUNTAR.regras.map(regra => <div key={regra.nome}><dt>{regra.nome}</dt><dd>{regra.texto}</dd></div>)}</dl>
      <p className="altar-frase">{COMO_PERGUNTAR.cuidado}</p>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to={ORACULO.para}><Dices size={16} aria-hidden="true" />Jogar no Oráculo</Link></div>
    </section>

    <Tirar />

    <section className="ds-moldura" aria-labelledby="iching-historia">
      <h2 id="iching-historia" className="ds-titulo-ornado">A história, sem mito</h2>
      <dl>{TEXTOS_DO_ICHING.historia.map(parte => <div key={parte.nome}><dt>{parte.nome}</dt><dd>{parte.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DO_ICHING.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DO_ICHING.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DO_ICHING.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?taoismo=">Os oito trigramas, no Taoismo</Link></nav>
    </section>
    {usar && <UsarNaVida cena={{ nome: item.nome, observe: fichaDe(numero).observe, gestos: fichaDe(numero).gestos, atalho: ORACULO }} aoFechar={() => setUsar(false)} />}
  </div>;
}

/** Os 64 num quadrado de oito por oito. Cada casa junta a miniatura do trigrama de cima e a do de baixo. */
function Quadro({ numero, aoAbrir }: { numero: number; aoAbrir: AoAbrir }) {
  const [ordem, setOrdem] = useState<OrdemDosHexagramas>('trigramas');
  return <section aria-labelledby="iching-quadro">
    <h2 id="iching-quadro" className="ds-titulo-ornado">Os 64 hexagramas</h2>
    <p className="liceu-nota altar-quieto">{TEXTOS_DO_ICHING.quadro}</p>
    <div className="iching-quadro" role="group" aria-label="Escolher o hexagrama">{quadroDe(ordem).map(outro => { const { cima, baixo } = trigramasDe(outro); return <button key={outro} type="button" aria-current={outro === numero || undefined} aria-label={`${outro}. ${nomeDe(outro)}`} style={{ '--cima': TRIGRAMAS.indexOf(cima), '--baixo': TRIGRAMAS.indexOf(baixo) } as CSSProperties} onClick={() => aoAbrir(outro)}><SeisLinhas numero={outro} /></button>; })}</div>
    <div className="taoismo-ordens" role="group" aria-label="Ordem do quadro">{ORDENS_DOS_HEXAGRAMAS.map(outra => <button key={outra.id} type="button" aria-pressed={outra.id === ordem} onClick={() => setOrdem(outra.id)}>{outra.nome}</button>)}</div>
    <p className="liceu-nota altar-quieto">{ORDENS_DOS_HEXAGRAMAS.find(outra => outra.id === ordem)!.texto}</p>
  </section>;
}

/** As linhas velhas viram o contrário, e um hexagrama caminha para outro. */
function Mudancas({ numero, aoAbrir }: { numero: number; aoAbrir: AoAbrir }) {
  const [velhas, setVelhas] = useState<readonly number[]>([0]), linhas = linhasDe(numero), destino = mudar(numero, velhas);
  return <section className="ds-moldura" aria-labelledby="iching-mudam">
    <h2 id="iching-mudam" className="ds-titulo-ornado">Linhas que mudam</h2>
    <p>{TEXTOS_DO_ICHING.mudam}</p>
    <p className="liceu-nota altar-quieto">{TEXTOS_DO_ICHING.marcar}</p>
    <div className="iching-mudar">
      <div role="group" aria-label={`Linhas do ${numero}, de cima para baixo`}>{[5, 4, 3, 2, 1, 0].map(i => <button key={i} type="button" aria-pressed={velhas.includes(i)} aria-label={`${LUGAR[i]}, ${linhas[i] ? 'inteira' : 'partida'}: marcar como velha`} data-inteira={linhas[i] || undefined} onClick={() => setVelhas(velhas.includes(i) ? velhas.filter(outra => outra !== i) : [...velhas, i])}><i aria-hidden="true" /><b aria-hidden="true">{velhas.includes(i) ? linhas[i] ? '○' : '×' : ''}</b></button>)}</div>
      <ArrowRight size={20} aria-hidden="true" />
      <div className="iching-destino" aria-hidden="true">{[5, 4, 3, 2, 1, 0].map(i => <span key={i} data-inteira={linhasDe(destino)[i] || undefined} data-mudou={velhas.includes(i) || undefined}><i /></span>)}</div>
    </div>
    <div className="wicca-lado" role="status"><strong>{velhas.length ? `Do ${numero}, ${nomeDe(numero)}, para o ${destino}, ${nomeDe(destino)}` : 'Nenhuma linha velha'}</strong><p>{velhas.length ? fichaDe(destino).ideia : 'A situação fica como está, e basta ler o hexagrama que saiu.'}</p></div>
    {velhas.length > 0 && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoAbrir(destino)}>Abrir o {destino}</button></div>}
  </section>;
}

/** Moedas ou varetas: os passos e, de cada 16 linhas, quantas saem de cada tipo. */
function Tirar() {
  const [id, setId] = useState<JeitoDeTirar>('moedas'), jeito = JEITOS_DE_TIRAR.find(outro => outro.id === id)!;
  return <section className="ds-moldura" aria-labelledby="iching-tirar">
    <h2 id="iching-tirar" className="ds-titulo-ornado">Moedas ou varetas</h2>
    <div className="taoismo-ordens" role="group" aria-label="Escolher o jeito">{JEITOS_DE_TIRAR.map(outro => <button key={outro.id} type="button" aria-pressed={outro.id === id} onClick={() => setId(outro.id)}>{outro.nome}</button>)}</div>
    <p>{jeito.texto}</p>
    <ol className="wicca-passos">{jeito.passos.map(passo => <li key={passo}>{passo}</li>)}</ol>
    <h3 className="wicca-sub">De cada 16 linhas</h3>
    <ul className="iching-chances">{TIPOS_DE_LINHA.map(tipo => <li key={tipo.id}><b>{tipo[id]}</b><div><strong>Valor {tipo.valor}: {tipo.nome[0].toLowerCase() + tipo.nome.slice(1)}</strong><span aria-hidden="true" data-muda={tipo.valor === 6 || tipo.valor === 9 || undefined}>{Array.from({ length: tipo[id] }, (_, i) => <i key={i} />)}</span><small>{tipo.texto}</small></div></li>)}</ul>
    <p className="liceu-nota">{jeito.conta}</p>
  </section>;
}
