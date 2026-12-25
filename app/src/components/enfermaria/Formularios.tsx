import { useEffect, useRef, useState } from 'react';
import { CalendarPlus, HeartPulse, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { CampoDeMes } from '@/components/ui/CampoDeMes';
import { PassosDoGuia } from '@/components/ui/PassosDoGuia';
import { Seletor } from '@/components/ui/Seletor';
import { CampoHora } from '@/components/cycles/CampoHora';
import { RecurrenceEditor, resumoDaAgenda, type RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';
import {
  COMUNS, ESPECIALIDADES, ESTRUTURAS, TODOS_OS_LOCAIS, chaveDoLocal, mesmoLocal, nomeDoLocal, quemCuida, vizinhasDe,
  type EspecialidadeId, type EstruturaId, type Local,
} from '@/lib/enfermaria/corpo';
import { diasDeSessao, paraLevar, temCaderno } from '@/lib/enfermaria/sessoes';
import { idaSoDeRegistro, type FeitoNaIda } from '@/lib/enfermaria/dentes';
import {
  atendimentosSoDoProblema, cicloDoAtendimento, conferirAtendimento, conferirProblema, encargosParaLigar, lerExames, meioDia, problemasDoLocal, separarExames, situacaoDe,
} from '@/lib/enfermaria/regras';
import {
  SITUACOES, TIPOS_DE_ATENDIMENTO, TIPOS_QUE_PAGAM, atendimentosDe, notasDe, problemasDe, profissionaisDe,
  type Atendimento, type Problema, type SituacaoDoAtendimento, type SituacaoDoProblema, type TipoDeAtendimento,
} from '@/lib/enfermaria/tipos';
import { defaultRecurrenceConfig } from '@/lib/temporal/recurrence';
import type { Habit } from '@/types';
import { useAppStore } from '@/stores/appStore';
import { enderecoDoCaderno, enderecoDoProblema, esquecerAviso, exportarEnfermaria, useAbrirJanela, useDescartarArquivos, useEnfermaria, type PedidoDeJanela } from './comum';
import { opcoesDeLocais } from './Boneco';
import { CorpoNaParte } from './CorpoDeCadaUm';
import { EscolherDentes, FeitosPorDente } from './Dentes';
import { InterruptorDoTemporal } from './EnfermariaDoDia';
import { InterruptorDoTreinos } from './LembreteNoTreino';
import { Erro, Escolha, IconeDoTipo, Selo, opcoesDeSituacao } from './Pecas';

const loja = () => useAppStore.getState();
const novoId = () => crypto.randomUUID();
export const alternarEm = (lista: string[], id: string) => lista.includes(id) ? lista.filter(item => item !== id) : [...lista, id];

/** Um seletor de parte do corpo, agrupado por região. */
function EscolherLocal({ rotulo, valor, aoMudar, vazio }: { rotulo: string; valor?: Local; aoMudar: (local: Local | undefined) => void; vazio?: string }) {
  return <label className="ds-campo"><span>{rotulo}</span>
    <Seletor rotulo={rotulo} value={valor ? chaveDoLocal(valor) : ''} vazio={vazio ?? 'Escolha uma parte'} onChange={chave => aoMudar(TODOS_OS_LOCAIS.find(l => chaveDoLocal(l) === chave))}
      opcoes={[...(vazio !== undefined ? [{ valor: '', rotulo: vazio }] : []), ...opcoesDeLocais()]} />
  </label>;
}

/** As especialidades da parte primeiro; depois, todas as outras. */
export function EscolherEspecialidade({ valor, aoMudar, parte }: { valor?: EspecialidadeId; aoMudar: (id: EspecialidadeId | undefined) => void; parte?: Local }) {
  const daParte = parte ? quemCuida(parte.parte) : [];
  const outras = ESPECIALIDADES.filter(e => !daParte.some(d => d.id === e.id));
  return <label className="ds-campo"><span>Especialidade</span>
    <Seletor rotulo="Especialidade" value={valor ?? ''} onChange={id => aoMudar((id || undefined) as EspecialidadeId | undefined)}
      opcoes={[{ valor: '', rotulo: 'Nenhuma' },
        ...daParte.map(e => ({ valor: e.id, rotulo: e.nome, detalhe: `Para ${nomeDoLocal(parte!).toLowerCase()}` })),
        ...outras.map(e => ({ valor: e.id, rotulo: e.nome, detalhe: daParte.length ? 'Outras' : 'Todas' }))]} />
  </label>;
}

export function EscolherProfissional({ valor, aoMudar }: { valor?: string; aoMudar: (id: string | undefined) => void }) {
  const { itens } = useEnfermaria();
  const lista = profissionaisDe(itens);
  if (!lista.length) return null;
  return <label className="ds-campo"><span>Profissional</span>
    <Seletor rotulo="Profissional" value={valor ?? ''} onChange={id => aoMudar(id || undefined)}
      opcoes={[{ valor: '', rotulo: 'Nenhum' }, ...lista.map(p => ({ valor: p.id, rotulo: p.nome }))]} />
  </label>;
}

/** A folha de uma parte tocada: o que há nela, quem cuida e as partes em volta. */
export function DaParte({ local }: { local: Local }) {
  const { itens } = useEnfermaria(), abrir = useAbrirJanela();
  const aqui = problemasDoLocal(problemasDe(itens), local), [todas, setTodas] = useState(false);
  const quem = quemCuida(local.parte), mostradas = todas ? quem : quem.slice(0, 3), problemaId = aqui.length === 1 ? aqui[0].id : undefined;
  return <div className="enf-form">
    {local.parte === 'boca-dentes' && <Link className="ds-botao" data-tipo="primario" to="/enfermaria/boca">Abrir a Boca: dentes e rotina</Link>}
    {aqui.length > 0 && <ul className="enf-lista">{aqui.map(p => <li key={p.id}><Link className="enf-item" to={enderecoDoProblema(p.id)}>
      <span><strong>{p.nome}</strong><small>{mesmoLocal(p.local, local) ? 'Aqui' : `Começa em: ${nomeDoLocal(p.local).toLowerCase()}`}</small></span>
      <Selo situacao={p.situacao} />
    </Link></li>)}</ul>}
    <div className="enf-duas">
      <button type="button" className="ds-botao" data-tipo={local.parte === 'boca-dentes' ? 'secundario' : 'primario'} aria-label="Registrar problema" onClick={() => abrir({ tipo: 'problema', local })}><HeartPulse size={18} aria-hidden="true" />Registrar</button>
      <button type="button" className="ds-botao" data-tipo="secundario" aria-label="Marcar atendimento" onClick={() => abrir({ tipo: 'atendimento', problemaId })}><CalendarPlus size={18} aria-hidden="true" />Marcar</button>
    </div>
    <section aria-labelledby="enf-quem-cuida">
      <h3 id="enf-quem-cuida">Quem costuma cuidar</h3>
      <ul className="enf-lista">{mostradas.map(e => <li key={e.id} className="enf-linha">
        <span>{e.nome}<small>{e.cuida}{e.naoMedica && ' Profissão de saúde, não especialidade médica.'}</small></span>
        <button type="button" className="ds-botao enf-curto" data-tipo="secundario" aria-label={`Marcar com ${e.nome}`} onClick={() => abrir({ tipo: 'atendimento', especialidade: e.id, problemaId })}>Marcar</button>
      </li>)}</ul>
      {quem.length > 3 && <button type="button" className="ds-elo" aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? 'Ver menos' : `Ver todas (${quem.length})`}</button>}
    </section>
    <CorpoNaParte local={local} />
    {vizinhasDe(local).length > 0 && <nav aria-label={local.parte === 'cabeca' ? 'Uma parte do rosto' : 'Não era aqui?'} className="enf-vizinhas">
      <small>{local.parte === 'cabeca' ? 'Uma parte do rosto, ou em volta:' : 'Não era aqui?'}</small>
      <div className="ds-fichas ds-fichas--linha">{vizinhasDe(local).map(v => <button key={chaveDoLocal(v)} type="button" onClick={() => abrir({ tipo: 'parte', local: v })}>{nomeDoLocal(v)}</button>)}</div>
    </nav>}
    <p className="enf-nota">Em emergência, ligue 192 (SAMU).</p>
  </div>;
}

export function FormDeProblema({ pedido, aoSalvar }: { pedido: Extract<PedidoDeJanela, { tipo: 'problema' }>; aoSalvar: () => void }) {
  const { itens, hoje } = useEnfermaria(), abrir = useAbrirJanela(), navegar = useNavigate();
  const [antigo] = useState(() => problemasDe(itens).find(p => p.id === pedido.id));
  const [nome, setNome] = useState(antigo?.nome ?? ''), [local, setLocal] = useState<Local | undefined>(antigo?.local ?? pedido.local);
  const [situacao, setSituacao] = useState<SituacaoDoProblema>(antigo?.situacao ?? 'ativo'), [desde, setDesde] = useState(antigo?.desde ?? '');
  const [afeta, setAfeta] = useState<Local[]>(antigo?.afeta ?? []), [especialidade, setEspecialidade] = useState(antigo?.especialidade ?? pedido.especialidade);
  const [profissionalId, setProfissionalId] = useState(antigo?.profissionalId), [erro, setErro] = useState('');
  const [estrutura, setEstrutura] = useState<EstruturaId | undefined>(antigo?.estrutura);
  const [dentes, setDentes] = useState<number[]>(antigo?.dentes ?? pedido.dentes ?? []), naBoca = local?.parte === 'boca-dentes';
  const comuns = local ? COMUNS[local.parte] ?? [] : [];
  const salvar = () => {
    if (!local) return setErro('Escolha onde fica.');
    const problema: Problema = {
      id: antigo?.id ?? novoId(), kind: 'problema', nome: nome.trim(), local, situacao, desde: desde || undefined,
      afeta: afeta.filter(a => !mesmoLocal(a, local)), especialidade, profissionalId, criadoEm: antigo?.criadoEm ?? hoje, estrutura,
      dentes: naBoca && dentes.length ? dentes : undefined,
    };
    const problemaDoForm = conferirProblema(problema);
    if (problemaDoForm) return setErro(problemaDoForm);
    loja().guardarItemDaEnfermaria(problema);
    aoSalvar();
    if (!antigo) navegar(enderecoDoProblema(problema.id));
  };
  return <form className="enf-form" onSubmit={e => { e.preventDefault(); salvar(); }}>
    <label className="ds-campo"><span>Nome, do jeito que você chama</span><input value={nome} maxLength={80} placeholder="Ex.: dor no ombro, hérnia de disco" onChange={e => { setNome(e.target.value); setErro(''); }} /></label>
    {!antigo && !nome.trim() && comuns.length > 0 && <div className="enf-comuns">
      <small>Nomes comuns {local ? `em ${nomeDoLocal({ parte: local.parte }).toLowerCase()}` : ''}, só para poupar digitação:</small>
      <div className="ds-fichas ds-fichas--linha">{comuns.map(c => <button key={c} type="button" onClick={() => { setNome(c); setErro(''); }}>{c}</button>)}</div>
    </div>}
    <EscolherLocal rotulo="Onde fica" valor={local} aoMudar={setLocal} vazio={local ? undefined : 'Escolha uma parte'} />
    {naBoca && <EscolherDentes dentes={dentes} aoMudar={setDentes} />}
    <Escolha legenda="Situação" marcadas={[situacao]} opcoes={opcoesDeSituacao()} aoAlternar={id => setSituacao(id as SituacaoDoProblema)} />
    <p className="enf-nota">{SITUACOES.find(s => s.id === situacao)!.explica}</p>
    <details open={afeta.length > 0 || Boolean(antigo?.desde || antigo?.especialidade || antigo?.estrutura)}><summary>Mais detalhes</summary><div className="enf-form">
      <Escolha legenda="Onde exatamente" marcadas={estrutura ? [estrutura] : []} opcoes={ESTRUTURAS.map(e => ({ id: e.id, nome: e.nome }))} aoAlternar={id => setEstrutura(id as EstruturaId)} />
      <fieldset className="enf-escolha"><legend>Também afeta</legend>
        {afeta.length > 0 && <div className="ds-fichas ds-fichas--linha">{afeta.map(a => <button key={chaveDoLocal(a)} type="button" aria-label={`Tirar ${nomeDoLocal(a)}`} onClick={() => setAfeta(afeta.filter(x => !mesmoLocal(x, a)))}>{nomeDoLocal(a)} ✕</button>)}</div>}
        <EscolherLocal rotulo="Somar uma parte" valor={undefined} vazio="Escolha para somar" aoMudar={a => { if (a && !afeta.some(x => mesmoLocal(x, a))) setAfeta([...afeta, a]); }} />
        <small>Na hérnia de disco, por exemplo: a coluna lombar é onde fica, e a perna é afetada.</small>
      </fieldset>
      <label className="ds-campo"><span>Desde (mês e ano, se lembrar)</span><CampoDeMes rotulo="Desde (mês e ano, se lembrar)" max={hoje.slice(0, 7)} value={desde.length === 7 ? desde : ''} onChange={setDesde} /></label>
      <EscolherEspecialidade valor={especialidade} aoMudar={setEspecialidade} parte={local} />
      <EscolherProfissional valor={profissionalId} aoMudar={setProfissionalId} />
    </div></details>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    {antigo && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => abrir({ tipo: 'apagar-problema', id: antigo.id })}><Trash2 size={16} aria-hidden="true" />Apagar problema</button>}
  </form>;
}

