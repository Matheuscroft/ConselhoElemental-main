/** A Cabala (ADR-031, seção 49): um pomar murado é o desenho e o índice, e cada lugar dele abre uma sala, uma por vez. Mora em `/altar?cabala=…`, com o nome de uma sala ou de uma cena. Ler, tocar nas letras e contar os dias não dão pontos. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { ALFABETO, PALAVRAS, QUE_QUALIDADE, SALAS_DA_CABALA, SETE, TEXTOS_DA_CABALA, contagemDeHoje, diaDaContagem, somaDaPalavra, type SalaDaCabalaId } from '@/lib/altar/guias/cabala-pomar';
import { acharSala, type CenaDeSala } from '@/lib/altar/guias/salas';
import { CenasDaSala } from './CenasDaSala';
import { UsarNaVida } from './UsarNaVida';
import { VoltaDaPagina } from './VoltaDaPagina';
import './cabala.css';

const cena = (id: string) => `/compendio/cabala/cenas/${id}.webp`;
const DEPOIS = { letras: TocarAsLetras, costumes: QuarentaENoveDias, hermetica: AOutraArvore } as const;
const NOTAS: Partial<Record<SalaDaCabalaId, string>> = { letras: 'Mais abaixo, toque nas 22 letras e some uma palavra.', costumes: 'Mais abaixo, uma pergunta para cada um dos 49 dias.' };
const FRASES = { titulo: TEXTOS_DA_CABALA.frases, itens: QUE_QUALIDADE };

export default function PaginaDaCabala({ aberta }: { aberta: string }) {
  const [usar, setUsar] = useState<CenaDeSala | null>(null), [, setParams] = useSearchParams(), { key, state } = useLocation(), lugar = useRef<HTMLDivElement>(null);
  // Sem pedido, começa pelo portão.
  const pedida = acharSala(SALAS_DA_CABALA, aberta), sala = pedida ?? acharSala(SALAS_DA_CABALA, 'leitura')!;
  const abrir = (id: string) => setParams({ cabala: id }, { replace: true, state: MESMO_LUGAR });
  const entrar = (id: SalaDaCabalaId) => { if (id !== sala.id) abrir(id); lugar.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { if (state?.mesmoLugar) return; if (pedida) lugar.current?.scrollIntoView({ block: 'start', behavior: 'instant' }); else window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Cabala"><VoltaDaPagina pagina="cabala" /></nav>
    <header className="ds-topo-guia"><h1>Cabala</h1><p>{TEXTOS_DA_CABALA.abertura}</p></header>

    <section aria-labelledby="cabala-pomar">
      <h2 id="cabala-pomar" className="ds-titulo-ornado">O pomar</h2>
      <nav className="casa-bruxa" aria-label="Escolher um lugar do pomar">
        <img src={cena('pomar')} alt="" width={960} height={1120} decoding="async" />
        {SALAS_DA_CABALA.map(item => <button key={item.id} type="button" aria-current={item.id === sala.id || undefined} aria-label={`${item.lugar}: ${item.nome}`} style={{ insetInlineStart: `${item.x}%`, insetBlockStart: `${item.y}%` } as CSSProperties} onClick={() => entrar(item.id)}><i aria-hidden="true" /><span aria-hidden="true">{item.curto}</span></button>)}
      </nav>
      <p className="liceu-nota altar-quieto">{TEXTOS_DA_CABALA.mapa}</p>
    </section>

    <div ref={lugar} className="alquimia-sala">
      {sala.id === 'arca' ? <Arca /> : <CenasDaSala key={sala.id} sala={sala} aberta={aberta} desenho={cena} rotulo="cabala-sala" aoAbrir={abrir} aoUsar={setUsar}
        frases={sala.id === 'qualidades' ? FRASES : undefined} nota={NOTAS[sala.id]} Depois={DEPOIS[sala.id as keyof typeof DEPOIS]} />}
    </div>

    <section className="ds-moldura" aria-labelledby="cabala-cuidado">
      <h2 id="cabala-cuidado" className="ds-titulo-ornado">Com cuidado</h2>
      <p>{TEXTOS_DA_CABALA.aviso}</p>
      <nav className="compendio-ligacoes" aria-label="No Altar"><Link className="ds-elo" to="/altar?compendio=cabala-hermetica">Árvore da Vida</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=juntar-faiscas">Ritual das faíscas</Link><Link className="ds-elo" to="/altar?aba=rituais&modelo=falar-a-sos">Ritual de falar a sós</Link><Link className="ds-elo" to="/altar?compendio=anjos">Os 72 nomes</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
  </div>;
}

/** As 22 letras, da direita para a esquerda, e a soma de sete palavras. */
function TocarAsLetras() {
  const [qual, setQual] = useState(ALFABETO[0].letra), [dita, setDita] = useState(PALAVRAS[0].som);
  const letra = ALFABETO.find(item => item.letra === qual)!, palavra = PALAVRAS.find(item => item.som === dita)!, soma = somaDaPalavra(palavra.palavra);
  return <>
    <section className="ds-moldura" aria-labelledby="cabala-letras">
      <h2 id="cabala-letras" className="ds-titulo-ornado">Tocar nas letras</h2>
      <p>{TEXTOS_DA_CABALA.letras}</p>
      <div className="cabala-letras" dir="rtl" role="group" aria-label="Escolher uma letra">{ALFABETO.map(item => <button key={item.letra} type="button" data-grupo={item.grupo} aria-pressed={item.letra === qual} aria-label={`${item.nome}, letra ${item.grupo}`} onClick={() => setQual(item.letra)}><span lang="he" aria-hidden="true">{item.letra}</span></button>)}</div>
      <div className="cabala-letra" role="status">
        <b lang="he" aria-hidden="true">{letra.letra}</b>
        <p><strong>{letra.nome}</strong><span>Vale {letra.vale}. É uma letra {letra.grupo}, e cuida de: {letra.reina}.</span></p>
      </div>
    </section>
    <section className="ds-moldura" aria-labelledby="cabala-somar">
      <h2 id="cabala-somar" className="ds-titulo-ornado">Somar uma palavra</h2>
      <p>{TEXTOS_DA_CABALA.palavras}</p>
      <div className="cenas-gestos cabala-duas" role="group" aria-label="Escolher uma palavra">{PALAVRAS.map(item => <button key={item.som} type="button" aria-pressed={item.som === dita} onClick={() => setDita(item.som)}><strong>{item.quer}</strong> <small>{item.som}</small></button>)}</div>
      <div className="cabala-soma" role="status">
        <p dir="rtl" className="cabala-conta">{[...palavra.palavra].map((item, i) => <span key={i}><b lang="he" aria-hidden="true">{item}</b><small>{somaDaPalavra(item)}</small></span>)}</p>
        <p className="altar-frase">{palavra.quer}: {soma}</p>
        <p>{palavra.nota}</p>
      </div>
    </section>
  </>;
}

