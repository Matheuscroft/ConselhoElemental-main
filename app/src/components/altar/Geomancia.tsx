/** As peças da geomancia (ADR-031, seção 43): os pontos, a areia que se risca, a leitura de uma figura ou do escudo e a ficha numa folha. Servem à página do Altar e ao Oráculo. */
import { useRef, useState, type PointerEvent } from 'react';
import { Dices, Undo2 } from 'lucide-react';
import { Folha } from '@/components/ui/Folha';
import { FICA_OU_PASSA, LINHAS_DA_FIGURA, LUGARES_DO_ESCUDO, TEXTOS_DA_GEOMANCIA, desenhoDaFigura, fichaDaFigura, ritmoDoEscudo } from '@/lib/altar/guias/geomancia';
import { escudoDe, figuraPorCodigo, riscarPontos, sobra, type FiguraDaTerra, type QuantasFiguras } from '@/lib/oraculo/figuras-da-terra';
import './geomancia.css';

/** As quatro linhas de uma figura: um ponto no meio, ou dois lado a lado. */
export function Pontos({ codigo }: { codigo: string }) {
  return <svg className="geo-pontos" viewBox="0 0 40 64" aria-hidden="true">{[...codigo].map((ponto, i) => (ponto === '1' ? [20] : [10, 30]).map(x => <circle key={`${i}-${x}`} cx={x} cy={8 + i * 16} r="5" />))}</svg>;
}

export function TextoDaFigura({ figura }: { figura: FiguraDaTerra }) {
  const ficha = fichaDaFigura(figura);
  return <dl className="geo-texto">
    <div><dt>O que os pontos parecem</dt><dd>{ficha.imagem}</dd></div>
    <div><dt>O que ela diz</dt><dd>{ficha.diz}</dd></div>
    <div><dt>Boa para quê</dt><dd>{ficha.boaPara}</dd></div>
    <div><dt>Na vida real</dt><dd>{ficha.naVida}</dd></div>
    <div><dt>Observe em você</dt><dd>{ficha.observe}</dd></div>
    <div><dt>Fica ou passa?</dt><dd>{ficha.fica ? FICA_OU_PASSA.fica : FICA_OU_PASSA.passa}</dd></div>
    <div><dt>No céu</dt><dd>{ficha.planeta}</dd></div>
    {ficha.cuidado && <div><dt>Cuidado</dt><dd>{ficha.cuidado}</dd></div>}
  </dl>;
}

/** A ficha por cima da tela em que se está: no Oráculo, a consulta ainda não guardada continua lá embaixo. */
export function FolhaDaFigura({ figura, aoFechar }: { figura: FiguraDaTerra; aoFechar: () => void }) {
  return <Folha titulo={figura.nome} descricao={`${figura.latim}: ${figura.sentido}`} aoFechar={aoFechar}>
    <div className="geo-folha"><img className="geo-cena" src={desenhoDaFigura(figura.id)} alt="" width={960} height={720} decoding="async" /><TextoDaFigura figura={figura} /></div>
  </Folha>;
}

interface Marca { x: number; y: number }
const VAZIA: readonly (readonly Marca[])[] = [[], [], [], []], MINIMO = 4, MAXIMO = 40, ORDINAL = ['primeira', 'segunda', 'terceira', 'quarta'];
/** Uma marca que não veio do dedo cai espalhada, sem ordem à vista. */
const espalhar = (n: number): Marca => ({ x: 5 + n * 37 % 90, y: 28 + n * 53 % 44 });