export function ApagarProblema({ id, aoSair }: { id: string; aoSair: () => void }) {
  const { itens, registros } = useEnfermaria(), navegar = useNavigate(), descartar = useDescartarArquivos();
  const problema = problemasDe(itens).find(p => p.id === id);
  const soDele = atendimentosSoDoProblema(registros, id).length, notas = notasDe(registros).filter(n => n.problemaId === id).length;
  if (!problema) return null;
  const apagar = (levar: boolean) => { descartar(loja().apagarProblemaDaEnfermaria(id, levar)); aoSair(); navegar('/enfermaria', { replace: true }); };
  return <div className="enf-form">
    <p className="enf-nota">{notas ? `As ${notas === 1 ? 'anotação' : `${notas} anotações`} dele também saem. ` : ''}Não dá para desfazer.</p>
    {soDele > 0 ? <>
      <p>{soDele === 1 ? 'Um atendimento ou receita está ligado só a ele.' : `${soDele} atendimentos e receitas estão ligados só a ele.`} Um atendimento apagado leva as anotações das sessões, as fotos e os PDFs. Os pontos já ganhos ficam.</p>
      <button type="button" className="ds-botao" data-tipo="perigo" onClick={() => apagar(false)}>Apagar só o problema</button>
      <button type="button" className="ds-botao" data-tipo="perigo" onClick={() => apagar(true)}>Apagar com os atendimentos</button>
    </> : <button type="button" className="ds-botao" data-tipo="perigo" onClick={() => apagar(false)}>Apagar problema</button>}
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoSair}>Manter</button>
  </div>;
}

