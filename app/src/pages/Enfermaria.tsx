import { ArrowLeft, CalendarPlus, ChevronRight, HeartPulse, UserRound } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { Abas } from '@/components/ui/Abas';
import { Boneco } from '@/components/enfermaria/Boneco';
import { SeuCorpo } from '@/components/enfermaria/CorpoDeCadaUm';
import { Aviso, LinhaDeProblema, ListaAMarcar, Perguntas, useLiberado } from '@/components/enfermaria/Entrada';
import { Janelas } from '@/components/enfermaria/Janelas';
import { Papeis } from '@/components/enfermaria/Papeis';
import { LuzDaManha } from '@/components/enfermaria/LuzDaManha';
import { PortaDoCiclo } from '@/components/enfermaria/CicloMenstrual';
import { PortaDosVicios } from '@/components/enfermaria/PortaDosVicios';
import { Cadernos } from '@/components/enfermaria/Caderno';
import { Convite, ItemDeAtendimento, Secao } from '@/components/enfermaria/Pecas';
import { useAbrirJanela, useEnfermaria } from '@/components/enfermaria/comum';
import { especialidade } from '@/lib/enfermaria/corpo';
import { ausencias } from '@/lib/enfermaria/corpo-de-cada-um';
import { aMarcar, aMarcarPerto, emAberto, historico, proximos, quando, tituloDoAtendimento } from '@/lib/enfermaria/regras';
import { problemasDe, profissionaisDe } from '@/lib/enfermaria/tipos';
import './enfermaria.css';

const ABAS = [{ id: 'corpo', nome: 'Corpo' }, { id: 'agenda', nome: 'Agenda' }, { id: 'papeis', nome: 'Papéis' }];

function Corpo() {
  const estado = useEnfermaria(), abrir = useAbrirJanela();
  const problemas = useMemo(() => problemasDe(estado.itens), [estado.itens]), ausentes = useMemo(() => ausencias(estado.itens), [estado.itens]), abertos = emAberto(problemas), resolvidos = problemas.filter(p => p.situacao === 'resolvido');
  const retornos = aMarcarPerto(estado, estado.hoje), marcados = proximos(estado, estado.hoje), proximo = marcados[0];
  const idaDe = (id: string) => { const c = marcados.find(m => m.atendimento.problemas.includes(id)); return c && `${tituloDoAtendimento(c.atendimento)}: ${quando(c.dia, estado.hoje, c.hora)}`; };
  return <>
    <Perguntas />
    <Boneco problemas={problemas} ausentes={ausentes} aoAbrir={local => abrir({ tipo: 'parte', local })} aoRegistrar={local => abrir({ tipo: 'problema', local })} />
    {(proximo || retornos.length > 0) && <section className="ds-moldura enf-secao"><h2 className="ds-titulo-ornado">A seguir</h2>
      {proximo && <ul className="enf-lista"><ItemDeAtendimento atendimento={proximo.atendimento} dia={proximo.dia} hora={proximo.hora} /></ul>}
      {retornos.length > 0 && <ListaAMarcar lista={retornos} />}
    </section>}
    {abertos.length ? <Secao titulo="Em aberto" acao="Novo problema" aoAgir={() => abrir({ tipo: 'problema' })}>
      <ul className="enf-lista">{abertos.map(p => <LinhaDeProblema key={p.id} problema={p} ida={idaDe(p.id)} />)}</ul>
    </Secao> : <Convite icone={<HeartPulse size={22} />} texto="Nada em aberto. Toque numa parte do corpo para registrar uma dor, uma lesão ou algo em tratamento." acao="Novo problema" aoAgir={() => abrir({ tipo: 'problema' })} />}
    <Link className="ds-moldura enf-boca-porta" to="/enfermaria/boca"><span><strong>Boca</strong><small>Dente por dente, escovação e dentista</small></span><ChevronRight size={20} aria-hidden="true" /></Link>
    <SeuCorpo />
    <LuzDaManha />
    <PortaDoCiclo />
    <PortaDosVicios />
    {resolvidos.length > 0 && <details className="ds-moldura enf-secao"><summary>Resolvidos ({resolvidos.length})</summary>
      <ul className="enf-lista">{resolvidos.map(p => <LinhaDeProblema key={p.id} problema={p} />)}</ul>
    </details>}
  </>;
}

