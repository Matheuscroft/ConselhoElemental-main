import { useId, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, Car, PencilLine, Plus, Trash2 } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { CadastroDoOficio } from '@/components/oficio/CadastroDoOficio';
import { PontoDoOficio } from '@/components/oficio/PontoDoOficio';
import { SemanaEmCristas, type DiaDaSemana } from '@/components/oficio/SemanaEmCristas';
import { BancoDeHorasDoOficio, JornadasDoOficio } from '@/components/oficio/BancoEJornadas';
import { PadroesDoOficio } from '@/components/oficio/PadroesDoOficio';
import { CamposDoDia } from '@/components/oficio/CamposDoDia';
import { EscolherCampos } from '@/components/oficio/EscolherCampos';
import { MesDoOficio } from '@/components/oficio/MesDoOficio';
import { camposDo } from '@/lib/oficio/campos';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { feriadosDoAno } from '@/lib/oficio/feriados';
import { feriadosLocaisDoAno } from '@/lib/oficio/feriados-locais';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import {
  AREA_PROFISSAO, CATEGORIAS_DE_AFASTAMENTO, MODALIDADES, TIPOS_DE_EXCECAO, VINCULOS, chaveDoDia, dataDaChave, janelaDosTurnos, minutosDoDia, previstoDoDia,
  type EntradaExcecao, type Excecao, type Oficio, type TipoDeExcecao,
} from '@/lib/oficio/jornada';
import { pontosDoOficio } from '@/lib/oficio/pontos';
import { findOficioHabit } from '@/stores/app/oficio';
import { useAppStore } from '@/stores/appStore';
import './oficio.css';
import { Seletor } from '@/components/ui/Seletor';
import { Abas } from '@/components/ui/Abas';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';

const horasEm = (minutos: number) => `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}`;
const somarDias = (data: Date, dias: number) => new Date(data.getFullYear(), data.getMonth(), data.getDate() + dias, 12);
const dataCurta = (chave: string) => dataDaChave(chave).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
/** "Sáb" em cima e "12" embaixo: cabe na coluna estreita da semana. */
const rotuloDoDia = (chave: string) => { const data = dataDaChave(chave); return `${data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}\n${data.getDate()}`; };
const NIVEIS_FOCO = ['Enrolei bastante', 'Enrolei um pouco', 'Normal', 'Rendi bem', 'Rendi muito'];
const NIVEIS_DESGASTE = ['Leve', 'Tranquilo', 'Normal', 'Cansativo', 'Exausto'];

function tempoDeCasa(entrada: string | null, hoje: Date): string | null {
  if (!entrada) return null;
  const inicio = dataDaChave(entrada);
  let meses = (hoje.getFullYear() - inicio.getFullYear()) * 12 + hoje.getMonth() - inicio.getMonth();
  if (hoje.getDate() < inicio.getDate()) meses -= 1;
  if (meses < 0) return null;
  const anos = Math.floor(meses / 12), resto = meses % 12;
  return [anos ? `${anos} ${anos === 1 ? 'ano' : 'anos'}` : '', resto ? `${resto} ${resto === 1 ? 'mês' : 'meses'}` : ''].filter(Boolean).join(' e ') || 'menos de um mês';
}