type Quando = 'marcado' | 'a_marcar' | 'aconteceu';
const QUANDO: ReadonlyArray<{ id: Quando; nome: string }> = [{ id: 'marcado', nome: 'Já tem dia' }, { id: 'a_marcar', nome: 'Ainda vou marcar' }, { id: 'aconteceu', nome: 'Já fui' }];

const PASSOS_DO_ATENDIMENTO = ['O que é', 'Quando', 'Para quê'];

function agendaInicial(dia: string, ciclo?: Habit, todoMes?: boolean): RecurrenceEditorValue {
  if (ciclo) { const config = { ...ciclo.recurrenceConfig }; delete config.until; delete config.time; return { type: ciclo.recurrenceType, config }; }
  const tipo = todoMes ? 'MONTHLY' : 'WEEKLY';
  return { type: tipo, config: defaultRecurrenceConfig(tipo, meioDia(dia)) };
}

export function FormDeAtendimento({ pedido, aoSalvar }: { pedido: Extract<PedidoDeJanela, { tipo: 'atendimento' }>; aoSalvar: () => void }) {
  const estado = useEnfermaria(), { hoje } = estado, abrir = useAbrirJanela(), descartar = useDescartarArquivos();
  const [antigo] = useState(() => atendimentosDe(estado.registros).find(a => a.id === pedido.id));
  const [ciclo] = useState(() => antigo ? cicloDoAtendimento(estado.habits, antigo.id) as unknown as Habit | undefined : undefined);
  const situacaoAntiga = antigo ? situacaoDe(estado, antigo) : undefined;
  const [tipo, setTipo] = useState<TipoDeAtendimento>(antigo?.tipo ?? pedido.tipoDeAtendimento ?? 'consulta');
  const [quando, setQuando] = useState<SituacaoDoAtendimento>(situacaoAntiga ?? (pedido.retornoDe ? 'a_marcar' : 'marcado'));
  const [dia, setDia] = useState(antigo?.dia ?? ''), [hora, setHora] = useState(antigo?.hora ?? ''), [prazo, setPrazo] = useState(antigo?.prazo ?? '');
  const [repete, setRepete] = useState(Boolean(antigo ? antigo.repete : pedido.todoMes)), [agenda, setAgenda] = useState(() => agendaInicial(antigo?.dia ?? hoje, ciclo, pedido.todoMes));
  const [titulo, setTitulo] = useState(antigo?.titulo ?? ''), [especialidade, setEspecialidade] = useState(antigo?.especialidade ?? pedido.especialidade);
  const [profissionalId, setProfissionalId] = useState(antigo?.profissionalId ?? pedido.profissionalId), [lugar, setLugar] = useState(antigo?.local ?? '');
  const [problemas, setProblemas] = useState<string[]>(antigo?.problemas ?? (pedido.problemaId ? [pedido.problemaId] : []));
  const [perguntas, setPerguntas] = useState(antigo?.perguntas ?? ''), [dito, setDito] = useState(antigo?.dito ?? ''), [erro, setErro] = useState('');
  const [exames, setExames] = useState(antigo?.exame ?? ''), [ligarA, setLigarA] = useState('novo');
  const [dentes, setDentes] = useState<number[]>(antigo?.dentes ?? pedido.dentes ?? problemasDe(estado.itens).find(p => p.id === pedido.problemaId)?.dentes ?? []), [feitos, setFeitos] = useState<Record<number, FeitoNaIda[]>>({});
  const tarefas = useAppStore(state => state.tasks);
  // Quem já disse o que é (um retorno) começa pelo dia; um exame novo ainda precisa do nome, no primeiro passo; quem abre um que já passou quer anotar o que foi dito.
  const [passo, setPasso] = useState(situacaoAntiga === 'aconteceu' ? 2 : antigo || (pedido.tipoDeAtendimento && pedido.tipoDeAtendimento !== 'exame') ? 1 : 0), pergunta = useRef<HTMLHeadingElement>(null), primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    pergunta.current?.focus({ preventScroll: true }); pergunta.current?.closest('[role="dialog"]')?.scrollTo({ top: 0 });
  }, [passo]);
  const ir = (qual: number) => { setErro(''); setPasso(qual); };
  const paga = TIPOS_QUE_PAGAM.has(tipo), podeRepetir = paga && quando === 'marcado';
  // No que se repete, o que levar e o que ficou é por sessão, no caderno. O que já estava escrito aqui continua à vista.
  const comCaderno = temCaderno({ tipo, repete: repete && podeRepetir });
  const variosExames = tipo === 'exame' && !antigo && !(repete && podeRepetir), listaDeExames = lerExames(exames);
  const lista = problemasDe(estado.itens).filter(p => p.situacao !== 'resolvido' || problemas.includes(p.id));
  const parte = problemasDe(estado.itens).find(p => p.id === problemas[0])?.local;
  const naBoca = especialidade === 'odontologia' || parte?.parte === 'boca-dentes' || dentes.length > 0, soRegistro = idaSoDeRegistro({ especialidade, dentes, situacao: quando, dia }, hoje, antigo);
  const umSo = !variosExames || listaDeExames.length <= 1;
  const paraLigar = !antigo && paga && !soRegistro && umSo && !(repete && podeRepetir) && (quando === 'marcado' || quando === 'aconteceu') ? encargosParaLigar(tarefas, dia) : [];
  const ligarEm = paraLigar.some(t => t.id === ligarA) ? ligarA : undefined;

  // Numa ida nova que já aconteceu, o que fizeram entra junto; a que estava marcada pergunta no "Fui".
  const perguntarFeitos = !antigo && quando === 'aconteceu' && naBoca && dentes.length > 0 && umSo;

  const salvar = () => {
    const vaiRepetir = repete && podeRepetir;
    const atendimento: Atendimento = {
      id: antigo?.id ?? novoId(), kind: 'atendimento', tipo, situacao: quando,
      titulo: titulo.trim() || undefined, dia: quando === 'a_marcar' ? undefined : dia || undefined, hora: quando === 'a_marcar' ? undefined : hora || undefined,
      prazo: quando === 'a_marcar' ? prazo || undefined : undefined, especialidade, profissionalId, local: lugar.trim() || undefined, problemas,
      perguntas: perguntas.trim() || undefined, dito: dito.trim() || undefined, encargoId: antigo?.encargoId, repete: vaiRepetir || undefined,
      retornoDe: antigo?.retornoDe ?? pedido.retornoDe, ida: antigo?.ida,
      dentes: naBoca && dentes.length ? dentes : undefined, soRegistro: soRegistro || undefined,
      exame: tipo === 'exame' && antigo ? exames.trim() || undefined : undefined,
    };
    const todos = variosExames ? separarExames(atendimento, listaDeExames, novoId) : [atendimento];
    const problema = todos.map(a => conferirAtendimento(a, hoje)).find(Boolean);
    if (problema) { if (passo !== 1) setPasso(1); return setErro(problema); }
    try { for (const a of todos) loja().guardarAtendimento(a, vaiRepetir ? agenda : undefined, todos.length === 1 ? ligarEm : undefined); } catch (e) { return setErro(e instanceof Error ? e.message : 'Não deu para guardar.'); }
    if (perguntarFeitos) for (const d of dentes) loja().anotarFeitosDaIda([d], feitos[d] ?? [], dia, atendimento.id);
    aoSalvar();
    // Marcada a partir de um plano: a ida fica ligada à etapa, e a tela volta para o plano.
    if (!antigo && pedido.etapa) { loja().mudarEtapaDoPlano(pedido.etapa.planoId, pedido.etapa.etapaId, { atendimentoId: atendimento.id }); abrir({ tipo: 'plano', id: pedido.etapa.planoId }); }
  };
  const temAnotacoes = Boolean(antigo) && (diasDeSessao(estado, antigo!.id).some(d => d.nota) || Object.values(paraLevar(estado.registros, antigo!.id)).some(lista => lista.length));
  const apagar = () => abrir({
    tipo: 'confirmar', titulo: 'Apagar este atendimento?', rotulo: 'Apagar',
    texto: antigo?.repete ? `A agenda sai dos Ciclos a partir de hoje. As idas já marcadas e os pontos ficam.${temAnotacoes ? ' As anotações das sessões saem junto e não dá para desfazer.' : ''}` : 'O encargo aberto sai junto. Um encargo já concluído e os pontos dele ficam.',
    aoConfirmar: () => descartar(loja().apagarAtendimentoDaEnfermaria(antigo!.id)),
  });
  const pontos = soRegistro ? 'Fica só no histórico: uma ida que já tinha passado não vale pontos.'
    : paga && naBoca && !antigo && quando === 'aconteceu' && !dia ? 'A ida de hoje vale pontos, como qualquer encargo. A que já tinha passado fica só no histórico.' : !paga ? 'Fica só no registro: procedimento, cirurgia e pronto atendimento não valem pontos.'
    : repete && podeRepetir ? 'Vira um ciclo nos seus Ciclos. Cada ida conta como um ciclo comum; dia cancelado pela clínica não quebra a sequência.'
      : 'Vira um encargo com o dia. Vale pontos quando você for, como qualquer encargo.';

  const seguir = () => {
    // O dia é a única coisa que não pode faltar: confere antes de sair do passo dele.
    if (passo === 1 && quando !== 'a_marcar' && !dia) return setErro(quando === 'aconteceu' ? 'Escolha um dia que já chegou.' : 'Escolha o dia.');
    if (passo < 2) ir(passo + 1); else salvar();
  };
  return <form className="enf-form" noValidate onSubmit={e => { e.preventDefault(); if (antigo) salvar(); else seguir(); }}>
    <div><PassosDoGuia titulos={PASSOS_DO_ATENDIMENTO} atual={passo} aoIr={antigo ? ir : undefined} />
      <h3 ref={pergunta} tabIndex={-1} className="ds-passo-titulo">{['O que é?', 'Quando?', 'Para quê, e com quem?'][passo]}</h3></div>
    {passo === 0 && <>
    <Escolha legenda="O que é" semLegenda marcadas={[tipo]} opcoes={Object.entries(TIPOS_DE_ATENDIMENTO).map(([id, nome]) => ({ id, nome, icone: <IconeDoTipo tipo={id as TipoDeAtendimento} /> }))}
      aoAlternar={id => { setTipo(id as TipoDeAtendimento); setErro(''); }} />
    {variosExames && <label className="ds-campo"><span>Quais exames, um por linha (opcional)</span><textarea rows={3} value={exames} maxLength={1000} placeholder={'Sangue\nFezes'} onChange={e => { setExames(e.target.value); setErro(''); }} />
      <small>Cada exame diferente vira o seu encargo e paga sozinho: sangue e fezes são dois. Vários pedidos no mesmo tubo de sangue, uma linha só. Os nomes ficam aqui dentro; nos Encargos aparece {listaDeExames.length > 1 ? `“${(titulo.trim() || 'Exame').slice(0, 50)} 1 de ${listaDeExames.length}”` : 'só o título'}.</small></label>}
    {tipo === 'exame' && antigo && <label className="ds-campo"><span>Qual exame</span><input value={exames} maxLength={80} onChange={e => setExames(e.target.value)} /><small>Fica só dentro da Enfermaria.</small></label>}
    </>}
    {passo === 1 && <>
    {!antigo?.repete && <Escolha legenda="Quando" semLegenda marcadas={[quando]} opcoes={[...QUANDO]} aoAlternar={id => { setQuando(id as Quando); setErro(''); }} />}
    {(quando === 'nao_fui' || quando === 'cancelado') && <p className="enf-nota">Marcado como {quando === 'nao_fui' ? '“não fui”' : '“cancelada”'}. Para remarcar, escolha “Já tem dia”.</p>}
    {quando === 'a_marcar' ? <label className="ds-campo"><span>Marcar até (opcional)</span><CampoDeData rotulo="Marcar até" min={hoje} value={prazo} onChange={setPrazo} /></label>
      : <div className="enf-duas">
        <label className="ds-campo"><span>{repete && podeRepetir ? 'Primeiro dia' : 'Dia'}</span><CampoDeData rotulo={repete && podeRepetir ? 'Primeiro dia' : 'Dia'} required max={quando === 'aconteceu' ? hoje : undefined} value={dia} onChange={valor => { setDia(valor); setErro(''); }} /></label>
        <div className="ds-campo"><span aria-hidden="true">Horário</span><CampoHora rotulo="Horário" value={hora} onChange={setHora} /></div>
      </div>}
    {podeRepetir && <label className="enf-marcar"><input type="checkbox" checked={repete} onChange={e => setRepete(e.target.checked)} /><span>Repete (fisioterapia, terapia, acompanhamento)</span></label>}
    {repete && podeRepetir && <div className="enf-agenda">
      <RecurrenceEditor value={agenda} onChange={setAgenda} semHorario referenceDate={meioDia(dia || hoje)} />
      <small>{resumoDaAgenda(agenda, meioDia(dia || hoje))}{hora ? ` · ${hora}` : ''}</small>
    </div>}
    {paraLigar.length > 0 && <>
      <Escolha legenda="Já existe um encargo seu neste dia" marcadas={[ligarEm ?? 'novo']}
        opcoes={[...paraLigar.map(t => ({ id: t.id, nome: `Ligar a “${t.title}”${t.isCompleted ? ' (feito)' : ''}` })), { id: 'novo', nome: 'Criar outro' }]}
        aoAlternar={setLigarA} />
      <p className="enf-nota">Se for a mesma consulta, ligue os dois para não pagar duas vezes: o encargo continua seu, e o “Fui” passa a ser concluí-lo.</p>
    </>}
    <p className="enf-nota" data-pontos>{ligarEm ? 'Fica ligado ao encargo que você já tinha. Vale pontos uma vez, quando ele for concluído.' : variosExames && listaDeExames.length > 1 ? `Viram ${listaDeExames.length} encargos com o dia, um por exame. Cada um vale pontos quando for feito.` : pontos}</p>
    </>}
    {passo === 2 && <>
    {lista.length > 0 && <Escolha legenda="Por causa de" varias marcadas={problemas} opcoes={lista.map(p => ({ id: p.id, nome: p.nome }))} aoAlternar={id => setProblemas(alternarEm(problemas, id))} />}
    <EscolherEspecialidade valor={especialidade} aoMudar={setEspecialidade} parte={parte} />
    {naBoca && <EscolherDentes dentes={dentes} aoMudar={setDentes} />}
    {perguntarFeitos && <FeitosPorDente dentes={dentes} feitos={feitos} aoMudar={setFeitos} />}
    {soRegistro && <p className="enf-nota" data-pontos>{pontos}</p>}
    <details open={Boolean(antigo?.titulo || antigo?.local || antigo?.perguntas || antigo?.dito || quando === 'aconteceu')}><summary>Mais detalhes</summary><div className="enf-form">
      <label className="ds-campo"><span>Título nos Encargos, Ciclos e Temporal</span><input value={titulo} maxLength={60} placeholder={TIPOS_DE_ATENDIMENTO[tipo]} onChange={e => setTitulo(e.target.value)} />
        <small>Aparece fora da Enfermaria. Sem título, aparece só “{TIPOS_DE_ATENDIMENTO[tipo]}”.</small></label>
      <EscolherProfissional valor={profissionalId} aoMudar={setProfissionalId} />
      <label className="ds-campo"><span>Lugar</span><input value={lugar} maxLength={80} onChange={e => setLugar(e.target.value)} /></label>
      {comCaderno && <p className="enf-nota">O que levar, o que ficou de cada sessão e o combinado se anotam no caderno das sessões, na aba Agenda.</p>}
      {(!comCaderno || antigo?.perguntas) && <label className="ds-campo"><span>O que perguntar</span><textarea value={perguntas} maxLength={2000} onChange={e => setPerguntas(e.target.value)} /></label>}
      {(comCaderno ? antigo?.dito : quando === 'aconteceu' || antigo?.repete) && <label className="ds-campo"><span>O que foi dito</span><textarea value={dito} maxLength={4000} onChange={e => setDito(e.target.value)} /></label>}
    </div></details>
    </>}
    <Erro texto={erro} />
    {antigo && (temCaderno(antigo) || temAnotacoes) && <Link className="ds-elo" to={enderecoDoCaderno(antigo.id)}>Abrir o caderno das sessões</Link>}
    {antigo && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={apagar}><Trash2 size={16} aria-hidden="true" />Apagar atendimento</button>}
    <div className="ds-folha-pe">
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => antigo || passo === 0 ? aoSalvar() : ir(passo - 1)}>{antigo || passo === 0 ? 'Cancelar' : 'Voltar'}</button>
      <button type="submit" className="ds-botao" data-tipo="primario">{antigo || passo === 2 ? 'Guardar' : 'Continuar'}</button>
    </div>
  </form>;
}

