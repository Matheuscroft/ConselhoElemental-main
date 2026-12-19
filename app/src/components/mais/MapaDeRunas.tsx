import { useId, useRef, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DISCOVERY_NAVIGATION_OPTIONS } from '@/components/layout/discovery-scroll';
import { ATLAS_GROUPS, readAtlasFilters, updateAtlasFilters } from '@/components/elemental/atlas-navigation';
import { ArcaneIcon, RouteIcon } from '@/components/elemental/ArcaneIcon';
import { matchesAreaName } from '@/components/elemental/navigation';
import type { AppRoute, RouteGroup } from '@/lib/app-routes';
import type { ElementId } from '@/types';
import { elementoDaRota } from './constelacoes';
import { Destacado } from './destaque';
import './mapa-runas.css';

/** Same rule as the page atlas: the label, the description and the group answer the search. */
export function filtrarPaginas(routes: AppRoute[], query: string, group: RouteGroup | null) {
  return routes.filter((route) => (!group || route.group === group) && matchesAreaName(`${route.label} ${route.description} ${route.group}`, query));
}

const GRUPOS: Record<RouteGroup, { elemento: ElementId; texto: string }> = {
  'Núcleo': { elemento: 'fogo', texto: 'Suas ações, evolução e conhecimento.' },
  'Tempo e ciclos': { elemento: 'ar', texto: 'Organize a rotina e acompanhe seus planos.' },
  'Treino': { elemento: 'terra', texto: 'Treinos, histórico e cuidado com o corpo.' },
  'Domínios': { elemento: 'agua', texto: 'Explore suas áreas da vida e recompensas.' },
};

/** Capítulos em algarismos romanos (1 a 4 bastam, mas a regra vale até 39). */
function romano(n: number): string {
  const tabela: Array<[number, string]> = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let resto = n;
  let saida = '';
  for (const [valor, letra] of tabela) while (resto >= valor) { saida += letra; resto -= valor; }
  return saida;
}

/** Past this many, the cascade does not wait any longer: the last runes arrive together. */
const CASCATA_MAXIMA = 10;

/**
 * Every page as a rune, grouped, with the search and the category filter in
 * the screen's one pane of glass. Filters live in the URL (`busca`, `categoria`),
 * as they always did, so the hub can send someone here with a search in hand.
 */