function Agenda() {
  const estado = useEnfermaria(), abrir = useAbrirJanela();
  const vem = proximos(estado, estado.hoje), marcar = aMarcar(estado, estado.hoje), passado = historico(estado, estado.hoje);
  const profissionais = profissionaisDe(estado.itens);
  return <>
    {vem.length > 0 && <button type="button" className="ds-botao enf-principal" data-tipo="primario" onClick={() => abrir({ tipo: 'atendimento' })}>Marcar atendimento</button>}
    <Perguntas />
    {vem.length ? <section className="ds-moldura enf-secao">
      <h2 className="ds-titulo-ornado">Próximos</h2>
      <ul className="enf-lista">{vem.map(c => <ItemDeAtendimento key={c.atendimento.id} atendimento={c.atendimento} dia={c.dia} hora={c.hora} />)}</ul>
    </section> : <section className="ds-moldura enf-secao"><h2 className="ds-titulo-ornado">Atendimentos</h2><Convite icone={<CalendarPlus size={22} />} texto="Nada marcado. Consultas, exames e sessões que você marcar aparecem aqui e no Temporal." acao="Marcar atendimento" aoAgir={() => abrir({ tipo: 'atendimento' })} /></section>}
    <Cadernos />
    {marcar.length > 0 && <section className="ds-moldura enf-secao"><h2 className="ds-titulo-ornado">Para marcar</h2><ListaAMarcar lista={marcar} /></section>}
    {passado.length > 0 && <details className="ds-moldura enf-secao"><summary>Histórico ({passado.length})</summary>
      <ol className="enf-lista">{passado.map(p => <ItemDeAtendimento key={`${p.atendimento.id}:${p.dia}`} atendimento={p.atendimento} dia={p.dia} situacao={p.situacao} />)}</ol>
    </details>}
    {profissionais.length === 0 ? <section className="ds-moldura enf-secao"><h2 className="ds-titulo-ornado">Profissionais</h2><Convite icone={<UserRound size={22} />} texto="Quem cuida de você: médicos, fisioterapeutas, dentistas, clínicas." acao="Novo profissional" aoAgir={() => abrir({ tipo: 'profissional' })} /></section>
    : <Secao titulo="Profissionais" acao="Novo profissional" aoAgir={() => abrir({ tipo: 'profissional' })}>
      <ul className="enf-lista">{profissionais.map(p => <li key={p.id}><button type="button" className="enf-item" onClick={() => abrir({ tipo: 'profissional', id: p.id })}>
        <span><strong>{p.nome}</strong><small>{[especialidade(p.especialidade)?.nome, p.local, p.telefone].filter(Boolean).join(' · ')}</small></span>
      </button></li>)}</ul>
    </Secao>}
  </>;
}

function Conteudo() {
  const [busca] = useSearchParams(), navigate = useNavigate(), abrir = useAbrirJanela(), liberado = useLiberado();
  const aba = ABAS.find(item => item.id === busca.get('aba'))?.id ?? 'corpo';
  return <div className="elemental-system enf">
    <nav aria-label="Navegação da Enfermaria"><Link className="ds-elo" to={areaHref('terra', 'area-saude-fisica')}><ArrowLeft size={16} aria-hidden="true" />Saúde Física</Link></nav>
    <header className="ds-topo-guia"><h1>Enfermaria</h1><p>Seu corpo, suas consultas e o que acompanhar.</p></header>
    {!liberado ? <Aviso sair={areaHref('terra', 'area-saude-fisica')} /> : <>
      <Abas rotulo="Partes da Enfermaria" base="enf" ativa={aba} abas={ABAS.map(item => ({ id: item.id, rotulo: item.nome }))}
        aoMudar={id => navigate(id === 'corpo' ? '/enfermaria' : `/enfermaria?aba=${id}`, { replace: true })} />
      <div role="tabpanel" aria-labelledby={`enf-aba-${aba}`} className="enf-painel">
        {aba === 'agenda' ? <Agenda /> : aba === 'papeis' ? <Papeis /> : <Corpo />}
      </div>
      <button type="button" className="ds-elo enf-rodape" onClick={() => abrir({ tipo: 'privacidade' })}>Privacidade e dados</button>
    </>}
  </div>;
}

/** Saúde pelo mapa do corpo (ADR-020). */
export function Enfermaria() {
  return <AppLayout><Janelas><Conteudo /></Janelas></AppLayout>;
}

export default Enfermaria;
