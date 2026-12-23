/**
 * Aparelho e planos na Boca (ADR-027, fase 2): o que a pessoa usa, o que pretende fazer e em que etapa está. Só registro: quem
 * paga é o "Fui" da ida, e o dente só muda quando a pessoa confirma.
 */
import { BellRing, CalendarPlus, Pencil, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { CampoDeMes } from '@/components/ui/CampoDeMes';
import {
  APARELHOS, ARCADAS_DO_APARELHO, ETAPAS_MAX, PLANOS, SITUACOES_DO_PLANO, andamentoDoPlano, aparelhosEmOrdem, conferirAparelho, conferirPlano, detalheDoAparelho, etapasDoPlano, faseDoAparelho,
  nomeDaSituacaoDoPlano, nomeDoAparelho, nomeDoPlano, ondeDoPlano, perguntaDoFim, planoPareceFeito, planoPedeDente, planosEmAberto, planosFechados, roteiroDe, type EtapaLida, type FaseDoAparelho,
} from '@/lib/enfermaria/planos';
import { quando } from '@/lib/enfermaria/regras';
import { cuidadosPara } from '@/lib/enfermaria/rotina-da-boca';
import {
  aparelhosDe, planoAberto, planosDe,
  type Aparelho, type ArcadaDoAparelho, type EtapaDoPlano, type Plano, type SituacaoDoPlano, type TipoDeAparelho, type TipoDePlano,
} from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';
import { EscolherDentes } from './Dentes';
import { Erro, Escolha, Secao } from './Pecas';
import { useAbrirJanela, useEnfermaria } from './comum';

const loja = () => useAppStore.getState();
const mensagem = (erro: unknown) => erro instanceof Error ? erro.message : 'Não deu para guardar.';
const mes = (valor?: string) => valor && valor.length >= 7 ? valor.slice(0, 7) : '';

// ---------- Aparelho ----------

function LinhaDoAparelho({ aparelho }: { aparelho: Aparelho }) {
  const abrir = useAbrirJanela(), emUso = faseDoAparelho(aparelho) === 'em_uso';
  const temLembrete = aparelho.aparelho === 'alinhador' || cuidadosPara([aparelho.aparelho]).some(c => c.com);
  return <li>
    <button type="button" className="enf-item" onClick={() => abrir({ tipo: 'aparelho', id: aparelho.id })}><span><strong>{nomeDoAparelho(aparelho)}</strong><small>{detalheDoAparelho(aparelho)}</small></span></button>
    {emUso && <div className="boca-acoes">
      <button type="button" className="ds-botao enf-curto" data-tipo="secundario" onClick={() => abrir({ tipo: 'atendimento', especialidade: 'odontologia', tipoDeAtendimento: 'consulta', todoMes: true })}><CalendarPlus size={16} aria-hidden="true" />Manutenção</button>
      {temLembrete && <button type="button" className="ds-botao enf-curto" data-tipo="secundario" onClick={() => abrir({ tipo: 'rotina-da-boca' })}><BellRing size={16} aria-hidden="true" />Lembretes</button>}
    </div>}
  </li>;
}

export function SecaoDoAparelho() {
  const { itens } = useEnfermaria(), abrir = useAbrirJanela(), todos = aparelhosEmOrdem(itens);
  const atuais = todos.filter(a => faseDoAparelho(a) !== 'terminou'), antigos = todos.filter(a => faseDoAparelho(a) === 'terminou');
  return <Secao titulo="Aparelho" acao="Anotar aparelho" aoAgir={() => abrir({ tipo: 'aparelho' })} vazio={!todos.length && 'Fixo, alinhador, contenção ou placa noturna: anote o que você usa, já usou ou pretende pôr.'}>
    {atuais.length > 0 && <ul className="enf-lista">{atuais.map(a => <LinhaDoAparelho key={a.id} aparelho={a} />)}</ul>}
    {antigos.length > 0 && <details className="boca-lista"><summary>Já usei ({antigos.length})</summary><ul className="enf-lista">{antigos.map(a => <LinhaDoAparelho key={a.id} aparelho={a} />)}</ul></details>}
  </Secao>;
}

type SituacaoDoAparelho = 'em_uso' | 'pensando' | 'indicado' | 'terminou';
const SITUACOES_DO_APARELHO: ReadonlyArray<{ id: SituacaoDoAparelho; nome: string }> = [
  { id: 'em_uso', nome: 'Uso hoje' }, { id: 'pensando', nome: 'Pretendo pôr' }, { id: 'indicado', nome: 'O dentista indicou' }, { id: 'terminou', nome: 'Já terminei' },
];
const FASE: Record<SituacaoDoAparelho, FaseDoAparelho> = { em_uso: 'em_uso', pensando: 'planejado', indicado: 'planejado', terminou: 'terminou' };

export function FormDoAparelho({ id, aoSalvar }: { id?: string; aoSalvar: () => void }) {
  const { itens, hoje } = useEnfermaria(), abrir = useAbrirJanela(), [antigo] = useState(() => aparelhosDe(itens).find(a => a.id === id));
  const [tipo, setTipo] = useState<TipoDeAparelho>(antigo?.aparelho ?? 'fixo'), [arcada, setArcada] = useState<ArcadaDoAparelho>(antigo?.arcada ?? 'ambas');
  const [situacao, setSituacao] = useState<SituacaoDoAparelho>(!antigo ? 'em_uso' : antigo.pretende ?? (antigo.ate ? 'terminou' : 'em_uso'));
  const [desde, setDesde] = useState(mes(antigo?.desde)), [previsao, setPrevisao] = useState(mes(antigo?.previsao)), [ate, setAte] = useState(mes(antigo?.ate)), [nota, setNota] = useState(antigo?.nota ?? ''), [erro, setErro] = useState('');
  const fase = FASE[situacao], esteMes = hoje.slice(0, 7), estavaEmUso = Boolean(antigo && faseDoAparelho(antigo) === 'em_uso');
  const salvar = () => {
    if (fase === 'terminou' && !ate) return setErro('Escolha quando terminou.');
    const novo: Aparelho = {
      id: antigo?.id ?? `aparelho:${crypto.randomUUID()}`, kind: 'parte', parte: 'boca-dentes', aparelho: tipo, arcada, pretende: situacao === 'pensando' || situacao === 'indicado' ? situacao : undefined,
      desde: fase === 'planejado' ? undefined : desde || undefined, previsao: fase === 'em_uso' ? previsao || undefined : undefined, ate: fase === 'terminou' ? ate : undefined, nota,
    };
    const problema = conferirAparelho(novo, hoje);
    if (problema) return setErro(problema);
    try { loja().guardarAparelho(novo); } catch (e) { return setErro(mensagem(e)); }
    aoSalvar();
  };
  const mudar = <T,>(guardar: (valor: T) => void) => (valor: T) => { guardar(valor); setErro(''); };
  return <form className="enf-form" onSubmit={e => { e.preventDefault(); salvar(); }}>
    <Escolha legenda="Qual é" marcadas={[tipo]} opcoes={[...APARELHOS]} aoAlternar={valor => setTipo(valor as TipoDeAparelho)} />
    <p className="enf-nota">{APARELHOS.find(a => a.id === tipo)!.explica}</p>
    <Escolha legenda="Como está" marcadas={[situacao]} opcoes={[...SITUACOES_DO_APARELHO]} aoAlternar={valor => { setSituacao(valor as SituacaoDoAparelho); setErro(''); }} />
    <Escolha legenda="Onde" marcadas={[arcada]} opcoes={[...ARCADAS_DO_APARELHO]} aoAlternar={valor => setArcada(valor as ArcadaDoAparelho)} />
    {fase !== 'planejado' && <div className="enf-duas">
      <label className="ds-campo"><span>Desde</span><CampoDeMes rotulo="Desde quando (se lembrar)" max={esteMes} vazio="Não sei" value={desde} onChange={mudar(setDesde)} /></label>
      {fase === 'em_uso' ? <label className="ds-campo"><span>Previsão do fim</span><CampoDeMes rotulo="Previsão do fim (se houver)" min={esteMes} vazio="Sem previsão" value={previsao} onChange={mudar(setPrevisao)} /></label>
        : <label className="ds-campo"><span>Terminou em</span><CampoDeMes rotulo="Terminou em" max={esteMes} value={ate} onChange={mudar(setAte)} /></label>}
    </div>}
    <label className="ds-campo"><span>Anotação (opcional)</span><textarea rows={2} maxLength={1000} value={nota} placeholder="Ex.: usar 22 horas por dia" onChange={e => setNota(e.target.value)} /></label>
    {estavaEmUso && fase !== 'em_uso' && <p className="enf-nota">Os lembretes deste aparelho param. O que você já marcou fica.</p>}
    <p className="enf-nota" data-pontos>Fica só de registro: não vale pontos.</p>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    {antigo && <button type="button" className="ds-elo" onClick={() => abrir({
      tipo: 'confirmar', titulo: `Apagar ${nomeDoAparelho(antigo).toLowerCase()}?`, rotulo: 'Apagar', texto: 'Ele sai do mapa e do histórico, e os lembretes dele param. Se só terminou, escolha “Já terminei”.',
      aoConfirmar: () => loja().apagarAparelho(antigo.id),
    })}>Apagar aparelho</button>}
  </form>;
}

// ---------- Planos ----------

export function LinhaDoPlano({ plano }: { plano: Plano }) {
  const estado = useEnfermaria(), abrir = useAbrirJanela(), andamento = planoAberto(plano) ? andamentoDoPlano(etapasDoPlano(estado, plano)) : '';
  return <li><button type="button" className="enf-item" onClick={() => abrir({ tipo: 'plano', id: plano.id })}>
    <span><strong>{nomeDoPlano(plano)}</strong><small>{ondeDoPlano(plano)}</small>{andamento && <small>{andamento}</small>}{planoPareceFeito(estado, plano) && <small className="enf-quando">Já terminou?</small>}</span>
    <em>{nomeDaSituacaoDoPlano(plano.situacao)}</em>
  </button></li>;
}

export function SecaoDosPlanos() {
  const { itens } = useEnfermaria(), abrir = useAbrirJanela(), abertos = planosEmAberto(itens), fechados = planosFechados(itens);
  return <Secao titulo="Planos" acao="Novo plano" aoAgir={() => abrir({ tipo: 'plano-editar' })} vazio={!abertos.length && !fechados.length && 'Implante, canal, siso para tirar: anote o que pretende fazer e acompanhe por etapas.'}>
    {abertos.length > 0 && <ul className="enf-lista">{abertos.map(p => <LinhaDoPlano key={p.id} plano={p} />)}</ul>}
    {fechados.length > 0 && <details className="boca-lista"><summary>Encerrados ({fechados.length})</summary><ul className="enf-lista">{fechados.map(p => <LinhaDoPlano key={p.id} plano={p} />)}</ul></details>}
  </Secao>;
}

function Etapa({ plano, etapa }: { plano: Plano; etapa: EtapaLida }) {
  const { hoje } = useEnfermaria(), abrir = useAbrirJanela(), { ida, situacaoDaIda, pronta } = etapa, aberto = planoAberto(plano);
  // Quem diz que a etapa aconteceu é a ida, quando há uma: desmarcar é mudar a resposta dela.
  const daIda = situacaoDaIda === 'aconteceu' && !etapa.feita, caiu = situacaoDaIda === 'nao_fui' || situacaoDaIda === 'cancelado';
  const mudar = (mudanca: Partial<Pick<EtapaDoPlano, 'feita' | 'previsao'>>) => loja().mudarEtapaDoPlano(plano.id, etapa.id, mudanca);
  const marcar = () => abrir({ tipo: 'atendimento', especialidade: 'odontologia', tipoDeAtendimento: etapa.como === 'cirurgia' ? 'procedimento' : 'consulta', dentes: plano.dentes, etapa: { planoId: plano.id, etapaId: etapa.id } });
  return <li className="boca-etapa" data-pronta={pronta || undefined}>
    <label className="enf-marcar"><input type="checkbox" checked={pronta} disabled={!aberto || daIda} onChange={e => mudar({ feita: e.target.checked ? true : undefined })} /><span>{etapa.nome}</span></label>
    {ida ? <button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'atendimento', id: ida.id })}>{situacaoDaIda === 'aconteceu' ? 'Fui' : caiu ? 'Não aconteceu' : ida.dia ? 'Marcada' : 'A marcar'}{ida.dia ? `: ${quando(ida.dia, hoje)}` : ''}</button> : null}
    {aberto && !pronta && etapa.como !== 'espera' && (!ida || caiu) && <button type="button" className="ds-botao enf-curto" data-tipo="secundario" aria-label={`Marcar o dia: ${etapa.nome}`} onClick={marcar}>Marcar</button>}
    {aberto && !pronta && etapa.como === 'espera' && <div className="boca-previsao"><CampoDeMes rotulo={`Previsão: ${etapa.nome}`} min={hoje.slice(0, 7)} vazio="Previsão" value={etapa.previsao ?? ''} onChange={valor => mudar({ previsao: valor || undefined })} /></div>}
  </li>;
}

