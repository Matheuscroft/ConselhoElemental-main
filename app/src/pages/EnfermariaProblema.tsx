import { useMemo } from 'react';
import { ArrowLeft, Pencil } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { Janelas } from '@/components/enfermaria/Janelas';
import { ReceitasDoProblema, TratamentoDoProblema } from '@/components/enfermaria/Papeis';
import { CorpoDoProblema } from '@/components/enfermaria/Boneco';
import { Escolha, ItemDeAtendimento, Secao, opcoesDeSituacao } from '@/components/enfermaria/Pecas';
import { ausencias } from '@/lib/enfermaria/corpo-de-cada-um';
import { useAbrirJanela, useEnfermaria } from '@/components/enfermaria/comum';
import { especialidade, nomeDaEstrutura, nomeDoLocal, quemCuida } from '@/lib/enfermaria/corpo';
import { dentesPorExtenso } from '@/lib/enfermaria/dentes';
import { linhaDoTempo } from '@/lib/enfermaria/resumo';
import { cicloDoAtendimento, proximoDiaDoCiclo, quando, situacaoDe } from '@/lib/enfermaria/regras';
import { atendimentosDe, notasDe, problemasDe, profissionaisDe, type SituacaoDoProblema } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';
import './enfermaria.css';

const mes = (desde: string) => desde.length === 7 ? `${desde.slice(5, 7)}/${desde.slice(0, 4)}` : desde;

function Conteudo() {
  const { id = '' } = useParams(), estado = useEnfermaria(), abrir = useAbrirJanela(), ausentes = useMemo(() => ausencias(estado.itens), [estado.itens]);
  const problema = problemasDe(estado.itens).find(p => p.id === id);
  if (!problema) return <div className="elemental-system enf">
    <nav aria-label="Navegação da Enfermaria"><Link className="ds-elo" to="/enfermaria"><ArrowLeft size={16} aria-hidden="true" />Voltar à Enfermaria</Link></nav>
    <p className="enf-nota enf-vazio">Este problema não está mais aqui.</p>
  </div>;
  const ligados = atendimentosDe(estado.registros).filter(a => a.problemas.includes(id));
  const notas = notasDe(estado.registros).filter(n => n.problemaId === id).sort((a, b) => b.dia.localeCompare(a.dia));
  const quem = profissionaisDe(estado.itens).find(p => p.id === problema.profissionalId);
  const diaDe = (a: (typeof ligados)[number]) => {
    if (!a.repete) return a.dia;
    const ciclo = cicloDoAtendimento(estado.habits, a.id);
    return ciclo ? proximoDiaDoCiclo(ciclo, estado.hoje) : undefined;
  };
  const linha = linhaDoTempo(estado, id);
  const mudar = (situacao: SituacaoDoProblema) => useAppStore.getState().guardarItemDaEnfermaria({ ...problema, situacao });
  return <div className="elemental-system enf">
    <nav aria-label="Navegação da Enfermaria"><Link className="ds-elo" to="/enfermaria"><ArrowLeft size={16} aria-hidden="true" />Enfermaria</Link></nav>
    <header className="ds-topo-guia">
      <h1>{problema.nome}</h1>
        <p>{[nomeDoLocal(problema.local) + (problema.estrutura && problema.estrutura !== 'nao_sei' ? `, ${nomeDaEstrutura(problema.estrutura)!.toLowerCase()}` : ''), dentesPorExtenso(problema.dentes ?? []), ...problema.afeta.map(a => `afeta ${nomeDoLocal(a).toLowerCase()}`)].filter(Boolean).join(' · ')}</p>
        <p>{[problema.desde && `desde ${mes(problema.desde)}`, especialidade(problema.especialidade)?.nome, quem?.nome].filter(Boolean).join(' · ')}</p>
    </header>
    <section className="ds-moldura enf-secao enf-como-esta" aria-label="Como está">
      <CorpoDoProblema problema={problema} ausentes={ausentes} />
      <Escolha legenda="Situação" marcadas={[problema.situacao]} opcoes={opcoesDeSituacao()} aoAlternar={id => mudar(id as SituacaoDoProblema)} />
      <button type="button" className="ds-botao enf-somar" data-tipo="secundario" onClick={() => abrir({ tipo: 'problema', id })}><Pencil size={16} aria-hidden="true" />Editar</button>
    </section>
    <Secao titulo="Atendimentos" acao="Marcar atendimento" aoAgir={() => abrir({ tipo: 'atendimento', problemaId: id, especialidade: problema.especialidade, profissionalId: problema.profissionalId })}
      vazio={!ligados.length && `Nenhum ainda. Quem costuma cuidar: ${quemCuida(problema.local.parte).slice(0, 3).map(e => e.nome).join(', ')}.`}>
      <ul className="enf-lista">{ligados.map(a => <ItemDeAtendimento key={a.id} atendimento={a} dia={diaDe(a)} hora={a.hora} situacao={a.repete ? undefined : situacaoDe(estado, a)} />)}</ul>
    </Secao>
    <TratamentoDoProblema problemaId={id} />
    <ReceitasDoProblema problemaId={id} />
    <Secao titulo="Anotações" acao="Anotar" aoAgir={() => abrir({ tipo: 'nota', problemaId: id })} vazio={!notas.length && 'Como está, o que piorou, o que ajudou: uma linha por dia já basta.'}>
      <ol className="enf-lista">{notas.map(n => <li key={n.id}><button type="button" className="enf-item" onClick={() => abrir({ tipo: 'nota', problemaId: id, id: n.id })}>
        <span><small>{quando(n.dia, estado.hoje)}</small><span className="enf-texto-livre">{n.texto}</span></span>
      </button></li>)}</ol>
    </Secao>
    {linha.length > 1 && <details className="ds-moldura enf-secao">
      <summary>Linha do tempo ({linha.length})</summary>
      <ol className="enf-linha-do-tempo">{linha.map((ponto, i) => <li key={`${ponto.tipo}:${ponto.abre?.id ?? ''}:${i}`} data-tipo={ponto.tipo}>
        <small>{ponto.dia.length === 10 ? quando(ponto.dia, estado.hoje) : mes(ponto.dia)}</small>
        {ponto.abre ? <button type="button" className="ds-elo" onClick={() => abrir(ponto.abre!.tipo === 'nota' ? { tipo: 'nota', id: ponto.abre!.id, problemaId: id } : { tipo: ponto.abre!.tipo, id: ponto.abre!.id })}>{ponto.texto}</button> : <span>{ponto.texto}</span>}
      </li>)}</ol>
    </details>}
  </div>;
}

/** Um problema, com os atendimentos e as anotações dele. O endereço leva só o id. */
export function EnfermariaProblema() {
  return <AppLayout><Janelas><Conteudo /></Janelas></AppLayout>;
}

export default EnfermariaProblema;
