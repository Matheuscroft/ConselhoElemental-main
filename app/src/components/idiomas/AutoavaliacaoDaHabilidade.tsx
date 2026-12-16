import { useId, useState } from 'react';
import { FRASES, GRADE_OFICIAL, NIVEIS_DA_AUTOAVALIACAO, idDaFrase, marcadasNoNivel, sugerirNivel } from '@/lib/idiomas/autoavaliacao';
import { HABILIDADES, type Habilidade, type Idioma } from '@/lib/idiomas/idiomas';
import { useAppStore } from '@/stores/appStore';

/**
 * As frases de "eu consigo…" de uma habilidade, nível por nível. A pessoa marca o que reconhece em si, o app sugere o nível
 * e só vale se ela aceitar. Nada é guardado enquanto ela marca, e nada aqui muda pontos.
 */
export function AutoavaliacaoDaHabilidade({ idioma, habilidade, aoFechar }: { idioma: Idioma; habilidade: Habilidade; aoFechar: () => void }) {
  const id = useId();
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set());
  const nome = HABILIDADES.find(item => item.id === habilidade)?.nome ?? '';
  const sugerido = sugerirNivel(habilidade, marcadas);
  const atual = idioma.nivelPorHabilidade?.[habilidade];
  const alterna = (codigo: string) => setMarcadas(antes => { const depois = new Set(antes); if (!depois.delete(codigo)) depois.add(codigo); return depois; });

  return <div className="idiomas-autoavaliacao" role="group" aria-labelledby={`${id}-titulo`}>
    <h3 id={`${id}-titulo`}>Seu nível de {nome.toLowerCase()}</h3>
    <p className="idiomas-aviso">Rascunho: as frases são nossas, na ideia dos níveis do CEFR, e ainda não foram revisadas por quem ensina idiomas. Marque só o que você faz hoje, sem preparar. Para comparar com a <a href={GRADE_OFICIAL} target="_blank" rel="noopener noreferrer">grade oficial do Conselho da Europa</a>, abra o link.</p>
    {NIVEIS_DA_AUTOAVALIACAO.map((nivel, indice) => <fieldset key={nivel} className="idiomas-alternativas">
      <legend><strong>{nivel}</strong><small>{marcadasNoNivel(habilidade, nivel, marcadas)} de 3 marcadas</small></legend>
      {FRASES[habilidade][indice].map((frase, posicao) => {
        const codigo = idDaFrase(habilidade, nivel, posicao);
        return <label key={codigo}><input type="checkbox" checked={marcadas.has(codigo)} onChange={() => alterna(codigo)} />{frase}</label>;
      })}
    </fieldset>)}
    <p className="idiomas-nota" role="status">{sugerido
      ? `Sugestão: ${sugerido}. Vale o último nível com duas das três frases marcadas, sem pular nenhum.`
      : marcadas.size ? 'Ainda abaixo do A1: marque ao menos duas frases do A1 para começar.' : 'Marque as frases e a sugestão aparece aqui.'}</p>
    <div className="idiomas-acoes">
      <button type="button" className="ds-botao" disabled={!sugerido || sugerido === atual} onClick={() => { useAppStore.getState().definirNivelHabilidade(idioma.id, habilidade, sugerido!); aoFechar(); }}>
        {sugerido ? `Usar ${sugerido} como meu nível de ${nome.toLowerCase()}` : 'Usar a sugestão'}</button>
      <button type="button" className="ds-elo" onClick={aoFechar}>Fechar sem mudar</button>
    </div>
  </div>;
}