/** A folha de um plano: a situação, as etapas com as idas de cada uma e o fim. */
export function FolhaDoPlano({ id }: { id: string }) {
  const estado = useEnfermaria(), abrir = useAbrirJanela(), plano = planosDe(estado.itens).find(p => p.id === id);
  if (!plano) return <p className="enf-nota">Este plano não está mais aqui.</p>;
  const etapas = etapasDoPlano(estado, plano), aberto = planoAberto(plano), abertas = SITUACOES_DO_PLANO.filter(planoAbertoNaLista);
  const mudar = (situacao: SituacaoDoPlano) => loja().mudarSituacaoDoPlano(id, situacao);
  return <div className="enf-form">
    <p className="enf-nota">{ondeDoPlano(plano)}{!aberto && plano.fechadoEm ? ` · ${nomeDaSituacaoDoPlano(plano.situacao).toLowerCase()}, ${quando(plano.fechadoEm, estado.hoje)}` : ''}</p>
    {planoPareceFeito(estado, plano) && <section className="boca-fim" aria-label={perguntaDoFim(plano)}><FimDoPlano plano={plano} /></section>}
    {aberto && <Escolha legenda="Situação" marcadas={[plano.situacao]} opcoes={[...abertas]} aoAlternar={valor => mudar(valor as SituacaoDoPlano)} />}
    {etapas.length > 0 && <section aria-labelledby="boca-etapas"><h3 id="boca-etapas">Etapas</h3><ol className="boca-etapas">{etapas.map(e => <Etapa key={e.id} plano={plano} etapa={e} />)}</ol></section>}
    {plano.nota && <p className="enf-texto-livre">{plano.nota}</p>}
    {aberto ? <>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'plano-editar', id })}><Pencil size={16} aria-hidden="true" />{etapas.length ? 'Mudar o plano ou as etapas' : 'Mudar o plano'}</button>
      <div className="enf-duas">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => abrir({ tipo: 'plano-fim', id })}>Terminou</button>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => mudar('desisti')}>Desisti</button>
      </div>
    </> : <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => mudar('andamento')}>Retomar o plano</button>}
    <button type="button" className="ds-elo" onClick={() => abrir({
      tipo: 'confirmar', titulo: `Apagar o plano “${nomeDoPlano(plano)}”?`, rotulo: 'Apagar', texto: 'As etapas saem junto. As idas marcadas e o que já está anotado nos dentes ficam.', aoConfirmar: () => loja().apagarPlano(id),
    })}>Apagar plano</button>
  </div>;
}
const planoAbertoNaLista = (s: { id: SituacaoDoPlano }) => planoAberto({ situacao: s.id });