/** Quatro faixas de areia por figura. Risca-se tocando ou arrastando; no teclado, cada Enter é um ponto. */
export function Areia({ quantas, aoTerminar }: { quantas: QuantasFiguras; aoTerminar: (codigos: string[]) => void }) {
  const [faixas, setFaixas] = useState(VAZIA), [prontas, setProntas] = useState<readonly string[]>([]), [junta, setJunta] = useState(false), ultima = useRef<{ faixa: number; x: number } | null>(null);
  const riscar = (faixa: number, marca?: Marca) => { if (!junta) setFaixas(antes => antes.map((pontos, i) => i === faixa && pontos.length < MAXIMO ? [...pontos, marca ?? espalhar(pontos.length)] : pontos)); };
  const doDedo = (faixa: number, evento: PointerEvent<HTMLButtonElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect(), x = evento.clientX - caixa.left;
    if (x < 4 || x > caixa.width - 4) return;
    ultima.current = { faixa, x };
    riscar(faixa, { x: x / caixa.width * 100, y: Math.min(80, Math.max(20, (evento.clientY - caixa.top) / caixa.height * 100)) });
  };
  const codigoDe = (pontos: readonly number[]) => pontos.map(sobra).join('');
  const juntarPontos = () => { const codigos = [...prontas, codigoDe(faixas.map(pontos => pontos.length))]; setJunta(true); setProntas(codigos); if (codigos.length === quantas) aoTerminar(codigos); };
  const porMim = () => {
    const sorteadas = Array.from({ length: quantas - prontas.length }, () => riscarPontos()), codigos = [...prontas, ...sorteadas.map(codigoDe)];
    setFaixas(sorteadas.at(-1)!.map(n => Array.from({ length: n }, (_, i) => espalhar(i)))); setJunta(true); setProntas(codigos); aoTerminar(codigos);
  };
  const proxima = () => { setFaixas(VAZIA); setJunta(false); }, vez = junta ? prontas.length : prontas.length + 1, cheias = faixas.every(pontos => pontos.length >= MINIMO), acabou = prontas.length === quantas, saiu = junta ? figuraPorCodigo(prontas.at(-1)) : undefined;

  return <div className="geo-riscar">
    {quantas > 1 && <p className="geo-vez" role="status">Figura {vez} de {quantas}{saiu && `: ${saiu.nome}`}</p>}
    <div className="geo-areia" data-junta={junta || undefined}>{faixas.map((pontos, faixa) => { const { elemento } = LINHAS_DA_FIGURA[faixa]; return <div key={elemento}>
      <button type="button" disabled={junta} aria-label={`Riscar a ${ORDINAL[faixa]} faixa, ${elemento}${pontos.length >= MINIMO ? ', já tem pontos' : ''}`}
        onPointerDown={evento => { evento.currentTarget.setPointerCapture(evento.pointerId); doDedo(faixa, evento); }}
        onPointerMove={evento => { if (ultima.current?.faixa === faixa && Math.abs(evento.clientX - evento.currentTarget.getBoundingClientRect().left - ultima.current.x) > 16) doDedo(faixa, evento); }}
        onPointerUp={() => { ultima.current = null; }} onPointerCancel={() => { ultima.current = null; }} onClick={evento => { if (evento.detail === 0) riscar(faixa); }}>
        {pontos.map((marca, i) => <i key={i} aria-hidden="true" style={{ insetInlineStart: `${marca.x}%`, insetBlockStart: `${marca.y}%` }} />)}
        {!pontos.length && <span aria-hidden="true">{elemento}</span>}
      </button>
      {junta && <small>{pontos.length} pontos: {sobra(pontos.length) === '1' ? 'sobra um' : 'sobram dois'}</small>}
    </div>; })}</div>
    {!junta && !cheias && faixas.some(pontos => pontos.length > 0) && <p className="geo-nota">Pelo menos {MINIMO} pontos em cada faixa.</p>}
    <div className="geo-acoes">
      {!junta && <button type="button" className="ds-botao" data-tipo="secundario" disabled={!cheias} onClick={juntarPontos}>Juntar os pontos</button>}
      {junta && !acabou && <button type="button" className="ds-botao" data-tipo="secundario" onClick={proxima}>Riscar a {ORDINAL[prontas.length]} figura</button>}
      {!acabou && <button type="button" className="ds-elo" onClick={porMim}><Dices size={16} aria-hidden="true" />Riscar por mim</button>}
      {!junta && faixas.some(pontos => pontos.length > 0) && <button type="button" className="ds-elo" onClick={() => setFaixas(VAZIA)}><Undo2 size={16} aria-hidden="true" />Alisar a areia</button>}
    </div>
  </div>;
}

/** O escudo inteiro, da direita para a esquerda. É só desenho: o que responde vem em lista, logo abaixo. */
function Escudo({ codigos }: { codigos: readonly string[] }) {
  const { maes, filhas, netas, testemunhas, juiz } = escudoDe(codigos);
  return <figure className="geo-escudo">
    <figcaption><span>Filhas</span><span>Mães</span></figcaption>
    {[[...maes, ...filhas], netas, testemunhas, [juiz]].map((fileira, i) => <div key={i} aria-hidden="true">{fileira.map((codigo, j) => <Pontos key={j} codigo={codigo} />)}</div>)}
  </figure>;
}

/** O que saiu: uma figura, ou o escudo com os quatro lugares que respondem. */
export function LeituraDaTerra({ codigos, aoAbrir }: { codigos: readonly string[]; aoAbrir: (figura: FiguraDaTerra) => void }) {
  if (codigos.length === 1) {
    const figura = figuraPorCodigo(codigos[0])!, ficha = fichaDaFigura(figura);
    return <div className="geo-leitura" role="status">
      <img className="geo-cena" src={desenhoDaFigura(figura.id)} alt="" width={960} height={720} decoding="async" />
      <div className="geo-saiu"><Pontos codigo={figura.codigo} /><p><small>{figura.latim}</small><strong>{figura.nome}</strong><span>{ficha.diz}</span></p></div>
      <p>{ficha.fica ? FICA_OU_PASSA.fica : FICA_OU_PASSA.passa}</p>
      <p className="geo-pergunta">{ficha.observe}</p>
      <button type="button" className="ds-elo" onClick={() => aoAbrir(figura)}>Ler a figura inteira</button>
    </div>;
  }
  const escudo = escudoDe(codigos), lugar = { direita: escudo.testemunhas[0], esquerda: escudo.testemunhas[1], juiz: escudo.juiz, reconciliador: escudo.reconciliador };
  return <div className="geo-leitura" role="status">
    <Escudo codigos={codigos} />
    <ul className="geo-lugares">{LUGARES_DO_ESCUDO.map(item => { const figura = figuraPorCodigo(lugar[item.id])!; return <li key={item.id}><button type="button" data-juiz={item.id === 'juiz' || undefined} onClick={() => aoAbrir(figura)}>
      <Pontos codigo={figura.codigo} /><span><small>{item.nome}</small><strong>{figura.nome}</strong><span>{fichaDaFigura(figura).diz}</span><em>{item.texto}</em></span>
    </button></li>; })}</ul>
    <p className="geo-nota">{ritmoDoEscudo(escudo.total)}</p>
    <p className="geo-nota">{TEXTOS_DA_GEOMANCIA.oito}</p>
  </div>;
}
