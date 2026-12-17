import { useState } from 'react';
import { GRADE_OFICIAL, MARCAS_PARA_VALER, frasesDaEscala, idDaFrase, marcadasNoNivel, sugerirNivel } from '@/lib/idiomas/autoavaliacao';
import { HABILIDADES, type Habilidade, type Idioma } from '@/lib/idiomas/idiomas';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';

/**
 * As frases de "eu consigo…" de uma habilidade, um nível por vez. Enquanto a pessoa reconhece duas das três, o próximo aparece;
 * quando para, o app sugere o nível e só vale se ela aceitar. Nada é guardado enquanto ela marca, e nada aqui muda pontos.
 */
export function AutoavaliacaoDaHabilidade({ idioma, habilidade, aoUsar }: { idioma: Idioma; habilidade: Habilidade; aoUsar: (nivel: string) => void }) {
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set()), [passo, setPasso] = useState(0), [pronto, setPronto] = useState(false);
  const { niveis, frases } = frasesDaEscala(idioma.escala), nivel = niveis[passo], rotulo = (qual: string) => rotuloDoNivel(idioma.escala, qual);
  const nome = HABILIDADES.find(item => item.id === habilidade)!.nome.toLowerCase(), sugerido = sugerirNivel(habilidade, marcadas, niveis);
  const alterna = (codigo: string) => setMarcadas(antes => { const depois = new Set(antes); if (!depois.delete(codigo)) depois.add(codigo); return depois; });
  const passou = marcadasNoNivel(habilidade, nivel, marcadas) >= MARCAS_PARA_VALER;
  const voltar = () => { if (pronto) setPronto(false); else setPasso(passo - 1); };

  if (pronto) return <div className="idi-guia"><div className="idi-sugestao" role="status"><small>Sugestão para {nome}</small><strong>{sugerido ? rotulo(sugerido) : `Antes do ${rotulo(niveis[0])}`}</strong>
    <p>{sugerido ? 'Você reconheceu ao menos duas das três frases em cada nível até aqui.' : 'Você está no começo. Volte aqui quando reconhecer mais frases.'}</p></div>
    <div className="idi-par"><button type="button" className="ds-botao" data-tipo="secundario" onClick={voltar}>Voltar</button><button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoUsar(sugerido ?? '')}>{sugerido ? `Usar ${rotulo(sugerido)}` : 'Entendi'}</button></div></div>;

  return <div className="idi-guia">
    <div className="idi-degraus" aria-hidden="true">{niveis.map((item, i) => <i key={item} data-feito={i <= passo ? '' : undefined} />)}</div>
    <fieldset className="idi-frases" key={nivel}><legend>{rotulo(nivel)}</legend>{frases[habilidade][passo].map((frase, posicao) => { const codigo = idDaFrase(habilidade, nivel, posicao);
      return <label key={codigo}><input type="checkbox" checked={marcadas.has(codigo)} onChange={() => alterna(codigo)} /><span>{frase}</span></label>; })}</fieldset>
    <div className="idi-par">{passo > 0 && <button type="button" className="ds-botao" data-tipo="secundario" onClick={voltar}>Voltar</button>}
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => { if (passou && passo < niveis.length - 1) setPasso(passo + 1); else setPronto(true); }}>Continuar</button></div>
    <p className="idi-revisao"><b>Rascunho</b>As frases são nossas, {idioma.escala === 'cefr' ? 'na ideia dos níveis do CEFR' : 'uma proposta para os níveis da prova, e não a descrição oficial dela'}, e ainda não foram revisadas por quem ensina idiomas.
      {idioma.escala === 'jlpt' && ' O JLPT só mede leitura e escuta: nas outras habilidades os degraus são do app.'}
      {idioma.escala === 'cefr' && <> Compare com a <a href={GRADE_OFICIAL} target="_blank" rel="noopener noreferrer">grade oficial do Conselho da Europa</a>.</>}</p>
  </div>;
}