/** Uma pergunta por dia, em sete semanas. Na época da contagem, abre no dia de hoje. Nada é guardado. */
function QuarentaENoveDias() {
  const [hoje] = useState(() => contagemDeHoje(new Date())), [numero, setNumero] = useState(hoje ?? 1), dia = diaDaContagem(numero);
  const escolher = (semana: number, qual: number) => setNumero(semana * 7 + qual + 1);
  return <section className="ds-moldura" aria-labelledby="cabala-dias">
    <h2 id="cabala-dias" className="ds-titulo-ornado">Quarenta e nove dias</h2>
    <p>{TEXTOS_DA_CABALA.dias}</p>
    {hoje && <p className="altar-frase">Hoje é o dia {hoje} da contagem. Depois do pôr do sol, já é o seguinte.</p>}
    <label className="ds-campo"><span>A semana</span><select value={dia.semana} onChange={e => escolher(Number(e.target.value), dia.dia)}>{SETE.map((item, i) => <option key={item.id} value={i}>{i + 1}ª, {item.qualidade} ({item.nome})</option>)}</select></label>
    <div className="ds-campo"><span>O dia da semana</span><div className="cabala-sete" role="group" aria-label="O dia da semana">{SETE.map((item, i) => <button key={item.id} type="button" aria-pressed={i === dia.dia} aria-label={`${i + 1}º dia, ${item.qualidade}`} onClick={() => escolher(dia.semana, i)}>{i + 1}</button>)}</div></div>
    <div role="status" className="cabala-soma">
      <p><strong>Dia {dia.numero} de 49</strong></p>
      <p>{dia.dia === dia.semana ? `${dia.de.qualidade[0].toUpperCase()}${dia.de.qualidade.slice(1)}, por inteiro` : `${dia.dentro.qualidade[0].toUpperCase()}${dia.dentro.qualidade.slice(1)} dentro de ${dia.de.qualidade}`}</p>
      <p className="altar-frase">{dia.pergunta}</p>
    </div>
    <nav className="compendio-ligacoes" aria-label="Responder"><Link className="ds-elo" to="/diario">Responder no Meu diário</Link></nav>
    <p className="liceu-nota">{TEXTOS_DA_CABALA.diasNota}</p>
  </section>;
}

/** O atalho para a árvore dos planetas e do tarô, com o desenho do outro lado do muro. */
function AOutraArvore() {
  return <section className="ds-moldura" aria-labelledby="cabala-outra">
    <h2 id="cabala-outra" className="ds-titulo-ornado">A Árvore da Vida</h2>
    <p>Dez esferas e 22 caminhos, com planetas, cores e cartas, e um jeito de usar cada uma na vida.</p>
    <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to="/altar?compendio=cabala-hermetica">Abrir a Árvore da Vida</Link></div>
  </section>;
}

function Arca() {
  const sala = acharSala(SALAS_DA_CABALA, 'arca')!;
  return <section className="ds-moldura" aria-labelledby="cabala-sala">
    <h2 id="cabala-sala" className="ds-titulo-ornado">{sala.nome}</h2>
    <img className="bruxaria-cena" src={cena('arca')} alt="" width={960} height={720} loading="lazy" decoding="async" />
    <p>{sala.abertura}</p>
    <dl>{TEXTOS_DA_CABALA.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
    <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_CABALA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_CABALA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    <p className="liceu-nota">{TEXTOS_DA_CABALA.deOnde}</p>
  </section>;
}
