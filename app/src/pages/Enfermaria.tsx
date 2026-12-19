import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { Boneco } from '@/components/enfermaria/Boneco';
import { SeuCorpo } from '@/components/enfermaria/CorpoDeCadaUm';
import { TextoDePrivacidade } from '@/components/enfermaria/Formularios';
import { Janelas } from '@/components/enfermaria/Janelas';
import { Papeis } from '@/components/enfermaria/Papeis';
import { FoiAoAtendimento, IconeDoTipo, ItemDeAtendimento, Selo, TemRetorno } from '@/components/enfermaria/Pecas';
import { enderecoDoProblema, marcarAvisoLido, useAbrirJanela, useAvisoLido, useEnfermaria } from '@/components/enfermaria/comum';
import { especialidade, nomeDoLocal } from '@/lib/enfermaria/corpo';
import { ausencias } from '@/lib/enfermaria/corpo-de-cada-um';
import { aMarcar, aMarcarPerto, emAberto, esperandoResposta, historico, proximos, tituloDoAtendimento, type AMarcar } from '@/lib/enfermaria/regras';
import { problemasDe, profissionaisDe, type Atendimento, type Problema } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';
import './enfermaria.css';

const ABAS = [{ id: 'corpo', nome: 'Corpo' }, { id: 'agenda', nome: 'Agenda' }, { id: 'papeis', nome: 'Papéis' }];

/** As perguntas de quem já passou do dia, e o "Tem retorno?" logo depois de um "Fui". */
function Perguntas() {
  const estado = useEnfermaria(), [recente, setRecente] = useState<Atendimento | null>(null);
  return <>
    {recente && <TemRetorno atendimento={recente} aoSair={() => setRecente(null)} />}
    {esperandoResposta(estado, estado.hoje).map(c => <FoiAoAtendimento key={`${c.atendimento.id}:${c.dia}`} compromisso={c} aoIr={setRecente} />)}
  </>;
}

function ListaAMarcar({ lista }: { lista: AMarcar[] }) {
  const abrir = useAbrirJanela();
  const dispensar = (id: string, titulo: string) => abrir({
    tipo: 'confirmar', titulo: `Dispensar “${titulo}”?`, rotulo: 'Dispensar', cancelar: 'Manter a marcar',
    texto: 'Ele sai da lista para marcar. Não dá para desfazer.',
    aoConfirmar: () => useAppStore.getState().apagarAtendimentoDaEnfermaria(id),
  });
  return <ul className="enf-lista">{lista.map(({ atendimento: a, emDias }) => <li key={a.id} className="enf-linha">
    <IconeDoTipo tipo={a.tipo} />
    <span>{tituloDoAtendimento(a)}<small>{[especialidade(a.especialidade)?.nome, emDias === undefined ? 'sem prazo' : emDias < 0 ? 'o prazo passou' : emDias === 0 ? 'prazo hoje' : `prazo em ${emDias} ${emDias === 1 ? 'dia' : 'dias'}`].filter(Boolean).join(' · ')}</small></span>
    <button type="button" className="ds-elo" aria-label={`Marcar o dia: ${tituloDoAtendimento(a)}`} onClick={() => abrir({ tipo: 'atendimento', id: a.id })}>Marcar</button>
    <button type="button" className="ds-elo" aria-label={`Dispensar: ${tituloDoAtendimento(a)}`} onClick={() => dispensar(a.id, tituloDoAtendimento(a))}>Dispensar</button>
  </li>)}</ul>;
}

function LinhaDeProblema({ problema }: { problema: Problema }) {
  return <li><Link className="enf-item" to={enderecoDoProblema(problema.id)}>
    <span><strong>{problema.nome}</strong><small>{[nomeDoLocal(problema.local), ...problema.afeta.map(nomeDoLocal)].join(', ')}</small></span>
    <Selo situacao={problema.situacao} />
  </Link></li>;
}

function Corpo() {
  const estado = useEnfermaria(), abrir = useAbrirJanela();
  const problemas = problemasDe(estado.itens), abertos = emAberto(problemas), resolvidos = problemas.filter(p => p.situacao === 'resolvido');
  const retornos = aMarcarPerto(estado, estado.hoje);
  return <>
    <Perguntas />
    {retornos.length > 0 && <section className="enf-cartao"><h2>Para marcar</h2><ListaAMarcar lista={retornos} /></section>}
    <Boneco problemas={problemas} ausentes={ausencias(estado.itens)} aoTocar={local => abrir({ tipo: 'parte', local })} />
    <SeuCorpo />
    <section className="enf-cartao">
      <div className="enf-cabeca"><h2>Em aberto</h2><button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'problema' })}>Novo problema</button></div>
      {abertos.length ? <ul className="enf-lista">{abertos.map(p => <LinhaDeProblema key={p.id} problema={p} />)}</ul>
        : <p className="enf-nota">Nada em aberto. Toque numa parte do boneco para registrar uma dor, uma lesão ou algo em tratamento.</p>}
    </section>
    {resolvidos.length > 0 && <details className="enf-cartao"><summary>Resolvidos ({resolvidos.length})</summary>
      <ul className="enf-lista">{resolvidos.map(p => <LinhaDeProblema key={p.id} problema={p} />)}</ul>
    </details>}
  </>;
}