function FimDoPlano({ plano, aoSair }: { plano: Plano; aoSair?: () => void }) {
  const anota = planoPedeDente(plano.plano), concluir = (anotar: boolean) => { loja().concluirPlano(plano.id, anotar); aoSair?.(); };
  return <>
    <p><strong>{perguntaDoFim(plano)}</strong>{anota && <small>Se sim, entra no mapa dos dentes com o dia de hoje. Não vale pontos.</small>}</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={() => concluir(anota)}>{anota ? (plano.dentes?.length ?? 0) > 1 ? 'Sim, anotar nos dentes' : 'Sim, anotar no dente' : 'Sim, terminou'}</button>
    {anota && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => concluir(false)}>Só encerrar o plano</button>}
    {aoSair && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoSair}>Ainda não</button>}
  </>;
}
export function JanelaDoFim({ id, aoSair }: { id: string; aoSair: () => void }) {
  const { itens } = useEnfermaria(), plano = planosDe(itens).find(p => p.id === id);
  return plano ? <div className="enf-form"><FimDoPlano plano={plano} aoSair={aoSair} /></div> : <p className="enf-nota">Este plano não está mais aqui.</p>;
}

const novaEtapa = (etapa: Pick<EtapaDoPlano, 'nome' | 'como'>): EtapaDoPlano => ({ id: crypto.randomUUID(), ...etapa });
const doRoteiro = (tipo: TipoDePlano) => roteiroDe(tipo).map(novaEtapa);

