import { useId, useState } from 'react';
import { baixar } from '@/lib/mare/exportar';
import { chaveDoDia, dataDaChave, type Oficio } from '@/lib/oficio/jornada';
import { diasConcluidos, humorNosDiasDeJornada, padroesDaAutoavaliacao, paraCsv, paraJson, proximaConfra, type GrupoDePadrao } from '@/lib/oficio/padroes';
import { diferencaDoHumor } from '@/lib/arcadia/cruzamentos';
import { trabalhoDepoisDoSono } from '@/lib/repouso/padroes';
import { useAppStore } from '@/stores/appStore';
import '@/pages/oficio.css';

const ESCALA_FOCO = ['Enrolei bastante', 'Enrolei um pouco', 'Normal', 'Rendi bem', 'Rendi muito'];
const ESCALA_DESGASTE = ['Leve', 'Tranquilo', 'Normal', 'Cansativo', 'Exausto'];
const rotulo = (valor: number | null, escala: string[]) => valor === null ? '—' : `${valor.toLocaleString('pt-BR')} (${escala[Math.max(0, Math.min(4, Math.round(valor) - 1))].toLowerCase()})`;
const dataLonga = (chave: string) => dataDaChave(chave).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });

function Tabela({ titulo, grupos }: { titulo: string; grupos: GrupoDePadrao[] }) {
  if (!grupos.length) return null;
  return <div>
    <h3>{titulo}</h3>
    <ul className="oficio-lista">{grupos.map(grupo => <li key={grupo.id}>
      <span>{grupo.nome} · {grupo.dias} {grupo.dias === 1 ? 'dia' : 'dias'}: foco {rotulo(grupo.foco, ESCALA_FOCO)}, desgaste {rotulo(grupo.desgaste, ESCALA_DESGASTE)}</span></li>)}</ul>
  </div>;
}

/** Fase 3 do Ofício: aniversário de empresa, padrões da autoavaliação, humor da Maré nos dias de jornada longa e exportação. Só lê; não muda pontos. */
export function PadroesDoOficio({ oficio }: { oficio: Oficio }) {
  const id = useId();
  const habits = useAppStore(state => state.habits), mares = useAppStore(state => state.mares), sonos = useAppStore(state => state.sleepEntries);
  const turnos = useAppStore(state => state.workShifts), excecoes = useAppStore(state => state.workExceptions);
  const [nota, setNota] = useState(false), [categoria, setCategoria] = useState(false), [campos, setCampos] = useState(false);
  const habit = habits.find(item => item.sourceModule === 'modulo_oficio' && item.sourceRefId === oficio.id);
  const dias = diasConcluidos(habit?.completions ?? []);
  const padroes = padroesDaAutoavaliacao(dias), humor = humorNosDiasDeJornada(mares, dias);
  const sono = trabalhoDepoisDoSono(sonos.filter(item => item.tipo === 'noite'), dias);
  const depoisDoSono = ([['foco', sono.foco], ['desgaste', sono.desgaste]] as const).flatMap(([nome, item]) => item ? [{ nome, item }] : []);
  const confra = proximaConfra(oficio.confra, new Date());
  const exportar = (formato: 'csv' | 'json') => {
    const opcoes = { incluirNota: nota, incluirCategoria: categoria, incluirCampos: campos }, nome = `oficio-${chaveDoDia(new Date())}`;
    if (formato === 'csv') baixar(`${nome}.csv`, paraCsv(oficio, turnos, dias, excecoes, opcoes), 'text/csv');
    else baixar(`${nome}.json`, paraJson(oficio, turnos, dias, excecoes, opcoes), 'application/json');
  };
  return <section className="ds-moldura" aria-labelledby={`${id}-padroes`}>
    <h2 id={`${id}-padroes`} className="ds-titulo-ornado">Padrões e dados</h2>
    {confra && <p className="oficio-janela">{confra.hoje ? 'Hoje é a confraternização da empresa.' : `Confraternização da empresa: ${dataLonga(confra.dia)} (em ${confra.emDias} ${confra.emDias === 1 ? 'dia' : 'dias'}).`}</p>}
    {padroes.porDiaDaSemana.length + padroes.porDuracao.length > 0
      ? <><Tabela titulo="Por dia da semana" grupos={padroes.porDiaDaSemana} /><Tabela titulo="Por duração da jornada" grupos={padroes.porDuracao} /></>
      : <p className="oficio-dica">Os padrões aparecem com pelo menos 3 dias avaliados no mesmo grupo (hoje: {padroes.avaliados}). Avalie o dia depois de concluir.</p>}
    {humor.length > 0 && <div><h3>Humor na Maré</h3>
      <ul className="oficio-lista">{humor.map(item => <li key={item.id}><span>{item.nome}: humor médio {item.mediaCom.toLocaleString('pt-BR')} contra {item.mediaSem.toLocaleString('pt-BR')} nos outros dias ({item.diasCom} e {item.diasSem} dias).</span></li>)}</ul></div>}
    {depoisDoSono.length > 0 && <div><h3>Sono no Repouso</h3>
      <ul className="oficio-lista">{depoisDoSono.map(({ nome, item }) => <li key={nome}><span>Depois de uma noite na meta: {nome} {diferencaDoHumor(item)} ({item.diasCom} dias, contra {item.diasSem} depois de noite curta).</span></li>)}</ul></div>}
    <p className="oficio-dica">Isso é coincidência, não causa, e nada aqui muda a pontuação.</p>
    <div role="group" aria-label="Exportar" className="oficio-exportar">
      <label className="oficio-marca"><input type="checkbox" checked={nota} onChange={evento => setNota(evento.target.checked)} />Incluir as notas do dia</label>
      <label className="oficio-marca"><input type="checkbox" checked={categoria} onChange={evento => setCategoria(evento.target.checked)} />Incluir a categoria dos afastamentos</label>
      <label className="oficio-marca"><input type="checkbox" checked={campos} onChange={evento => setCampos(evento.target.checked)} />Incluir as anotações do trabalho</label>
      <div className="oficio-acoes"><button type="button" className="ds-elo" onClick={() => exportar('csv')}>Baixar CSV</button><button type="button" className="ds-elo" onClick={() => exportar('json')}>Baixar JSON</button></div>
    </div>
  </section>;
}
