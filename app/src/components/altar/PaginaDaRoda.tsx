/** A Roda do Ano (ADR-031, seção 13): a roda é o desenho e o índice, cada sabá é uma cena que passa de lado, e depois vêm as noites de Lua. Mora em `/altar?roda=…`. Ler não dá pontos. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ExternalLink, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { LuaMini } from '@/components/temporal/celestial/LuaMini';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { ESBAS, FESTAS, TEXTOS_DA_RODA, type Esba, type FestaDaRoda, type FestaId } from '@/lib/altar/guias/roda';
import { FOLGA, SABAS, distancia, festaAnotada, festasEntre, podeAnotar, proximasLuas, proximoDia, sabaDaVez } from '@/lib/altar/roda';
import { rodaDe } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { somarDias } from '@/lib/metas-do-ceu/periodos';
import { useAppStore } from '@/stores/appStore';
import { DesenhoDaFesta, RodaDasFestas } from './RodaDasFestas';
import { FolhaDaRoda } from './RodaDoAno';
import { UsarNaVida } from './UsarNaVida';
import { fazer } from './fazer';

const IDS = SABAS.map(saba => saba.id as FestaId);
const HEMISFERIOS = [['south', 'Sul'], ['north', 'Norte']] as const;
const porExtenso = (dia: string) => new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const doRitual = (modelo: string) => `/altar?aba=rituais&modelo=${modelo}`;

export default function PaginaDaRoda({ aberta }: { aberta: string }) {
  useCalendarioLocal();
  const itens = useAppStore(state => state.altarItens), registros = useAppStore(state => state.altarRegistros), roda = rodaDe(itens), hoje = dailyDateKey(new Date());
  const [hemisferio, setHemisferio] = useState(() => roda?.hemisferio ?? savedHemisphere()), [usar, setUsar] = useState<FestaDaRoda | Esba | null>(null), [ajustar, setAjustar] = useState(false);
  const [, setParams] = useSearchParams(), { key, state } = useLocation(), topo = useRef<HTMLDivElement>(null);
  const pedida = IDS.find(id => id === aberta) ?? sabaDaVez(hoje, hemisferio).id as FestaId;
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(IDS, pedida, id => setParams({ roda: id }, { replace: true, state: MESMO_LUGAR }));
  const mostrar = (indice: number) => { irPara(indice); topo.current?.scrollIntoView({ block: 'start' }); };
  // Quem chega de fora, da aba Hoje ou de uma ficha, começa do alto.
  useEffect(() => { if (!state?.mesmoLugar) window.scrollTo({ top: 0 }); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  // A festa que acabou de passar ainda é a da vez, nos dias de folga.
  const dias = useMemo(() => Object.fromEntries(SABAS.map(saba => [saba.id, proximoDia(saba, somarDias(hoje, -FOLGA), hemisferio)])) as Record<FestaId, string>, [hoje, hemisferio]);
  const luas = useMemo(() => proximasLuas(somarDias(hoje, -FOLGA)), [hoje]);
  // "Celebrei" vale para o que a pessoa observa, na data do hemisfério que ela escolheu.
  const perto = useMemo(() => roda && roda.hemisferio === hemisferio ? festasEntre(roda, somarDias(hoje, -FOLGA), somarDias(hoje, FOLGA)) : [], [roda, hemisferio, hoje]);
  const Celebrei = ({ id }: { id: string }) => {
    const festa = perto.find(item => item.chave.startsWith(`${id}:`));
    if (!festa || !podeAnotar(festa, hoje)) return null;
    return festaAnotada(registros, festa.chave) ? <span className="altar-anotado"><Check size={16} aria-hidden="true" />Anotado</span>
      : <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Celebrei: ${festa.nome}`} onClick={() => { if (fazer(() => useAppStore.getState().registrarFesta(festa.chave))) toast('Anotado no diário.'); }}>Celebrei</button>;
  };

  return <div className="compendio-ficha">
    <nav className="ds-trilha" aria-label="Navegação da Roda do Ano"><Link className="ds-elo" to="/altar"><ArrowLeft size={16} aria-hidden="true" />Altar</Link></nav>
    <header className="ds-topo-guia"><h1>Roda do Ano</h1><p>{TEXTOS_DA_RODA.abertura}</p></header>

    <section className="cenas" aria-labelledby="roda-sabas">
      <h2 id="roda-sabas" className="ds-titulo-ornado">Os oito sabás</h2>
      <div ref={topo} className="roda-topo">
        <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Estações de qual hemisfério">{HEMISFERIOS.map(([id, nome]) => <button key={id} type="button" aria-pressed={hemisferio === id} onClick={() => setHemisferio(id)}>{nome}</button>)}</div>
        <RodaDasFestas hoje={hoje} hemisferio={hemisferio} dias={dias} atual={IDS[atual]} aoEscolher={id => mostrar(IDS.indexOf(id))} />
        <p className="liceu-nota altar-quieto">O Sol mostra onde estamos hoje.</p>
      </div>
      <div ref={trilho} className="cenas-trilho" onScroll={rolou}>{IDS.map((id, i) => { const festa = FESTAS[id]; return <article key={id} inert={i !== atual} data-atual={i === atual || undefined}>
        <DesenhoDaFesta id={id} />
        <header><small>{SABAS[i].quando}</small><h3>{festa.nome}</h3><p>{festa.tema}</p><small>{porExtenso(dias[id])}, {distancia(hoje, dias[id])}</small></header>
        <dl>
          <div><dt>O que marca</dt><dd>{festa.marca}</dd></div>
          <div><dt>O que se faz</dt><dd><ul className="roda-fazer">{festa.fazer.map(item => <li key={item}>{item}</li>)}</ul></dd></div>
          <div><dt>{hemisferio === 'south' ? 'No Brasil' : 'Na data do Norte'}</dt><dd>{hemisferio === 'south' ? festa.sul : festa.norte}</dd></div>
          <div><dt>De onde vem</dt><dd>{festa.origem}</dd></div>
          <div><dt>Observe em você</dt><dd>{festa.observe}</dd></div>
          {festa.cuidado && <div><dt>Cuidado</dt><dd>{festa.cuidado}</dd></div>}
        </dl>
        <div className="liceu-acoes liceu-acoes-centro">
          <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setUsar(festa)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button>
          <Link className="ds-botao" data-tipo="secundario" to={doRitual(festa.modelo)}>Fazer o ritual</Link>
          <Celebrei id={id} />
        </div>
      </article>; })}</div>
    </section>

    <section className="ds-moldura roda-luas" aria-labelledby="roda-esbas">
      <h2 id="roda-esbas" className="ds-titulo-ornado">Os esbás, noites de Lua</h2>
      <p>{TEXTOS_DA_RODA.esbas}</p>
      {ESBAS.map(esba => { const proximas = luas.filter(lua => lua.chave.startsWith(esba.id)).slice(0, 2); return <article key={esba.id}>
        <header><LuaMini volta={esba.id === 'cheia' ? 180 : 0} sul={hemisferio === 'south'} /><div><h3>{esba.nome}</h3><p>{esba.tema}</p><small>{proximas.map((lua, i) => i ? `depois, ${porExtenso(lua.dia)}` : `${porExtenso(lua.dia)}, ${distancia(hoje, lua.dia)}`).join('; ')}</small></div></header>
        <p>{esba.marca}</p>
        <ul className="roda-fazer">{esba.fazer.map(item => <li key={item}>{item}</li>)}</ul>
        <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Usar na minha vida: ${esba.nome}`} onClick={() => setUsar(esba)}><Sparkles size={16} aria-hidden="true" />Usar na minha vida</button><Link className="ds-elo" to={doRitual(esba.modelo)} aria-label={`Fazer o ritual: ${esba.nome}`}>Fazer o ritual</Link><Celebrei id={esba.id} /></div>
      </article>; })}
    </section>

    <section className="ds-moldura" aria-labelledby="roda-lembrar">
      <h2 id="roda-lembrar" className="ds-titulo-ornado">Na sua aba Hoje</h2>
      <p>{roda ? 'As próximas festas que você observa aparecem na aba Hoje do Altar.' : 'Escolha sabás, esbás ou os dois, e as próximas festas aparecem na aba Hoje do Altar.'}</p>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAjustar(true)}>{roda ? 'Ajustar o que observo' : 'Escolher o que observar'}</button></div>
    </section>

    <section className="ds-moldura" aria-labelledby="roda-saber">
      <h2 id="roda-saber" className="ds-titulo-ornado">Bom saber</h2>
      <dl>{TEXTOS_DA_RODA.comoLer.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}</dl>
      <details className="altar-grupo"><summary>Fontes <small>{TEXTOS_DA_RODA.fontes.length}</small></summary><p className="compendio-fontes">{TEXTOS_DA_RODA.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p></details>
      <p className="liceu-nota">{TEXTOS_DA_RODA.deOnde}</p>
      <nav className="compendio-ligacoes" aria-label="No Compêndio"><Link className="ds-elo" to="/altar?compendio=wicca">Wicca</Link><Link className="ds-elo" to="/altar?compendio=druidismo-moderno">Druidismo moderno</Link><Link className="ds-elo" to="/altar?compendio=bruxaria-lunar">Bruxaria lunar</Link></nav>
    </section>
    {usar && <UsarNaVida cena={usar} aoFechar={() => setUsar(null)} />}
    {ajustar && <FolhaDaRoda roda={roda} hoje={hoje} aoFechar={() => { setAjustar(false); const nova = rodaDe(useAppStore.getState().altarItens); if (nova) setHemisferio(nova.hemisferio); }} />}
  </div>;
}