function NovaExcecao({ oficioId, aoFechar }: { oficioId: string; aoFechar: () => void }) {
  const id = useId(), hoje = chaveDoDia(new Date());
  const [tipo, setTipo] = useState<TipoDeExcecao>('folga'), [de, setDe] = useState(hoje), [ate, setAte] = useState(hoje);
  const [inicio, setInicio] = useState('09:00'), [fim, setFim] = useState('13:00'), [trabalha, setTrabalha] = useState(false), [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState<string>('saude'), [erro, setErro] = useState('');
  const umDia = tipo === 'parcial' || tipo === 'extra';
  const salvar = () => {
    try {
      const entrada: EntradaExcecao = { tipo, de, ate: umDia ? de : ate,
        ...(umDia ? { turnos: [{ inicio, fim }] } : {}), ...(tipo === 'feriado' ? { trabalha, nome } : {}), ...(tipo === 'afastamento' ? { categoria: categoria as never } : {}) };
      useAppStore.getState().addExcecao(oficioId, entrada);
      aoFechar();
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  };
  return <form className="oficio-form oficio-excecao" onSubmit={evento => { evento.preventDefault(); salvar(); }} aria-label="Nova exceção">
    <label className="ds-campo"><span>Tipo</span><Seletor rotulo="Tipo" value={tipo} onChange={valor => setTipo(valor as TipoDeExcecao)} opcoes={TIPOS_DE_EXCECAO.map(([valor, rotulo]) => ({ valor, rotulo }))} /></label>
    <div className="oficio-par">
      <label className="ds-campo"><span>{umDia ? 'Dia' : 'De'}</span><CampoDeData rotulo={umDia ? 'Dia' : 'De'} required value={de} onChange={valor => { setDe(valor); if (valor > ate) setAte(valor); }} /></label>
      {!umDia && <label className="ds-campo"><span>Até</span><CampoDeData rotulo="Até" required value={ate} min={de} onChange={setAte} /></label>}
    </div>
    {umDia && <div className="oficio-par"><div className="oficio-campo ds-campo"><span>Entrada</span><CarrosselDeHora rotulo="Entrada" value={inicio} onChange={setInicio} /></div><div className="oficio-campo ds-campo"><span>Saída</span><CarrosselDeHora rotulo="Saída" value={fim} onChange={setFim} /></div></div>}
    {tipo === 'feriado' && <>
      <label className="ds-campo"><span>Nome (opcional)</span><input value={nome} maxLength={80} onChange={evento => setNome(evento.target.value)} placeholder="Ex.: aniversário da cidade, ponte" /></label>
      <label className="oficio-marca"><input type="checkbox" checked={trabalha} onChange={evento => setTrabalha(evento.target.checked)} />Eu trabalho nesse dia</label></>}
    {tipo === 'afastamento' && <label className="ds-campo"><span>Categoria</span><Seletor rotulo="Categoria" value={categoria} onChange={setCategoria} opcoes={CATEGORIAS_DE_AFASTAMENTO.map(([valor, rotulo]) => ({ valor, rotulo }))} />
      <small className="oficio-dica">Só a categoria fica guardada, nunca diagnóstico. Ela não vai para a IA nem para exportações sem você marcar.</small></label>}
    <p className="oficio-dica" id={`${id}-nota`}>Exceção nunca conta como falha: o ciclo não fica pendente e nada quebra. Também não pontua, porque não houve trabalho.</p>
    {erro && <p className="oficio-erro" role="alert">{erro}</p>}
    <div className="oficio-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Adicionar</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Cancelar</button></div>
  </form>;
}

const resumoDaExcecao = (excecao: Excecao) => {
  const tipo = TIPOS_DE_EXCECAO.find(item => item[0] === excecao.tipo)?.[1] ?? excecao.tipo;
  const quando = excecao.de === excecao.ate ? dataCurta(excecao.de) : `${dataCurta(excecao.de)} a ${dataCurta(excecao.ate)}`;
  const detalhe = excecao.turnos ? janelaDosTurnos(excecao.turnos) : excecao.categoria ? CATEGORIAS_DE_AFASTAMENTO.find(item => item[0] === excecao.categoria)?.[1]
    : excecao.tipo === 'feriado' ? [excecao.nome, excecao.trabalha ? 'trabalho' : 'folga'].filter(Boolean).join(' · ') : excecao.nome;
  return `${tipo}, ${quando}${detalhe ? ` (${detalhe})` : ''}`;
};

/** O turno de hoje, sempre no alto: o previsto, o relógio e quanto vale. */
function TurnoDeHoje({ oficio }: { oficio: Oficio }) {
  const id = useId();
  const turnos = useAppStore(state => state.workShifts), excecoes = useAppStore(state => state.workExceptions), habits = useAppStore(state => state.habits);
  const hoje = chaveDoDia(new Date()), previsto = previstoDoDia(oficio, excecoes, hoje);
  const habit = findOficioHabit(habits, oficio.id), feita = habit?.completions.find(item => item.dateKey === hoje);
  const registrado = minutosDoDia(turnos, oficio.id, hoje);
  return <section className="ds-moldura" aria-labelledby={`${id}-hoje`}>
    <h2 id={`${id}-hoje`} className="ds-titulo-ornado">Turno de hoje</h2>
    <p className="oficio-janela">{previsto.turnos.length ? `Previsto: ${janelaDosTurnos(previsto.turnos)} (${horasEm(previsto.minutos)})`
      : previsto.feriado ? `Feriado: ${previsto.feriado}. Sem trabalho previsto.` : previsto.motivo === 'sem-turno' ? 'Sem turno previsto hoje.' : previsto.motivo === 'ferias' ? 'Férias. Sem trabalho previsto.'
        : previsto.motivo === 'afastamento' ? 'Afastamento. Sem trabalho previsto.' : previsto.motivo === 'folga' ? 'Folga.' : 'Sem trabalho previsto.'}</p>
    <PontoDoOficio vivo oficioId={oficio.id} registradoHoje={registrado} previstoHoje={previsto.minutos} />
    <p className="oficio-dica">{feita?.oficio
      ? `Dia concluído: ${horasEm(feita.oficio.minutos)} ${feita.oficio.origem === 'ponto' ? 'pelo ponto' : 'pela jornada prevista'}, ${feita.xpAwarded ?? 0} pontos.`
      : registrado > 0 ? `Registrado até agora: ${horasEm(registrado)}.` : `Valor do dia previsto: ${pontosDoOficio(previsto.minutos, versaoEsforco(oficio))} pontos.`}</p>
  </section>;
}

/** Foco, desgaste e nota do dia concluído. Nunca muda os pontos. */
function ComoFoiODia({ oficio }: { oficio: Oficio }) {
  const id = useId(), hoje = chaveDoDia(new Date()), feita = useAppStore(state => findOficioHabit(state.habits, oficio.id)?.completions.find(item => item.dateKey === hoje));
  const [nota, setNota] = useState(feita?.oficio?.nota ?? ''), [erro, setErro] = useState('');
  const avaliar = (parte: { foco?: number; desgaste?: number; nota?: string }) => {
    try { setErro(''); useAppStore.getState().registrarAutoavaliacao(oficio.id, hoje, parte); } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível registrar.'); }
  };
  if (!feita?.oficio) return null;
  return <section className="ds-moldura" aria-labelledby={`${id}-aval`}>
      <h2 id={`${id}-aval`} className="ds-titulo-ornado">Como foi o dia?</h2>
      <p className="oficio-dica">Isso não muda a pontuação. Serve só para você ver padrões.</p>
      <fieldset className="ds-campo oficio-escolha"><legend>Foco</legend><div className="ds-fichas ds-fichas--linha">{NIVEIS_FOCO.map((rotulo, i) => <button key={rotulo} type="button" aria-pressed={feita.oficio?.foco === i + 1} onClick={() => avaliar({ foco: i + 1 })}>{rotulo}</button>)}</div></fieldset>
      <fieldset className="ds-campo oficio-escolha"><legend>Desgaste</legend><div className="ds-fichas ds-fichas--linha">{NIVEIS_DESGASTE.map((rotulo, i) => <button key={rotulo} type="button" aria-pressed={feita.oficio?.desgaste === i + 1} onClick={() => avaliar({ desgaste: i + 1 })}>{rotulo}</button>)}</div></fieldset>
      <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={2} maxLength={500} value={nota} onChange={evento => setNota(evento.target.value)} onBlur={() => nota !== (feita.oficio?.nota ?? '') && avaliar({ nota })} /></label>
      {erro && <p className="oficio-erro" role="alert">{erro}</p>}
  </section>;
}
const ABAS = [{ id: 'hoje', rotulo: 'Hoje' }, { id: 'semana', rotulo: 'Semana' }, { id: 'ajustes', rotulo: 'Ajustes' }] as const;
type Aba = typeof ABAS[number]['id'];
const versaoEsforco = (oficio: Oficio) => (oficio.versoes.filter(item => item.valeDesde <= chaveDoDia(new Date())).at(-1) ?? oficio.versoes.at(-1)!).esforco;

function SemanaDoOficio({ oficio }: { oficio: Oficio }) {
  const turnos = useAppStore(state => state.workShifts), excecoes = useAppStore(state => state.workExceptions);
  const dias = useMemo(() => Array.from({ length: 7 }, (_, i) => chaveDoDia(somarDias(new Date(), i - 6))), []);
  const total = dias.reduce((soma, dia) => soma + minutosDoDia(turnos, oficio.id, dia), 0), previsto = dias.reduce((soma, dia) => soma + previstoDoDia(oficio, excecoes, dia).minutos, 0);
  const lista: DiaDaSemana[] = dias.map(dia => {
    const prev = previstoDoDia(oficio, excecoes, dia), [nome, numero] = rotuloDoDia(dia).split('\n');
    return { chave: dia, nome: nome.charAt(0).toUpperCase() + nome.slice(1), numero, feito: minutosDoDia(turnos, oficio.id, dia), previsto: prev.minutos, hoje: dia === dias[6],
      motivo: prev.motivo === 'ferias' ? 'férias' : prev.motivo === 'afastamento' ? 'afastado' : prev.motivo === 'feriado' ? 'feriado' : prev.motivo === 'folga' ? 'folga' : '' };
  });
  return <><SemanaEmCristas dias={lista} />
    <p className="oficio-dica">{previsto > 0 ? `Na semana: ${horasEm(total)} trabalhadas de ${horasEm(previsto)} previstas.` : `Na semana: ${horasEm(total)} trabalhadas.`}{previsto > 0 && total > previsto ? ` Horas extras: ${horasEm(total - previsto)}, que valem na mesma proporção.` : ''}</p></>;
}

/**
 * O módulo Ofício (ADR-008): o relógio do turno no alto e três abas. Hoje (anotações da profissão e como foi o dia), Semana (horas,
 * mês, banco de horas e padrões) e Ajustes (ofício, jornada, campos, exceções). A área é sempre Fogo › Profissão; os pontos vêm
 * das horas trabalhadas.
 */
export function PaginaOficio() {
  const id = useId();
  const [params, setParams] = useSearchParams();
  const jobs = useAppStore(state => state.workJobs), excecoes = useAppStore(state => state.workExceptions);
  const [cadastrando, setCadastrando] = useState(false), [editando, setEditando] = useState(false), [excecaoAberta, setExcecaoAberta] = useState(false);
  const [apagar, setApagar] = useState(false), [mensagem, setMensagem] = useState(''), [campos, setCampos] = useState(false);
  const escolhido = jobs.find(item => item.id === params.get('id')) ?? jobs.find(item => !item.encerramento) ?? jobs[0];
  const hoje = new Date(), ano = hoje.getFullYear();
  useCalendarioLocal();
  const store = useAppStore.getState;
  const pedida = ABAS.find(item => item.id === params.get('aba'))?.id ?? 'hoje', abas = ABAS.filter(item => item.id !== 'hoje' || !escolhido?.encerramento), aba: Aba = abas.some(item => item.id === pedida) ? pedida : 'semana';
  const irPara = (outra: Aba) => setParams({ ...(params.get('id') ? { id: params.get('id')! } : {}), ...(outra === 'hoje' ? {} : { aba: outra }) }, { replace: true, preventScrollReset: true });

  if (cadastrando || (editando && escolhido)) return <AppLayout><div className="elemental-system oficio">
    <CadastroDoOficio editando={editando ? escolhido : undefined} aoCancelar={() => { setCadastrando(false); setEditando(false); }}
      aoSalvar={(entrada, valeDesde) => {
        if (editando && escolhido) { store().updateOficio(escolhido.id, entrada, valeDesde); setMensagem(valeDesde > chaveDoDia(new Date()) ? 'Ofício atualizado. A nova jornada vale a partir de ' + dataCurta(valeDesde) + '.' : 'Ofício atualizado. Mudanças de jornada e esforço valem daqui para a frente.'); }
        else { const criado = store().addOficio(entrada); setParams({ id: criado.id }, { replace: true }); setMensagem('Ofício cadastrado. Ele já está nos Ciclos.'); }
        setCadastrando(false); setEditando(false);
      }} />
  </div></AppLayout>;

  return <AppLayout>
    <div className="elemental-system oficio">
      <nav aria-label="Navegação do Ofício"><Link className="ds-elo" to={areaHref('fogo', AREA_PROFISSAO)}><ArrowLeft size={16} aria-hidden="true" />Profissão</Link></nav>
      <header className="ds-topo-guia">
        <h1>Ofício</h1>
        <p>{escolhido ? [escolhido.profissao.texto, escolhido.empresa].filter(Boolean).join(' · ') : 'Seu trabalho, a jornada e os turnos. Cada hora trabalhada rende pontos em Fogo, na área Profissão.'}</p>
      </header>
      <p className="oficio-mensagem" role="status">{mensagem}</p>

      {!escolhido ? <section className="ds-convite" aria-labelledby={`${id}-vazio`}>
        <i className="ds-convite-medalhao" aria-hidden="true"><Briefcase size={28} /></i>
        <h2 id={`${id}-vazio`}>Sem ofício no momento</h2>
        <p>Tudo bem: aposentado, entre trabalhos ou estudando. Nada é cobrado. Quando houver um trabalho, cadastre para ver a jornada nos Ciclos e somar as horas.</p>
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setCadastrando(true)}><Plus size={16} aria-hidden="true" />Cadastrar um ofício</button>
      </section> : <>
        {jobs.length > 1 && <div className="ds-fichas ds-fichas--linha oficio-meses" role="group" aria-label="Seus ofícios">
          {jobs.map(item => <button key={item.id} type="button" aria-pressed={item.id === escolhido.id} onClick={() => setParams({ id: item.id, ...(aba === 'hoje' ? {} : { aba }) }, { replace: true, preventScrollReset: true })}>{`${item.profissao.texto}${item.empresa ? ` · ${item.empresa}` : ''}${item.encerramento ? ' (encerrado)' : ''}`}</button>)}</div>}

        {!escolhido.encerramento && <TurnoDeHoje key={escolhido.id} oficio={escolhido} />}

        <Abas rotulo="Partes do Ofício" base={`${id}-parte`} ativa={aba} aoMudar={irPara} abas={abas} />
        <div role="tabpanel" aria-labelledby={`${id}-parte-aba-${aba}`} className="oficio-painel">
          {aba === 'hoje' && <>
            <CamposDoDia key={escolhido.id} oficio={escolhido} aoPersonalizar={() => setCampos(true)} />
            <ComoFoiODia key={`dia-${escolhido.id}`} oficio={escolhido} />
          </>}
          {aba === 'semana' && <>
            <section className="ds-moldura" aria-labelledby={`${id}-semana`}>
              <h2 id={`${id}-semana`} className="ds-titulo-ornado">Semana</h2>
              <SemanaDoOficio oficio={escolhido} />
            </section>
            <MesDoOficio oficio={escolhido} />
            <BancoDeHorasDoOficio oficio={escolhido} />
            <PadroesDoOficio oficio={escolhido} />
          </>}
          {aba === 'ajustes' && <>
            <section aria-labelledby={`${id}-ficha`} className="oficio-ficha ds-moldura">
              <h2 id={`${id}-ficha`} className="ds-titulo-ornado">{escolhido.profissao.texto}</h2>
              <p>{[escolhido.cargo, escolhido.empresa, escolhido.ramo].filter(Boolean).join(' · ') || 'Sem empresa informada'}</p>
              <p className="oficio-dica">{VINCULOS.find(item => item[0] === escolhido.vinculo)?.[1]} · {MODALIDADES.find(item => item[0] === escolhido.modalidade)?.[1]}
                {tempoDeCasa(escolhido.entrada, hoje) ? ` · ${tempoDeCasa(escolhido.entrada, hoje)} de casa` : ''}</p>
              {escolhido.encerramento && <p className="oficio-dica">Encerrado em {dataCurta(escolhido.encerramento)}. O histórico fica.
                <button type="button" className="ds-elo" onClick={() => { store().reabrirOficio(escolhido.id); setMensagem('Ofício reaberto.'); }}>Reabrir</button></p>}
              <div className="oficio-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditando(true)}><PencilLine size={16} aria-hidden="true" />Editar</button></div>
            </section>
            <JornadasDoOficio oficio={escolhido} />
            <section className="ds-moldura" aria-labelledby={`${id}-campos`}>
              <h2 id={`${id}-campos`} className="ds-titulo-ornado">Campos do trabalho</h2>
              <p className="oficio-dica">{camposDo(escolhido).length ? camposDo(escolhido).map(campo => campo.nome).join(' · ') : 'Nenhum campo por enquanto.'}</p>
              <div className="oficio-acoes oficio-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setCampos(true)}>Escolher os campos</button></div>
            </section>
            <section className="ds-moldura" aria-labelledby={`${id}-excecoes`}>
              <h2 id={`${id}-excecoes`} className="ds-titulo-ornado">Exceções</h2>
              {!excecaoAberta && <div className="oficio-acoes oficio-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setExcecaoAberta(true)}><Plus size={16} aria-hidden="true" />Adicionar</button></div>}
              {excecaoAberta && <NovaExcecao oficioId={escolhido.id} aoFechar={() => setExcecaoAberta(false)} />}
              {(() => {
                const dele = excecoes.filter(item => item.oficioId === escolhido.id).sort((a, b) => a.de < b.de ? 1 : -1);
                return dele.length === 0 ? <p className="oficio-dica">Nenhuma exceção. Os feriados nacionais já entram como folga; se você trabalha em um, adicione “Feriado” marcando que trabalha.</p>
                  : <ul className="oficio-lista">{dele.map(item => <li key={item.id}><span>{resumoDaExcecao(item)}</span>
                    <button type="button" className="ds-elo" aria-label={`Remover: ${resumoDaExcecao(item)}`} onClick={() => store().removeExcecao(item.id)}><Trash2 size={14} aria-hidden="true" />Remover</button></li>)}</ul>;
              })()}
              <details className="oficio-feriados"><summary>Feriados nacionais de {ano}</summary>
                <ul>{feriadosDoAno(ano).map(item => <li key={item.dia}>{dataCurta(item.dia)} · {item.nome}{item.facultativo ? ' (ponto facultativo)' : ''}</li>)}</ul>
                {escolhido.cidade
                  ? <><h3>{escolhido.cidade.nome} ({escolhido.cidade.uf})</h3>
                    {feriadosLocaisDoAno(escolhido.cidade.ibge, ano).length
                      ? <ul>{feriadosLocaisDoAno(escolhido.cidade.ibge, ano).map(item => <li key={`${item.origem}-${item.dia}-${item.nome}`}>{dataCurta(item.dia)} · {item.nome} ({item.origem === 'cidade' ? 'municipal' : 'estadual'})</li>)}</ul>
                      : <p className="oficio-dica">Sem feriados estaduais ou municipais na base para essa cidade.</p>}
                    <p className="oficio-dica">A base é pública e incompleta, e as datas se repetem todo ano. Se faltar um feriado ou algum estiver errado, cadastre à mão em Exceções.</p></>
                  : <p className="oficio-dica">Informe a cidade em Editar para ver os feriados do seu estado e da sua cidade. Você também pode cadastrá-los à mão.</p>}</details>
            </section>
            <section aria-labelledby={`${id}-desloc`}>
              <div className="oficio-desloc" aria-disabled="true" data-desativado>
                <Car size={22} aria-hidden="true" />
                <div><h2 id={`${id}-desloc`}>Deslocamento: em breve</h2><p>O caminho até o trabalho vai poder render pontos em Terra, na área Logística. Ainda não está ativo.</p></div>
              </div>
            </section>

            <section className="oficio-perigo" aria-label="Encerrar ou apagar">
              {!escolhido.encerramento && <button type="button" className="ds-elo" onClick={() => { store().encerrarOficio(escolhido.id, chaveDoDia(new Date())); setMensagem('Ofício encerrado hoje. O ciclo para e o histórico fica.'); }}>Saí dessa empresa</button>}
              <button type="button" className="ds-elo" onClick={() => setApagar(true)}><Trash2 size={16} aria-hidden="true" />Apagar este ofício</button>
            </section>
            <p className="oficio-dica"><button type="button" className="ds-elo" onClick={() => setCadastrando(true)}><Plus size={14} aria-hidden="true" />Outro ofício</button></p>
          </>}
        </div>
        {campos && <EscolherCampos oficio={escolhido} aoFechar={() => setCampos(false)} />}
      </>}
      <AlertDialog open={apagar} onOpenChange={setApagar}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Apagar este ofício?</AlertDialogTitle>
          <AlertDialogDescription>Os turnos e as exceções dele são apagados e o ciclo sai dos Ciclos. Os pontos que já entraram ficam.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Manter</AlertDialogCancel>
            <AlertDialogAction data-tipo="perigo" onClick={() => { if (escolhido) store().removeOficio(escolhido.id); setApagar(false); setMensagem('Ofício apagado.'); }}>Apagar</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
    </div>
  </AppLayout>;
}

export default PaginaOficio;
