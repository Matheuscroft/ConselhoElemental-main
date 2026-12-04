import { useId, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { SEASON_STORIES, type seasonCycle } from '@/components/temporal/celestial/season-presentation';
import { temaDaEstacao } from '@/lib/temporal/ceu-dos-ciclos';
import { ELEMENTO_DA_ESTACAO } from './EstacaoPalco';
import { IMAGENS_ESTACOES } from './estacoes-cenas';
import { NOME_DO_ELEMENTO, dataLonga, dataRomana, ultimoDia } from './estacoes-formato';

type Estacoes = ReturnType<typeof seasonCycle>;

/**
 * Cada estação como carta, com a própria arte de capa. A atual vem aberta e leva
 * a única ação dourada da tela; as outras são fitas fechadas. Toque abre e fecha,
 * uma aberta por vez. Os textos e o destino vieram do antigo explorador de estações.
 */
export function CartasDeEstacao({ estacoes }: { readonly estacoes: Estacoes }) {
  const [aberta, setAberta] = useState<string | null>(estacoes[0]?.name ?? null);
  const prefixo = useId();

  return (
    <div className="ec-lista">
      {estacoes.map((estacao, indice) => {
        const historia = SEASON_STORIES[estacao.name];
        if (!historia) return null;
        const tom = temaDaEstacao(estacao.name).tom;
        const elemento = ELEMENTO_DA_ESTACAO[tom];
        const imagem = IMAGENS_ESTACOES[tom];
        const atual = indice === 0;
        const aberto = aberta === estacao.name;
        const id = `${prefixo}-${tom}`;
        const ultimo = ultimoDia(estacao.end);
        const capa = imagem ? { objectPosition: imagem.foco ?? '50% 50%' } : undefined;
        return (
          <article
            key={estacao.name}
            className="ec ds-pane"
            data-aberta={aberto || undefined}
            data-atual={atual || undefined}
            data-tom={tom}
            style={{ '--ec-tinta': `var(--element-${elemento})` } as CSSProperties}
          >
            <h4 className="ec-cabeca">
              <button type="button" className="ec-fita elemental-press" aria-expanded={aberto} aria-controls={id} onClick={() => setAberta(aberto ? null : estacao.name)}>
                {imagem ? <img className="ec-mini" src={imagem.src} alt="" loading="lazy" decoding="async" draggable={false} style={capa} /> : <span className="ec-mini" aria-hidden="true" />}
                <span className="ec-titulos">
                  <span className="ec-nome">{estacao.name}</span>
                  <span className="ec-sub"><span className="ec-datas" aria-label={`${dataLonga(estacao.start)} a ${dataLonga(ultimo)}`}><span aria-hidden="true">{dataRomana(estacao.start)} a {dataRomana(ultimo)}</span></span><span className="ec-estado">{atual ? 'Agora' : 'A seguir'}</span></span>
                </span>
                <SeloElemental element={elemento} diametro={28} decorativo />
                <ChevronDown className="ec-seta" size={18} aria-hidden="true" />
              </button>
            </h4>
            <div id={id} className="elemental-reveal-panel ec-corpo" data-open={aberto}>
              <div className="elemental-reveal-inner">
                <div className="ec-miolo">
                  {imagem ? <div className="ec-capa" aria-hidden="true"><img src={imagem.src} alt="" loading="lazy" decoding="async" draggable={false} style={capa} /></div> : null}
                  <p className="ec-tema">{historia.title}</p>
                  <p className="ec-frase">{historia.description}</p>
                  <p className="ec-regente"><SeloElemental element={elemento} diametro={24} decorativo /><span>Elemento regente: <strong>{NOME_DO_ELEMENTO[elemento]}</strong></span></p>
                  <p className="ec-prompt">{historia.prompt}</p>
                  <Link className="ds-botao ec-acao" data-tipo={atual ? 'primario' : 'secundario'} to="/jornadas" tabIndex={aberto ? undefined : -1}>Explorar suas jornadas<ArrowRight size={16} aria-hidden="true" /></Link>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