export function MapaDeRunas({ routes, liveStatus }: { routes: AppRoute[]; liveStatus: Record<string, string> }) {
  const idBusca = useId();
  const campoRef = useRef<HTMLInputElement>(null);
  const [params, setParams] = useSearchParams();
  const { query, group } = readAtlasFilters(params.toString());
  const mudarBusca = (valor: string) => setParams(updateAtlasFilters(params.toString(), { query: valor }), DISCOVERY_NAVIGATION_OPTIONS);
  const mudarGrupo = (valor: RouteGroup | null) => setParams(updateAtlasFilters(params.toString(), { group: valor }), DISCOVERY_NAVIGATION_OPTIONS);
  const resultados = filtrarPaginas(routes, query, group);
  const filtrando = !!query.trim() || !!group;
  const limpar = () => {
    setParams(updateAtlasFilters(params.toString(), { query: '', group: null }), DISCOVERY_NAVIGATION_OPTIONS);
    campoRef.current?.focus();
  };

  // The order the runes are drawn in (group by group), which is the order they arrive in.
  const desenhadas = ATLAS_GROUPS.flatMap((item) => resultados.filter((rota) => rota.group === item));
  const ordemDe = (id: string) => Math.min(desenhadas.findIndex((rota) => rota.id === id), CASCATA_MAXIMA);
  return (
    <div className="mapa">
      <section className="mapa-busca-moldura ds-moldura" aria-labelledby={`${idBusca}-busca`}>
        <h2 id={`${idBusca}-busca`} className="ds-titulo-ornado">Buscar páginas</h2>
        <div className="mapa-campo">
          <label className="ds-campo" data-tipo="busca">
            <span className="sr-only">Buscar páginas</span>
            <ArcaneIcon name="buscar" size={18} />
            <input
              ref={campoRef}
              type="search"
              value={query}
              autoComplete="off"
              spellCheck={false}
              placeholder="O que você quer fazer?"
              onChange={(evento) => mudarBusca(evento.target.value)}
            />
          </label>
          {query ? (
            <button type="button" className="mapa-limpar" aria-label="Limpar busca" onClick={() => { mudarBusca(''); campoRef.current?.focus(); }}>
              <ArcaneIcon name="fechar" size={18} />
            </button>
          ) : null}
        </div>
        <div className="abas-pagina mapa-filtros" role="group" aria-label="Filtrar páginas por categoria">
          <button type="button" aria-pressed={!group} onClick={() => mudarGrupo(null)}>Todas</button>
          {ATLAS_GROUPS.map((item) => (
            <button type="button" key={item} aria-pressed={group === item} data-element={GRUPOS[item].elemento} onClick={() => mudarGrupo(group === item ? null : item)}>{item}</button>
          ))}
        </div>
        <p className="mapa-contagem" role="status">
          {resultados.length} {resultados.length === 1 ? 'página disponível' : 'páginas disponíveis'}
          {filtrando ? <button type="button" onClick={limpar}>Limpar filtros</button> : null}
        </p>
      </section>

      {resultados.length === 0 ? (
        <div className="mapa-vazio ds-convite">
          <i className="ds-convite-medalhao" aria-hidden="true"><ArcaneIcon name="mapa" size={26} /></i>
          <h2>Nenhuma página encontrada</h2>
          <p>Tente outro nome ou volte a todas as categorias.</p>
          <button type="button" className="ds-botao" data-tipo="primario" onClick={limpar}>Ver todas as páginas</button>
        </div>
      ) : null}

      <div className="mapa-grupos">
        {ATLAS_GROUPS.filter((item) => resultados.some((rota) => rota.group === item)).map((item) => {
          const visual = GRUPOS[item];
          const daqui = resultados.filter((rota) => rota.group === item);
          return (
            <section key={item} className="mapa-grupo ds-moldura" data-element={visual.elemento} style={{ '--k': ordemDe(daqui[0].id) } as CSSProperties} aria-labelledby={`${idBusca}-${item}`}>
              <h2 id={`${idBusca}-${item}`} className="ds-titulo-ornado">
                <span className="mapa-capitulo" aria-hidden="true">{romano(ATLAS_GROUPS.indexOf(item) + 1)}</span>
                <span className="sr-only">Capítulo {ATLAS_GROUPS.indexOf(item) + 1}: </span>{item}
                <span className="mapa-grupo-conta">{daqui.length}<span className="sr-only"> páginas</span></span>
              </h2>
              <p className="mapa-grupo-texto">{visual.texto}</p>
              <ul className="mapa-runas">
                {daqui.map((rota, indice) => {
                  const elemento = elementoDaRota(rota.id) ?? visual.elemento;
                  const estado = liveStatus[rota.id];
                  const atual = rota.id === 'mapa';
                  return (
                    <li key={rota.id} className="mapa-item" style={{ '--k': ordemDe(rota.id) } as CSSProperties}>
                      <Link to={rota.path} className="mapa-runa" data-element={elemento} aria-current={atual ? 'page' : undefined}>
                        <span className="mapa-runa-num" aria-hidden="true">{indice + 1}</span>
                        <span className="mapa-runa-glifo"><RouteIcon routeId={rota.id} size={24} /></span>
                        <span className="mapa-runa-texto">
                          <span className="mapa-runa-nome"><Destacado texto={rota.label} busca={query} /></span>
                          <span className="mapa-runa-descricao"><Destacado texto={rota.description} busca={query} /></span>
                          {estado ? <span className="mapa-runa-estado">{estado}</span> : null}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export default MapaDeRunas;