export function FormDoPlano({ id, dentes: dentesPedidos }: { id?: string; dentes?: number[] }) {
  const { itens, hoje } = useEnfermaria(), abrir = useAbrirJanela(), [antigo] = useState(() => planosDe(itens).find(p => p.id === id));
  const [tipo, setTipo] = useState<TipoDePlano | undefined>(antigo?.plano), [nome, setNome] = useState(antigo?.nome ?? ''), [dentes, setDentes] = useState<number[]>(antigo?.dentes ?? dentesPedidos ?? []);
  const [situacao, setSituacao] = useState<SituacaoDoPlano>(antigo?.situacao ?? 'pensando'), [etapas, setEtapas] = useState<EtapaDoPlano[]>(antigo?.etapas ?? []), [mexeu, setMexeu] = useState(Boolean(antigo));
  const [nota, setNota] = useState(antigo?.nota ?? ''), [erro, setErro] = useState('');
  // Trocar o tipo troca o roteiro, até a pessoa mexer nele.
  const escolher = (novo: TipoDePlano) => { setTipo(novo); setErro(''); if (!mexeu) setEtapas(doRoteiro(novo)); };
  const mudarEtapas = (novas: EtapaDoPlano[]) => { setEtapas(novas); setMexeu(true); };
  const salvar = () => {
    if (!tipo) return setErro('Escolha o que você planeja.');
    const plano: Plano = { ...antigo, id: antigo?.id ?? `plano:${crypto.randomUUID()}`, kind: 'parte', parte: 'boca-dentes', plano: tipo, nome, dentes, situacao, etapas, nota, criadoEm: antigo?.criadoEm ?? hoje };
    const problema = conferirPlano(plano);
    if (problema) return setErro(problema);
    try { loja().guardarPlano(plano); } catch (e) { return setErro(mensagem(e)); }
    abrir({ tipo: 'plano', id: plano.id });
  };
  return <form className="enf-form" onSubmit={e => { e.preventDefault(); salvar(); }}>
    <Escolha legenda="O que você planeja" marcadas={tipo ? [tipo] : []} opcoes={PLANOS.map(p => ({ id: p.id, nome: p.nome }))} aoAlternar={valor => escolher(valor as TipoDePlano)} />
    {tipo && <p className="enf-nota">{PLANOS.find(p => p.id === tipo)!.explica}</p>}
    {tipo === 'outro' && <label className="ds-campo"><span>Nome do plano</span><input value={nome} maxLength={60} placeholder="Ex.: enxerto de gengiva" onChange={e => { setNome(e.target.value); setErro(''); }} /></label>}
    <EscolherDentes dentes={dentes} aoMudar={novos => { setDentes(novos); setErro(''); }} vazio={tipo && planoPedeDente(tipo) ? 'Em qual dente?' : 'Em qual dente? (vazio: boca toda)'} />
    <Escolha legenda="Situação" marcadas={[situacao]} opcoes={SITUACOES_DO_PLANO.filter(planoAbertoNaLista)} aoAlternar={valor => setSituacao(valor as SituacaoDoPlano)} />
    {tipo && <fieldset className="enf-escolha boca-roteiro"><legend>Etapas (se quiser)</legend>
      {etapas.length > 0 && !antigo && <p className="enf-nota">Um roteiro para poupar digitação. Quem diz as etapas é o seu dentista: tire, mude ou some.</p>}
      {etapas.length > 0 && <ol>{etapas.map((e, i) => <li key={e.id}>
        <div className="ds-campo"><input value={e.nome} maxLength={80} aria-label={`Etapa ${i + 1}`} onChange={ev => mudarEtapas(etapas.map(x => x.id === e.id ? { ...x, nome: ev.target.value } : x))} /></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" data-icone="" aria-label={`Tirar a etapa ${i + 1}`} onClick={() => mudarEtapas(etapas.filter(x => x.id !== e.id))}><X size={18} aria-hidden="true" /></button>
      </li>)}</ol>}
      {etapas.length < ETAPAS_MAX && <button type="button" className="ds-botao enf-curto" data-tipo="secundario" onClick={() => mudarEtapas([...etapas, novaEtapa({ nome: '' })])}><Plus size={16} aria-hidden="true" />Somar etapa</button>}
    </fieldset>}
    <label className="ds-campo"><span>Anotação (opcional)</span><textarea rows={2} maxLength={1000} value={nota} onChange={e => setNota(e.target.value)} /></label>
    <p className="enf-nota" data-pontos>Fica só de registro: não vale pontos. As idas ao dentista valem como sempre.</p>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
  </form>;
}