export function Remarcar({ id, aoSalvar }: { id: string; aoSalvar: () => void }) {
  const { registros, hoje } = useEnfermaria();
  const antigo = atendimentosDe(registros).find(a => a.id === id);
  const [dia, setDia] = useState(''), [hora, setHora] = useState(antigo?.hora ?? ''), [erro, setErro] = useState('');
  return <form className="enf-form" onSubmit={e => {
    e.preventDefault();
    if (!dia) return setErro('Escolha o novo dia.');
    loja().remarcarAtendimento(id, dia, hora || undefined);
    aoSalvar();
  }}>
    <div className="enf-duas">
      <label className="ds-campo"><span>Novo dia</span><CampoDeData rotulo="Novo dia" required min={hoje} value={dia} onChange={valor => { setDia(valor); setErro(''); }} /></label>
      <div className="ds-campo"><span aria-hidden="true">Horário</span><CampoHora rotulo="Horário" value={hora} onChange={setHora} /></div>
    </div>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">Remarcar</button>
  </form>;
}

export function FormDeProfissional({ id, aoSalvar }: { id?: string; aoSalvar: () => void }) {
  const { itens } = useEnfermaria(), abrir = useAbrirJanela();
  const [antigo] = useState(() => profissionaisDe(itens).find(p => p.id === id));
  const [nome, setNome] = useState(antigo?.nome ?? ''), [especialidade, setEspecialidade] = useState(antigo?.especialidade);
  const [lugar, setLugar] = useState(antigo?.local ?? ''), [telefone, setTelefone] = useState(antigo?.telefone ?? ''), [erro, setErro] = useState('');
  return <form className="enf-form" onSubmit={e => {
    e.preventDefault();
    if (!nome.trim()) return setErro('Escreva o nome.');
    loja().guardarItemDaEnfermaria({ id: antigo?.id ?? novoId(), kind: 'profissional', nome: nome.trim(), especialidade, local: lugar.trim() || undefined, telefone: telefone.trim() || undefined });
    aoSalvar();
  }}>
    <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={80} placeholder="Ex.: Dra. Ana, Clínica Bem-Estar" onChange={e => { setNome(e.target.value); setErro(''); }} /></label>
    <EscolherEspecialidade valor={especialidade} aoMudar={setEspecialidade} />
    <label className="ds-campo"><span>Lugar</span><input value={lugar} maxLength={80} onChange={e => setLugar(e.target.value)} /></label>
    <label className="ds-campo"><span>Telefone</span><input type="tel" value={telefone} maxLength={30} onChange={e => setTelefone(e.target.value)} /></label>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    {antigo && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => abrir({
      tipo: 'confirmar', titulo: `Apagar ${antigo.nome}?`, rotulo: 'Apagar', texto: 'Os problemas e atendimentos ligados ficam, só sem o nome.',
      aoConfirmar: () => loja().apagarProfissionalDaEnfermaria(antigo.id),
    })}><Trash2 size={16} aria-hidden="true" />Apagar profissional</button>}
  </form>;
}