function Agenda() {
  const estado = useEnfermaria(), abrir = useAbrirJanela();
  const vem = proximos(estado, estado.hoje), marcar = aMarcar(estado, estado.hoje), passado = historico(estado, estado.hoje);
  const profissionais = profissionaisDe(estado.itens);
  return <>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={() => abrir({ tipo: 'atendimento' })}>Marcar atendimento</button>
    <Perguntas />
    <section className="enf-cartao">
      <h2>Próximos</h2>
      {vem.length ? <ul className="enf-lista">{vem.map(c => <ItemDeAtendimento key={c.atendimento.id} atendimento={c.atendimento} dia={c.dia} hora={c.hora} />)}</ul>
        : <p className="enf-nota">Nada marcado. Consultas, exames e sessões que você marcar aparecem aqui e no Temporal.</p>}
    </section>
    {marcar.length > 0 && <section className="enf-cartao"><h2>Para marcar</h2><ListaAMarcar lista={marcar} /></section>}
    {passado.length > 0 && <details className="enf-cartao"><summary>Histórico ({passado.length})</summary>
      <ol className="enf-lista">{passado.map(p => <ItemDeAtendimento key={`${p.atendimento.id}:${p.dia}`} atendimento={p.atendimento} dia={p.dia} situacao={p.situacao} />)}</ol>
    </details>}
    <section className="enf-cartao">
      <div className="enf-cabeca"><h2>Profissionais</h2><button type="button" className="ds-elo" onClick={() => abrir({ tipo: 'profissional' })}>Novo</button></div>
      {profissionais.length ? <ul className="enf-lista">{profissionais.map(p => <li key={p.id}><button type="button" className="enf-item" onClick={() => abrir({ tipo: 'profissional', id: p.id })}>
        <span><strong>{p.nome}</strong><small>{[especialidade(p.especialidade)?.nome, p.local, p.telefone].filter(Boolean).join(' · ')}</small></span>
      </button></li>)}</ul> : <p className="enf-nota">Quem cuida de você: médicos, fisioterapeutas, dentistas, clínicas.</p>}
    </section>
  </>;
}

function Aviso({ aoAceitar }: { aoAceitar: () => void }) {
  return <section className="enf-cartao enf-aviso" aria-labelledby="enf-aviso">
    <h2 id="enf-aviso">Antes de começar</h2>
    <TextoDePrivacidade />
    <p className="enf-nota">Nada é gravado até você concordar. Você pode exportar ou apagar tudo quando quiser, em Privacidade e dados.</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={aoAceitar}>Concordo, começar</button>
    <Link className="ds-elo" to="/pilares">Agora não</Link>
  </section>;
}

function Conteudo() {
  const [busca] = useSearchParams(), abrir = useAbrirJanela(), { itens, registros } = useEnfermaria();
  const aba = ABAS.find(item => item.id === busca.get('aba'))?.id ?? 'corpo';
  const lido = useAvisoLido();
  const liberado = lido || itens.length + registros.length > 0;
  return <div className="elemental-system enf">
    <header className="enf-topo"><h1>Enfermaria</h1><p>Seu corpo, suas consultas e o que acompanhar.</p></header>
    {!liberado ? <Aviso aoAceitar={marcarAvisoLido} /> : <>
      <nav className="ds-abas" aria-label="Partes da Enfermaria">{ABAS.map(item => <Link key={item.id} to={item.id === 'corpo' ? '/enfermaria' : `/enfermaria?aba=${item.id}`} replace aria-current={aba === item.id ? 'page' : undefined}>{item.nome}</Link>)}</nav>
      {aba === 'agenda' ? <Agenda /> : aba === 'papeis' ? <Papeis /> : <Corpo />}
      <button type="button" className="ds-elo enf-rodape" onClick={() => abrir({ tipo: 'privacidade' })}>Privacidade e dados</button>
    </>}
  </div>;
}

/** Saúde pelo mapa do corpo (ADR-020). */
export function Enfermaria() {
  return <AppLayout><Janelas><Conteudo /></Janelas></AppLayout>;
}

export default Enfermaria;
