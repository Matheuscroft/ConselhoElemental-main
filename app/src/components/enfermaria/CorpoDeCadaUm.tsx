/**
 * Enfermaria, fase 3 (ADR-020): o corpo de cada um. Parte ausente, prótese e órgão retirado são estados do corpo, e não
 * problemas: o app não pergunta o motivo e nada disto paga.
 */
import { useState } from 'react';
import { membroDe, nomeDoLocal, orgaoRetirado, orgaosDaParte, type Local, type OrgaoId } from '@/lib/enfermaria/corpo';
import { ausenciaDe, ausencias, faltaDepoisDe, nomeDaAusencia, parteDoCorpo, resumoDoCorpo, type ComoAparece } from '@/lib/enfermaria/corpo-de-cada-um';
import { useAppStore } from '@/stores/appStore';
import { useAbrirJanela, useEnfermaria } from './comum';
import { Escolha } from './Pecas';
import { CampoDeMes } from '@/components/ui/CampoDeMes';

const mes = (desde: string) => desde.length === 7 ? `${desde.slice(5, 7)}/${desde.slice(0, 4)}` : desde;
const COMO: ReadonlyArray<{ id: 'tem' | ComoAparece; nome: string }> = [
  { id: 'tem', nome: 'Tenho' }, { id: 'sem', nome: 'Não tenho' }, { id: 'protese', nome: 'Uso prótese' },
];

/** Na folha da parte: o que o corpo tem de diferente aqui, e o caminho para mudar. */
export function CorpoNaParte({ local }: { local: Local }) {
  const { itens } = useEnfermaria(), abrir = useAbrirJanela();
  const mapa = ausencias(itens), aqui = ausenciaDe(mapa, local), depois = faltaDepoisDe(mapa, local);
  const registro = parteDoCorpo(itens, local), orgaos = orgaosDaParte(local.parte);
  const podeFaltar = Boolean(membroDe(local.parte) && local.lado);
  if (!podeFaltar && !orgaos.length) return null;
  const linhas = [
    aqui && `${nomeDaAusencia(aqui)}: ${aqui.como === 'protese' ? 'com prótese' : 'ausente'}${aqui.desde ? `, desde ${mes(aqui.desde)}` : ''}.`,
    depois && `Depois daqui: ${nomeDaAusencia(depois).toLowerCase()}, ${depois.como === 'protese' ? 'com prótese' : 'ausente'}. Coto e dor fantasma se registram como problema aqui.`,
    ...(registro?.orgaos ?? []).map(o => `${orgaoRetirado(o.id)}${o.desde ? ` em ${mes(o.desde)}` : ''}.`),
  ].filter(Boolean) as string[];
  const alvo = aqui?.comeca ?? depois?.comeca ?? local;
  return <section aria-labelledby="enf-seu-corpo" className="enf-seu-corpo">
    <h3 id="enf-seu-corpo">Seu corpo aqui</h3>
    {linhas.map(linha => <p key={linha} className="enf-nota">{linha}</p>)}
    <button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'corpo', local: alvo })}>
      {linhas.length ? 'Mudar' : podeFaltar ? 'Parte ausente ou prótese' : 'Órgão retirado'}
    </button>
    {depois && !aqui && <button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'corpo', local })}>Marcar a partir daqui</button>}
  </section>;
}

/** O formulário de uma parte: tem, não tem ou usa prótese (nos membros), os órgãos retirados e uma nota. */
export function FormDoCorpo({ local, aoSalvar }: { local: Local; aoSalvar: () => void }) {
  const { itens, hoje } = useEnfermaria();
  const [antigo] = useState(() => parteDoCorpo(itens, local));
  const podeFaltar = Boolean(membroDe(local.parte) && local.lado), orgaos = orgaosDaParte(local.parte);
  const [como, setComo] = useState<'tem' | ComoAparece>(antigo?.ausente ?? 'tem');
  const [desde, setDesde] = useState(antigo?.desde ?? '');
  const [retirados, setRetirados] = useState<Array<{ id: OrgaoId; desde?: string }>>(antigo?.orgaos ?? []);
  const [nota, setNota] = useState(antigo?.nota ?? '');
  const salvar = () => {
    useAppStore.getState().guardarParteDoCorpo(local, { ausente: como === 'tem' ? undefined : como, desde: desde || undefined, orgaos: retirados, nota });
    aoSalvar();
  };
  const alternar = (id: OrgaoId) => setRetirados(retirados.some(o => o.id === id) ? retirados.filter(o => o.id !== id) : [...retirados, { id }]);
  return <form className="enf-form" onSubmit={e => { e.preventDefault(); salvar(); }}>
    <p className="enf-nota">Cada corpo é de um jeito. O app não pergunta o motivo, e nada disto vira ponto.</p>
    {podeFaltar && <>
      <Escolha legenda={nomeDoLocal(local)} marcadas={[como]} opcoes={COMO.map(c => ({ id: c.id, nome: c.nome }))} aoAlternar={id => setComo(id as typeof como)} />
      {como !== 'tem' && <p className="enf-nota">Vale para {nomeDaAusencia({ comeca: local }).toLowerCase()}. {como === 'sem' ? 'O boneco deixa de desenhar essa parte.' : 'O boneco mostra a prótese.'}</p>}
      {como !== 'tem' && <label className="ds-campo"><span>Desde (mês e ano, se quiser)</span><CampoDeMes rotulo="Desde (mês e ano, se quiser)" max={hoje.slice(0, 7)} value={desde.length === 7 ? desde : ''} onChange={setDesde} /></label>}
    </>}
    {orgaos.length > 0 && <Escolha legenda="Órgãos retirados" varias marcadas={retirados.map(o => o.id)} opcoes={orgaos.map(o => ({ id: o.id, nome: o.nome }))} aoAlternar={id => alternar(id as OrgaoId)} />}
    {retirados.map(o => <label key={o.id} className="ds-campo"><span>{orgaos.find(x => x.id === o.id)?.nome}: quando (se quiser)</span>
      <CampoDeMes rotulo={`${orgaos.find(x => x.id === o.id)?.nome ?? 'Órgão'}: quando`} max={hoje.slice(0, 7)} value={o.desde?.length === 7 ? o.desde : ''} onChange={valor => setRetirados(retirados.map(x => x.id === o.id ? { ...x, desde: valor || undefined } : x))} />
    </label>)}
    <label className="ds-campo"><span>Anotação (opcional)</span><textarea rows={2} maxLength={1000} value={nota} placeholder="Ex.: tipo de prótese, cuidados com o coto" onChange={e => setNota(e.target.value)} /></label>
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
  </form>;
}

/** Abaixo do boneco: as partes ausentes, as próteses e os órgãos retirados. */
export function SeuCorpo() {
  const { itens } = useEnfermaria(), abrir = useAbrirJanela();
  const linhas = resumoDoCorpo(itens);
  if (!linhas.length) return null;
  return <section className="ds-moldura enf-secao" aria-labelledby="enf-corpo-lista">
    <h2 id="enf-corpo-lista" className="ds-titulo-ornado">Seu corpo</h2>
    <ul className="enf-lista">{linhas.map(l => <li key={l.id}><button type="button" className="enf-item" onClick={() => abrir({ tipo: 'corpo', local: l.local })}>
      <span>{l.texto}{l.desde && <small>{mes(l.desde)}</small>}</span>
    </button></li>)}</ul>
  </section>;
}