export function FormDeNota({ pedido, aoSalvar }: { pedido: Extract<PedidoDeJanela, { tipo: 'nota' }>; aoSalvar: () => void }) {
  const { registros, hoje } = useEnfermaria();
  const [antiga] = useState(() => notasDe(registros).find(n => n.id === pedido.id));
  const [texto, setTexto] = useState(antiga?.texto ?? ''), [dia, setDia] = useState(antiga?.dia ?? hoje), [erro, setErro] = useState('');
  return <form className="enf-form" onSubmit={e => {
    e.preventDefault();
    if (!texto.trim()) return setErro('Escreva a anotação.');
    if (!dia || dia > hoje) return setErro('Escolha um dia que já chegou.');
    loja().guardarNotaDaEnfermaria({ id: antiga?.id ?? novoId(), kind: 'nota', problemaId: pedido.problemaId, dia, texto: texto.trim() });
    aoSalvar();
  }}>
    <label className="ds-campo"><span>Como está</span><textarea value={texto} maxLength={2000} placeholder="Ex.: dor menor depois da fisioterapia" onChange={e => { setTexto(e.target.value); setErro(''); }} /></label>
    <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" required max={hoje} value={dia} onChange={setDia} /></label>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    {antiga && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().apagarNotaDaEnfermaria(antiga.id); aoSalvar(); }}><Trash2 size={16} aria-hidden="true" />Apagar anotação</button>}
  </form>;
}

