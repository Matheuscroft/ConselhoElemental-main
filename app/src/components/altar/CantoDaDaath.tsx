/** O canto da Daath, na ficha da Árvore da Vida (Matheus, 27/12/2026): ela não entra na conta das dez nem na lista, mas tem o seu lugar. Um assunto passa de saber a viver. */
import { useState } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { TEXTOS_DA_DAATH } from '@/lib/altar/guias/cabala';
import { UsarNaVida } from './UsarNaVida';

export function CantoDaDaath() {
  const { titulo, abertura, linhas, degraus, assuntos, pergunta, deOnde, fontes } = TEXTOS_DA_DAATH, [id, setId] = useState<string>(assuntos[0].id), [usar, setUsar] = useState(false), assunto = assuntos.find(item => item.id === id)!;
  return <section id="daath" className="ds-moldura daath" aria-labelledby="daath-titulo">
    <h2 id="daath-titulo" className="ds-titulo-ornado">{titulo}</h2>
    <svg className="daath-encontro" viewBox="0 0 280 120" aria-hidden="true">
      <path d="M58 40C92 40 104 78 128 78M222 40C188 40 176 78 152 78" /><circle cx={40} cy={40} r={18} data-de="binah" /><circle cx={240} cy={40} r={18} data-de="chokmah" /><circle className="daath-vao" cx={140} cy={78} r={24} /><circle className="daath-luz" cx={140} cy={78} r={7} />
      <text x={40} y={78}>Binah</text><text x={240} y={78}>Chokmah</text>
    </svg>
    <p>{abertura}</p>
    <dl>{linhas.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}</dl>
    <h3>Do saber ao viver</h3>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Escolher um assunto">{assuntos.map(item => <button key={item.id} type="button" aria-pressed={item.id === id} onClick={() => setId(item.id)}>{item.nome}</button>)}</div>
    <ol className="guia-tempo guia-passos" aria-live="polite">{degraus.map((degrau, i) => <li key={degrau}><strong>{degrau}</strong><span>{assunto.frases[i]}</span></li>)}</ol>
    <p className="altar-frase">{pergunta}</p>
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setUsar(true)}><Sparkles size={16} aria-hidden="true" />Passar para a vida</button></div>
    <p className="liceu-nota">{deOnde}</p>
    <p className="compendio-fontes">{fontes.map(({ nome, url }) => <a key={url} className="ds-elo" href={url} target="_blank" rel="noreferrer noopener">{nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a>)}</p>
    {usar && <UsarNaVida cena={{ nome: 'Do saber ao viver', observe: pergunta, gestos: assuntos.map(item => item.gesto) }} inicial={assunto.gesto} aoFechar={() => setUsar(false)} />}
  </section>;
}
