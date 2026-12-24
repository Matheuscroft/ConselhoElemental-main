import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { Combinado, ParaLevarASessao } from '@/components/enfermaria/Caderno';
import { Janelas } from '@/components/enfermaria/Janelas';
import { Secao, useDetalhe } from '@/components/enfermaria/Pecas';
import { useAbrirJanela, useEnfermaria } from '@/components/enfermaria/comum';
import { proximos, quando, tituloDoAtendimento } from '@/lib/enfermaria/regras';
import { combinadoAtual, diaParaAnotar, diasDeSessao } from '@/lib/enfermaria/sessoes';
import { atendimentosDe, type Atendimento } from '@/lib/enfermaria/tipos';
import './enfermaria.css';

function Caderno({ atendimento: a }: { atendimento: Atendimento }) {
  const estado = useEnfermaria(), abrir = useAbrirJanela(), detalhe = useDetalhe(a);
  const proxima = proximos(estado, estado.hoje).find(c => c.atendimento.id === a.id), combinado = combinadoAtual(estado.registros, a.id), dias = diasDeSessao(estado, a.id);
  return <>
    <header className="ds-topo-guia"><h1>{tituloDoAtendimento(a)}</h1>
      {detalhe && <p>{detalhe}</p>}
      <p>{proxima ? `Próxima: ${quando(proxima.dia, estado.hoje, proxima.hora)}` : 'Sem próxima sessão na agenda.'}</p>
    </header>
    {combinado && <Combinado nota={combinado} />}
    <ParaLevarASessao atendimentoId={a.id} />
    <Secao titulo="Sessões" acao="Anotar uma sessão" aoAgir={() => abrir({ tipo: 'sessao', atendimentoId: a.id, dia: diaParaAnotar(estado, a.id, estado.hoje) })}
      vazio={!dias.length && 'Depois de cada sessão, anote o que ficou e o que combinaram. Os dias em que você foi aparecem aqui.'}>
      <ol className="enf-lista">{dias.map(({ dia, foi, nota }) => <li key={dia}><button type="button" className="enf-item" onClick={() => abrir({ tipo: 'sessao', atendimentoId: a.id, dia, diaFixo: true })}>
        <span><small className="enf-quando">{quando(dia, estado.hoje)}{foi ? ' · fui' : ''}</small>
          {nota?.ficou && <span className="enf-texto-livre">{nota.ficou}</span>}
          {nota?.combinado && <small className="enf-texto-livre">Combinado{nota.combinadoFeito ? ' (feito)' : ''}: {nota.combinado}</small>}
          {!nota && <small>Sem anotação. Toque para escrever.</small>}</span>
      </button></li>)}</ol>
    </Secao>
    <p className="enf-nota">Fica dentro da Enfermaria: não aparece nos Ciclos, no Temporal nem no resumo para o médico. Não vale pontos.</p>
  </>;
}

function Conteudo() {
  const { id = '' } = useParams(), { registros } = useEnfermaria(), atendimento = atendimentosDe(registros).find(a => a.id === id);
  return <div className="elemental-system enf">
    <nav aria-label="Navegação da Enfermaria"><Link className="ds-elo" to="/enfermaria?aba=agenda"><ArrowLeft size={16} aria-hidden="true" />Agenda da Enfermaria</Link></nav>
    {atendimento ? <Caderno key={atendimento.id} atendimento={atendimento} /> : <p className="enf-nota enf-vazio">Este atendimento não está mais aqui.</p>}
  </div>;
}

/** O caderno das sessões de um cuidado que se repete. O endereço leva só o id. */
export function EnfermariaSessoes() {
  return <AppLayout><Janelas><Conteudo /></Janelas></AppLayout>;
}

export default EnfermariaSessoes;
