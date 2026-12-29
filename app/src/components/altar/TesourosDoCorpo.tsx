/** Jing, qi e shen (ADR-031, seção 65): os três, a lamparina de hoje, o caminho de volta da alquimia interna e as dúvidas. Mora na página do Taoismo, em `/altar?taoismo=jing`. Nada é guardado nem vale pontos. */
import { useState } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CAMINHO_DE_VOLTA, NIVEIS_DA_LAMPARINA, oQueCuidar, PERGUNTAS_DA_LAMPARINA, RESPOSTAS_DA_LAMPARINA, TESOUROS_DO_CORPO, TEXTOS_DOS_TESOUROS_DO_CORPO as T, tesouroPorId, type Lamparina, type TesouroDoCorpo, type TesouroId } from '@/lib/altar/guias/tesouros-do-corpo';

const cena = (id: TesouroId) => `/compendio/taoismo/cenas/tesouro-${id}.webp`;

export function TesourosDoCorpo({ aoUsar }: { aoUsar: (tesouro: TesouroDoCorpo) => void }) {
  const [aberto, setAberto] = useState<TesouroId>('jing'), tesouro = tesouroPorId(aberto);
  return <>
    <section id="taoismo-corpo" className="cenas wicca-faces" aria-labelledby="taoismo-corpo-titulo">
      <h2 id="taoismo-corpo-titulo" className="ds-titulo-ornado">Jing, qi e shen</h2>
      <p className="cenas-abertura">{T.abertura}</p>
      <div className="wicca-cinco taoismo-tres" role="group" aria-label="Escolher o tesouro">{TESOUROS_DO_CORPO.map(item => <button key={item.id} type="button" aria-pressed={item.id === aberto} onClick={() => setAberto(item.id)}><img src={cena(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><span>{item.nome}</span></button>)}</div>
      <article aria-live="polite">
        <img className="bruxaria-cena" src={cena(aberto)} alt="" width={960} height={720} loading="lazy" decoding="async" />
        <header><h3>{tesouro.nome} <span lang="zh-Hant">{tesouro.sinal}</span></h3><p>{tesouro.tema}</p></header>
        <dl>{tesouro.linhas.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}<div><dt>Observe em você</dt><dd>{tesouro.observe}</dd></div></dl>
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoUsar(tesouro)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button></div>
        <nav className="compendio-ligacoes" aria-label={`Mais sobre ${tesouro.nome}`}><Link className="ds-elo" to={tesouro.atalho.para}>{tesouro.atalho.rotulo}</Link></nav>
      </article>
    </section>
    <LamparinaDeHoje aoAbrir={setAberto} />
    <CaminhoDeVolta />
    <section className="ds-moldura" aria-labelledby="taoismo-corpo-duvidas">
      <h2 id="taoismo-corpo-duvidas" className="ds-titulo-ornado">Não confunda</h2>
      <dl>{T.duvidas.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>De onde vem</summary><dl>{T.historia.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl><p>{T.deOnde}</p><p className="compendio-fontes">{T.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
    </section>
  </>;
}

/** Óleo, chama e luz mudam com as respostas. Sem resposta, cada parte fica no meio. */
function LamparinaDeHoje({ aoAbrir }: { aoAbrir: (id: TesouroId) => void }) {
  const [lamparina, setLamparina] = useState<Lamparina>({}), qual = oQueCuidar(lamparina), { jing: oleo = 1, qi: chama = 1, shen: luz = 1 } = lamparina, topo = [184, 170, 157][oleo];
  const ver = (id: TesouroId) => { aoAbrir(id); document.getElementById('taoismo-corpo')?.scrollIntoView({ block: 'start' }); };
  return <section className="ds-moldura" aria-labelledby="taoismo-lamparina">
    <h2 id="taoismo-lamparina" className="ds-titulo-ornado">A lamparina de hoje</h2>
    <p>{T.lamparina}</p>
    <svg className="taoismo-desenho taoismo-lamparina" viewBox="0 0 240 240" aria-hidden="true">
      <defs>
        <radialGradient id="taoismo-halo"><stop offset="0" stopColor="#fff3c4" stopOpacity=".95" /><stop offset=".35" stopColor="#ffd27a" stopOpacity=".5" /><stop offset="1" stopColor="#ffb84a" stopOpacity="0" /></radialGradient>
        <linearGradient id="taoismo-fogo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6c8" /><stop offset=".55" stopColor="#ffc04c" /><stop offset="1" stopColor="#f0702c" /></linearGradient>
        <linearGradient id="taoismo-oleo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f6d27c" /><stop offset="1" stopColor="#9c6420" /></linearGradient>
        <clipPath id="taoismo-vaso"><path d="M40 150H200C194 182 162 196 120 196S46 182 40 150Z" /></clipPath>
      </defs>
      <circle className="taoismo-luz-da-lamparina" data-nivel={luz} cx="120" cy="104" r="104" fill="url(#taoismo-halo)" />
      <g clipPath="url(#taoismo-vaso)"><path d="M36 150H204V196H36Z" fill="#1c3a4c" /><path className="taoismo-oleo" style={{ translate: `0 ${topo - 150}px` }} d="M30 152Q75 147 120 151T210 150V260H30Z" fill="url(#taoismo-oleo)" /></g>
      <path className="taoismo-pe" d="M112 196H128L126 214C146 216 158 222 160 232H80C82 222 94 216 114 214Z" />
      <path className="taoismo-fio" d="M34 150H206M40 150C46 182 78 196 120 196S194 182 200 150" />
      <path d="M120 138V186" fill="none" stroke="#efe2c4" strokeWidth="6" strokeLinecap="round" />
      <g className="taoismo-chama" data-nivel={chama}><path d="M120 60C142 92 146 108 138 126C133 137 107 137 102 126C94 108 98 92 120 60Z" fill="url(#taoismo-fogo)" /><path d="M120 98C129 112 130 120 126 128C123 133 117 133 114 128C110 120 111 112 120 98Z" fill="#fffbe4" /></g>
    </svg>
    <div className="bruxaria-perguntas">{PERGUNTAS_DA_LAMPARINA.map(({ id, parte, pergunta }) => <div key={id} role="group" aria-labelledby={`taoismo-lamparina-${id}`}>
      <h3 id={`taoismo-lamparina-${id}`}>{parte}: {pergunta[0].toLowerCase() + pergunta.slice(1)}</h3>
      <div className="ds-fichas ds-fichas--linha">{NIVEIS_DA_LAMPARINA.map(({ nivel, nome }) => <button key={nivel} type="button" aria-pressed={lamparina[id] === nivel} onClick={() => setLamparina({ ...lamparina, [id]: nivel })}>{nome}</button>)}</div>
    </div>)}</div>
    <div role="status" className="elemental-hoje">{qual && <><p className="altar-frase">{RESPOSTAS_DA_LAMPARINA[qual].frase}</p><p>{RESPOSTAS_DA_LAMPARINA[qual].texto}</p></>}</div>
    {qual && qual !== 'acesa' && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => ver(qual)}>Ver como cuidar do {tesouroPorId(qual).nome.toLowerCase()}</button></div>}
    <p className="altar-aviso">{T.cuidado}</p>
    <p className="liceu-nota">{T.imagem}</p>
  </section>;
}

/** Quem medita e os três campos: o passo acende o seu, e o que sobe passa para o próximo. */
function CaminhoDeVolta() {
  const [passo, setPasso] = useState(0), item = CAMINHO_DE_VOLTA[passo];
  return <section className="ds-moldura" aria-labelledby="taoismo-caminho">
    <h2 id="taoismo-caminho" className="ds-titulo-ornado">O caminho de volta</h2>
    <p>{T.caminho}</p>
    <svg className="taoismo-desenho taoismo-sentado" viewBox="0 0 240 240" data-passo={passo} aria-hidden="true">
      <defs><radialGradient id="taoismo-campo"><stop offset="0" stopColor="#fffbe4" /><stop offset=".4" stopColor="#ffd27a" stopOpacity=".9" /><stop offset="1" stopColor="#ffb84a" stopOpacity="0" /></radialGradient></defs>
      {passo === 3 && <g className="taoismo-aberto"><circle cx="120" cy="112" r="112" fill="url(#taoismo-campo)" opacity=".5" />{[68, 88, 108].map(r => <circle key={r} className="taoismo-fio" cx="120" cy="116" r={r} />)}</g>}
      <path className="taoismo-gente" d="M120 26C136 26 144 38 144 52C144 66 137 76 130 81V92C152 96 166 106 170 126L178 168C204 174 222 188 222 204C222 218 196 224 120 224S18 218 18 204C18 188 36 174 62 168L70 126C74 106 88 96 110 92V81C103 76 96 66 96 52C96 38 104 26 120 26Z" />
      {passo === 0 && <ellipse className="taoismo-chao" cx="120" cy="214" rx="96" ry="12" />}
      {passo === 1 && [-9, 0, 9].map(dx => <path key={dx} className="taoismo-sobe" d={`M${120 + dx} 172q-7-9 0-18t0-18`} />)}
      {passo === 2 && [-9, 0, 9].map(dx => <path key={dx} className="taoismo-sobe" d={`M${120 + dx} 108q-7-9 0-18t0-18`} />)}
      {[[184, 0], [126, 1], [50, 2]].map(([y, campo]) => <g key={campo}>{(passo === campo + 1 || (passo === 0 && campo === 0)) && <circle cx="120" cy={y} r={passo === 0 ? 22 : 32} fill="url(#taoismo-campo)" />}<circle className="taoismo-ponto" data-aceso={passo > campo || undefined} cx="120" cy={y} r="6" /></g>)}
    </svg>
    <div className="taoismo-passos" role="group" aria-label="Escolher o passo">{CAMINHO_DE_VOLTA.map((outro, i) => <button key={outro.id} type="button" aria-pressed={i === passo} aria-label={outro.nome} onClick={() => setPasso(i)}>{i + 1}</button>)}</div>
    <div className="wicca-lado teosofia-lado" role="status"><strong>{item.nome} <span lang="zh-Hant">{item.sinal}</span></strong><p>{item.texto}</p><small>No dia a dia: {item.naVida[0].toLowerCase() + item.naVida.slice(1)}</small></div>
    <p className="liceu-nota">{T.mestre}</p>
    <nav className="compendio-ligacoes" aria-label="Perto daqui"><Link className="ds-elo" to="/altar?kundalini=chinesa">A volta do sopro</Link><Link className="ds-elo" to="/altar?energia=qi">O qi e outros nomes do sopro</Link></nav>
  </section>;
}