/** O que é guardado, onde, quem consegue ler e como levar ou apagar tudo. */
export function TextoDePrivacidade() {
  return <div className="enf-texto">
    <p>O que você registra aqui é dado de saúde: problemas, consultas, exames, profissionais e anotações.</p>
    <p>Fica na sua conta, sincronizado entre os seus aparelhos como o resto do Domínio, e entra na cópia de segurança em texto legível. Não tem criptografia de ponta a ponta: quem administra o servidor consegue, tecnicamente, ler.</p>
    <p>Nada daqui vai para IA, notificação ou link. Encargos e ciclos criados pela Enfermaria aparecem fora dela só com o título que você escolher.</p>
  </div>;
}

export function Privacidade({ aoSair }: { aoSair: () => void }) {
  const abrir = useAbrirJanela(), descartar = useDescartarArquivos(), { itens, registros } = useEnfermaria();
  const temAlgo = itens.length + registros.length > 0;
  return <div className="enf-form">
    <TextoDePrivacidade />
    <InterruptorDoTreinos />
    <InterruptorDoTemporal />
    {temAlgo && <>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={exportarEnfermaria}>Exportar em JSON</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => abrir({
        tipo: 'confirmar', titulo: 'Apagar tudo da Enfermaria?', rotulo: 'Apagar tudo',
        texto: 'Problemas, atendimentos, receitas, profissionais, anotações, fotos e PDF saem de todos os seus aparelhos. Os pontos já ganhos ficam. Não dá para desfazer.',
        aoConfirmar: () => descartar(loja().apagarTudoDaEnfermaria()),
      })}><Trash2 size={16} aria-hidden="true" />Apagar tudo da Enfermaria</button>
    </>}
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({
      tipo: 'confirmar', titulo: 'Retirar o consentimento?', rotulo: temAlgo ? 'Apagar tudo e retirar' : 'Retirar',
      texto: temAlgo ? 'Se quiser guardar, exporte em JSON antes. Tudo da Enfermaria sai de todos os seus aparelhos, os pontos já ganhos ficam, e o aviso volta a aparecer antes do próximo registro.'
        : 'O aviso volta a aparecer antes do próximo registro.',
      aoConfirmar: () => { descartar(loja().apagarTudoDaEnfermaria()); esquecerAviso(); },
    })}>Retirar o consentimento</button>
    <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoSair}>Fechar</button>
  </div>;
}

