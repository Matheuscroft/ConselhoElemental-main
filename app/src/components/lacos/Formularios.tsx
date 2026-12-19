import { createElement, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { somarDias } from '@/lib/lacos/datas';
import { ideiasPara } from '@/lib/lacos/regras';
import {
  CIRCULOS, RITMOS, RITMO_SUGERIDO, TIPOS_DE_MOMENTO, gruposDe, ideiasDe, nomeDoRitmo, pessoasDe,
  type Circulo, type DataAnual, type DiasDoRitmo, type OutraData, type Ritmo, type TipoDeMomento,
} from '@/lib/lacos/tipos';
import { useAppStore } from '@/stores/appStore';
import { CORES, SIMBOLOS, criarEncargoDoLacos, iconeDo, useLacos, type PedidoDeJanela } from './comum';
import { Escolha } from './Pecas';
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';

const Erro = ({ texto }: { texto: string }) => texto ? <p className="lacos-erro" role="alert">{texto}</p> : null;
const alternarEm = (lista: string[], id: string) => lista.includes(id) ? lista.filter(item => item !== id) : [...lista, id];

interface Turma { pessoas: string[]; grupoId?: string }

/** Escolher um grupo marca todos os membros; dá para desmarcar quem não foi. */
function ComQuem({ turma, aoMudar }: { turma: Turma; aoMudar: (turma: Turma) => void }) {
  const { itens } = useLacos();
  const visiveis = pessoasDe(itens).filter(p => !p.guardada || turma.pessoas.includes(p.id));
  const grupos = gruposDe(itens).filter(g => !g.guardado || g.id === turma.grupoId);
  if (!visiveis.length) return <p className="lacos-nota">Ainda não há pessoas. Feche esta janela e adicione alguém em Pessoas.</p>;
  return <>
    {grupos.length > 0 && <Escolha legenda="Com um grupo" varias marcadas={turma.grupoId ? [turma.grupoId] : []}
      opcoes={grupos.map(g => ({ id: g.id, nome: g.nome, icone: createElement(iconeDo(g.simbolo), { size: 16, 'aria-hidden': true }) }))}
      aoAlternar={id => aoMudar(turma.grupoId === id ? { pessoas: [], grupoId: undefined }
        : { grupoId: id, pessoas: visiveis.filter(p => !p.guardada && grupos.find(g => g.id === id)!.membros.includes(p.id)).map(p => p.id) })} />}
    <Escolha legenda="Com quem" varias marcadas={turma.pessoas} opcoes={visiveis.map(p => ({ id: p.id, nome: p.apelido }))}
      aoAlternar={id => { const pessoas = alternarEm(turma.pessoas, id); aoMudar({ pessoas, grupoId: pessoas.length ? turma.grupoId : undefined }); }} />
  </>;
}

/** Os membros presentes de um grupo, para abrir a janela já marcada. */
function useTurmaInicial(pessoas?: string[], grupoId?: string): Turma {
  const { itens } = useLacos();
  const membros = gruposDe(itens).find(g => g.id === grupoId)?.membros.filter(id => pessoasDe(itens).some(p => p.id === id && !p.guardada));
  return { pessoas: pessoas ?? membros ?? [], grupoId };
}

/** Três toques: o quê, com quem e o dia. Tocar no dia já guarda. */
export function RegistrarMomento({ pedido, aoSalvar }: { pedido: Extract<PedidoDeJanela, { tipo: 'momento' }>; aoSalvar: () => void }) {
  const { hoje } = useLacos();
  const [tipo, setTipo] = useState<TipoDeMomento>(), [turma, setTurma] = useState(useTurmaInicial(pedido.pessoas, pedido.grupoId));
  const [outroDia, setOutroDia] = useState(false), [dia, setDia] = useState(''), [erro, setErro] = useState('');
  const [titulo, setTitulo] = useState(''), [lugar, setLugar] = useState(''), [nota, setNota] = useState('');
  const salvar = (quando: string) => {
    if (!tipo) return setErro('Escolha o que foi: rolê, visita, ligação…');
    if (!turma.pessoas.length) return setErro('Marque com quem foi.');
    if (!quando || quando > hoje) return setErro('Escolha um dia que já chegou. Para o futuro, use Combinar um rolê.');
    useAppStore.getState().guardarMomentoDoLacos({
      id: crypto.randomUUID(), kind: 'momento', tipo, situacao: 'aconteceu', dia: quando, ...turma,
      titulo: titulo.trim(), lugar: lugar.trim(), nota: nota.trim(),
    });
    aoSalvar();
  };
  return <form className="lacos-form" onSubmit={evento => { evento.preventDefault(); salvar(dia); }}>
    <Escolha legenda="O que foi" marcadas={tipo ? [tipo] : []} opcoes={Object.entries(TIPOS_DE_MOMENTO).map(([id, nome]) => ({ id, nome }))}
      aoAlternar={id => { setTipo(id as TipoDeMomento); setErro(''); }} />
    <ComQuem turma={turma} aoMudar={nova => { setTurma(nova); setErro(''); }} />
    <details><summary>Adicionar detalhes</summary><div className="lacos-form">
      <label className="ds-campo"><span>Título</span><input value={titulo} maxLength={80} onChange={e => setTitulo(e.target.value)} /></label>
      <label className="ds-campo"><span>Lugar</span><input value={lugar} maxLength={80} onChange={e => setLugar(e.target.value)} /></label>
      <label className="ds-campo"><span>Nota</span><textarea value={nota} maxLength={2000} onChange={e => setNota(e.target.value)} /></label>
    </div></details>
    <fieldset className="lacos-escolha"><legend>Quando (tocar em Hoje ou Ontem já guarda)</legend>
      <div className="lacos-tres">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => salvar(hoje)}>Hoje</button>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => salvar(somarDias(hoje, -1))}>Ontem</button>
        <button type="button" className="ds-botao" data-tipo="secundario" aria-expanded={outroDia} onClick={() => setOutroDia(!outroDia)}>Outro dia</button>
      </div>
    </fieldset>
    {outroDia && <div className="lacos-somar">
      <CampoDeData rotulo="Dia do momento" required max={hoje} value={dia} onChange={setDia} />
      <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    </div>}
    <Erro texto={erro} />
  </form>;
}

export function CombinarRole({ pedido, aoSalvar }: { pedido: Extract<PedidoDeJanela, { tipo: 'role' }>; aoSalvar: () => void }) {
  const lacos = useLacos(), { itens, momentos, hoje } = lacos;
  const antes = momentos.find(m => m.id === pedido.id);
  const daIdeia = ideiasDe(itens).find(i => i.id === pedido.ideiaId);
  const [ideiaId, setIdeiaId] = useState(daIdeia?.id);
  const [turma, setTurma] = useState(useTurmaInicial(antes?.pessoas ?? pedido.pessoas, antes?.grupoId ?? pedido.grupoId));
  const [tipo, setTipo] = useState<TipoDeMomento>(antes?.tipo ?? 'role');
  const [titulo, setTitulo] = useState(antes?.titulo ?? daIdeia?.titulo ?? ''), [dia, setDia] = useState(antes?.dia ?? somarDias(hoje, 7));
  const [hora, setHora] = useState(antes?.hora ?? ''), [lugar, setLugar] = useState(antes?.lugar ?? daIdeia?.lugar ?? ''), [erro, setErro] = useState('');
  const sugeridas = antes ? [] : ideiasPara(lacos, turma.pessoas).slice(0, 6);
  return <form className="lacos-form" onSubmit={evento => {
    evento.preventDefault();
    if (!turma.pessoas.length && tipo !== 'festa') return setErro('Marque com quem é o rolê.');
    if (!dia || dia < hoje) return setErro('Escolha um dia de hoje em diante.');
    useAppStore.getState().guardarMomentoDoLacos({
      ...antes, id: antes?.id ?? crypto.randomUUID(), kind: 'momento', tipo, situacao: 'combinado', ...turma, dia, hora, titulo: titulo.trim(), lugar: lugar.trim(),
    });
    const usada = ideiasDe(itens).find(i => i.id === ideiaId);
    if (usada) useAppStore.getState().guardarItemDoLacos({ ...usada, usadaEm: dia });
    aoSalvar();
  }}>
    <Escolha legenda="Tipo" marcadas={[tipo]} opcoes={(['role', 'visita', 'festa', 'viagem'] as const).map(id => ({ id, nome: TIPOS_DE_MOMENTO[id] }))} aoAlternar={id => setTipo(id as TipoDeMomento)} />
    <ComQuem turma={turma} aoMudar={nova => { setTurma(nova); setErro(''); }} />
    {sugeridas.length > 0 && <Escolha legenda="Das suas ideias" marcadas={ideiaId ? [ideiaId] : []} opcoes={sugeridas.map(i => ({ id: i.id, nome: i.titulo }))}
      aoAlternar={id => {
        const ideia = sugeridas.find(i => i.id === id)!;
        setIdeiaId(id); setTitulo(ideia.titulo); setLugar(ideia.lugar ?? '');
      }} />}
    <label className="ds-campo"><span>O que vai ser</span><input value={titulo} maxLength={80} placeholder="Ex.: café na praça" onChange={e => setTitulo(e.target.value)} /></label>
    <div className="lacos-duas">
      <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" required min={hoje} value={dia} onChange={setDia} /></label>
      <label className="ds-campo"><span>Hora (opcional)</span><CarrosselDeHora rotulo="Hora" opcional value={hora} onChange={setHora} /></label>
    </div>
    <label className="ds-campo"><span>Lugar (opcional)</span><input value={lugar} maxLength={80} onChange={e => setLugar(e.target.value)} /></label>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">{antes ? 'Salvar' : 'Combinar'}</button>
  </form>;
}

export function Remarcar({ id, aoSalvar }: { id: string; aoSalvar: () => void }) {
  const { momentos, hoje } = useLacos();
  const momento = momentos.find(m => m.id === id);
  const [dia, setDia] = useState(momento && momento.dia >= hoje ? momento.dia : '');
  if (!momento) return null;
  return <form className="lacos-form" onSubmit={evento => {
    evento.preventDefault();
    if (!dia || dia < hoje) return;
    useAppStore.getState().guardarMomentoDoLacos({ ...momento, dia, situacao: 'combinado' });
    aoSalvar();
  }}>
    <label className="ds-campo"><span>Novo dia</span><CampoDeData rotulo="Novo dia" required min={hoje} value={dia} onChange={setDia} /></label>
    <button type="submit" className="ds-botao" data-tipo="primario">Remarcar</button>
  </form>;
}

/** `soFrequencia`: o ritmo de um grupo é sempre de se encontrar. */
function CampoRitmo({ ritmo, aoMudar, soFrequencia }: { ritmo: Ritmo; aoMudar: (ritmo: Ritmo) => void; soFrequencia?: boolean }) {
  return <>
    <Escolha legenda="Ritmo" marcadas={[String(ritmo?.dias ?? 0)]} opcoes={[...RITMOS.map(r => ({ id: String(r.dias), nome: r.nome })), { id: '0', nome: 'Sem ritmo' }]}
      aoAlternar={id => aoMudar(id === '0' ? null : { dias: Number(id) as DiasDoRitmo, tipo: ritmo?.tipo ?? 'ver' })} />
    {ritmo && !soFrequencia && <Escolha legenda="Ritmo de" marcadas={[ritmo.tipo]} opcoes={[{ id: 'ver', nome: 'Se ver' }, { id: 'falar', nome: 'Se falar' }]}
      aoAlternar={tipo => aoMudar({ ...ritmo, tipo: tipo as 'ver' | 'falar' })} />}
  </>;
}

export function MudarRitmo({ id, aoSalvar }: { id: string; aoSalvar: () => void }) {
  const item = useLacos().itens.find(outro => outro.id === id);
  const [ritmo, setRitmo] = useState<Ritmo>(item && item.kind !== 'ideia' ? item.ritmo : null);
  if (!item || item.kind === 'ideia') return null;
  return <form className="lacos-form" onSubmit={evento => { evento.preventDefault(); useAppStore.getState().guardarItemDoLacos({ ...item, ritmo }); aoSalvar(); }}>
    <p className="lacos-nota">De quanto em quanto tempo você gostaria de estar perto? É só para lembrar você.</p>
    <CampoRitmo ritmo={ritmo} aoMudar={setRitmo} soFrequencia={item.kind === 'grupo'} />
    <button type="submit" className="ds-botao" data-tipo="primario">Salvar ritmo</button>
  </form>;
}

interface DataDigitada { dia: string; mes: string; ano: string }
const paraDigitar = (d?: DataAnual): DataDigitada => ({ dia: d ? String(d.dia) : '', mes: d ? String(d.mes) : '', ano: d?.ano ? String(d.ano) : '' });
/** `undefined` quando nada foi digitado, `null` quando não é uma data de verdade. */
function lerData({ dia, mes, ano }: DataDigitada): DataAnual | undefined | null {
  if (!dia && !mes && !ano) return undefined;
  const d = Number(dia), m = Number(mes), a = ano ? Number(ano) : undefined;
  const real = new Date(Date.UTC(a ?? 2000, m - 1, d));
  if (!d || !m || real.getUTCDate() !== d || real.getUTCMonth() !== m - 1 || (a !== undefined && (a < 1900 || a > new Date().getFullYear()))) return null;
  return a ? { dia: d, mes: m, ano: a } : { dia: d, mes: m };
}
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function CampoData({ legenda, valor, aoMudar }: { legenda: string; valor: DataDigitada; aoMudar: (valor: DataDigitada) => void }) {
  return <fieldset className="lacos-escolha"><legend>{legenda}</legend><div className="lacos-data">
    <input className="ds-campo-controle" inputMode="numeric" aria-label="Dia" placeholder="Dia" maxLength={2} value={valor.dia} onChange={e => aoMudar({ ...valor, dia: e.target.value.replace(/\D/g, '') })} />
    <Seletor rotulo="Mês" vazio="Mês" value={valor.mes} onChange={mes => aoMudar({ ...valor, mes })} opcoes={[{ valor: '', rotulo: 'Sem mês' }, ...MESES.map((nome, i) => ({ valor: String(i + 1), rotulo: nome }))]} />
    <input className="ds-campo-controle" inputMode="numeric" aria-label="Ano (opcional)" placeholder="Ano" maxLength={4} value={valor.ano} onChange={e => aoMudar({ ...valor, ano: e.target.value.replace(/\D/g, '') })} />
  </div></fieldset>;
}

/** Só o apelido e o círculo são obrigatórios. */
export function FormDePessoa({ pedido, aoSalvar }: { pedido: Extract<PedidoDeJanela, { tipo: 'pessoa' }>; aoSalvar: () => void }) {
  const { itens, hoje } = useLacos();
  const antes = pessoasDe(itens).find(p => p.id === pedido.id);
  const navigate = useNavigate(), trazida = pedido.sugestao;
  const [apelido, setApelido] = useState(antes?.apelido ?? trazida?.apelido.slice(0, 40) ?? '');
  const [circulo, setCirculo] = useState<Circulo | undefined>(antes?.circulo);
  const [mais, setMais] = useState(Boolean(antes || trazida)), [vinculo, setVinculo] = useState(antes?.vinculo ?? '');
  const [aniversario, setAniversario] = useState(paraDigitar(antes?.aniversario ?? trazida));
  const [datas, setDatas] = useState(() => (antes?.datas ?? []).map(d => ({ id: d.id, nome: d.nome, ...paraDigitar(d) })));
  // Sem mexer, vale a sugestão do círculo.
  const [escolhido, setRitmo] = useState<Ritmo | undefined>(antes ? antes.ritmo : undefined);
  const ritmo = escolhido !== undefined ? escolhido : circulo ? RITMO_SUGERIDO[circulo] : null;
  const [erro, setErro] = useState(''), [vistos, setVistos] = useState<'mes' | 'meses' | 'ano' | 'nao'>();
  const salvar = () => {
    if (!apelido.trim()) return setErro('Como você chama essa pessoa?');
    if (!circulo) return setErro('Escolha um círculo.');
    const nascimento = lerData(aniversario);
    if (nascimento === null) return setErro('Confira o aniversário: dia e mês, e o ano se souber.');
    const outras: OutraData[] = [];
    for (const d of datas) {
      const lida = lerData(d);
      if (lida === null || (lida && !d.nome.trim()) || (!lida && d.nome.trim())) return setErro('Cada data precisa de nome, dia e mês.');
      if (lida) outras.push({ id: d.id, nome: d.nome.trim(), ...lida });
    }
    const id = antes?.id ?? crypto.randomUUID(), loja = useAppStore.getState();
    const informada = vistos && vistos !== 'nao' ? { resposta: vistos, em: hoje } : antes?.ultimaVezInformada;
    loja.guardarItemDoLacos({ lembrar: [], guardada: false, ...antes, ultimaVezInformada: informada, id, kind: 'pessoa', apelido: apelido.trim(), circulo, ritmo, vinculo: vinculo.trim(), aniversario: nascimento, datas: outras });
    // Trazida do Temporal: o compromisso anual sai, para a data não aparecer duas vezes.
    if (trazida) loja.deleteCommitment(trazida.compromissoId);
    aoSalvar();
    if (!antes) navigate(`/lacos/pessoa/${id}`);
  };
  return <form className="lacos-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
    <label className="ds-campo"><span>Apelido</span><input value={apelido} maxLength={40} required onChange={e => setApelido(e.target.value)} /></label>
    <Escolha legenda="Círculo" opcoes={CIRCULOS} marcadas={circulo ? [circulo] : []} aoAlternar={id => setCirculo(id as Circulo)} />
    {!mais ? <>
      {circulo && <p className="lacos-nota">Ritmo sugerido: {nomeDoRitmo(ritmo).toLowerCase()}. Dá para trocar.</p>}
      <button type="button" className="ds-elo" onClick={() => setMais(true)}>Adicionar mais</button>
    </> : <>
      <label className="ds-campo"><span>Vínculo</span><input value={vinculo} maxLength={40} placeholder="Ex.: irmão, amiga da faculdade" onChange={e => setVinculo(e.target.value)} /></label>
      <CampoData legenda="Aniversário (o ano é opcional)" valor={aniversario} aoMudar={setAniversario} />
      {datas.map((d, i) => {
        const trocar = (parte: Partial<typeof d>) => setDatas(datas.map((outra, j) => j === i ? { ...outra, ...parte } : outra));
        return <div key={d.id} className="lacos-form lacos-caixa">
          <label className="ds-campo"><span>Nome da data</span><input value={d.nome} maxLength={40} placeholder="Ex.: começo do namoro" onChange={e => trocar({ nome: e.target.value })} /></label>
          <CampoData legenda="Quando" valor={d} aoMudar={trocar} />
          <button type="button" className="ds-elo" onClick={() => setDatas(datas.filter((_, j) => j !== i))}>Tirar esta data</button>
        </div>;
      })}
      <button type="button" className="ds-elo" onClick={() => setDatas([...datas, { id: crypto.randomUUID(), nome: '', ...paraDigitar() }])}>Somar outra data</button>
      <CampoRitmo ritmo={ritmo} aoMudar={setRitmo} />
    </>}
    {!antes && <Escolha legenda="Quando se viram pela última vez? (opcional)" marcadas={vistos ? [vistos] : []}
      opcoes={[{ id: 'mes', nome: 'Este mês' }, { id: 'meses', nome: 'Há alguns meses' }, { id: 'ano', nome: 'Há mais de um ano' }, { id: 'nao', nome: 'Não lembro' }]}
      aoAlternar={id => setVistos(id as 'mes' | 'meses' | 'ano' | 'nao')} />}
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">{antes ? 'Salvar' : 'Adicionar pessoa'}</button>
  </form>;
}

export function FormDeGrupo({ id, aoSalvar }: { id?: string; aoSalvar: () => void }) {
  const { itens } = useLacos();
  const antes = gruposDe(itens).find(g => g.id === id), navigate = useNavigate();
  const [nome, setNome] = useState(antes?.nome ?? ''), [simbolo, setSimbolo] = useState(antes?.simbolo ?? SIMBOLOS[0].id);
  const [cor, setCor] = useState(antes?.cor ?? CORES[0].id), [membros, setMembros] = useState(antes?.membros ?? []);
  const [ritmo, setRitmo] = useState<Ritmo>(antes?.ritmo ?? null), [erro, setErro] = useState('');
  const pessoas = pessoasDe(itens).filter(p => !p.guardada || membros.includes(p.id));
  return <form className="lacos-form" noValidate onSubmit={evento => {
    evento.preventDefault();
    if (!nome.trim()) return setErro('Dê um nome ao grupo.');
    const destino = antes?.id ?? crypto.randomUUID();
    useAppStore.getState().guardarItemDoLacos({ lembrar: [], ...antes, id: destino, kind: 'grupo', nome: nome.trim(), simbolo, cor, membros, ritmo });
    aoSalvar();
    if (!antes) navigate(`/lacos/grupo/${destino}`);
  }}>
    <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={40} required placeholder="Ex.: Turma do trabalho" onChange={e => setNome(e.target.value)} /></label>
    <Escolha legenda="Símbolo" marcadas={[simbolo]} aoAlternar={setSimbolo}
      opcoes={SIMBOLOS.map(s => ({ id: s.id, nome: s.nome, icone: createElement(s.Icone, { size: 16, 'aria-hidden': true }) }))} />
    <Escolha legenda="Cor" marcadas={[cor]} aoAlternar={setCor} opcoes={CORES.map(c => ({ ...c, icone: <span className="lacos-cor" aria-hidden="true" style={{ background: c.id }} /> }))} />
    {pessoas.length > 0 && <Escolha legenda="Quem faz parte" varias marcadas={membros} opcoes={pessoas.map(p => ({ id: p.id, nome: p.apelido }))} aoAlternar={p => setMembros(lista => alternarEm(lista, p))} />}
    <CampoRitmo ritmo={ritmo} aoMudar={setRitmo} soFrequencia />
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">{antes ? 'Salvar' : 'Criar grupo'}</button>
  </form>;
}

export function FormDeIdeia({ pedido, aoSalvar }: { pedido: Extract<PedidoDeJanela, { tipo: 'ideia' }>; aoSalvar: () => void }) {
  const { itens } = useLacos();
  const antes = ideiasDe(itens).find(i => i.id === pedido.id);
  const [titulo, setTitulo] = useState(antes?.titulo ?? ''), [lugar, setLugar] = useState(antes?.lugar ?? '');
  const [pessoas, setPessoas] = useState(antes?.pessoas ?? pedido.pessoas ?? []), [erro, setErro] = useState('');
  const opcoes = pessoasDe(itens).filter(p => !p.guardada || pessoas.includes(p.id));
  return <form className="lacos-form" noValidate onSubmit={evento => {
    evento.preventDefault();
    if (!titulo.trim()) return setErro('O que vocês querem fazer?');
    useAppStore.getState().guardarItemDoLacos({ ...antes, id: antes?.id ?? crypto.randomUUID(), kind: 'ideia', titulo: titulo.trim(), lugar: lugar.trim(), pessoas });
    aoSalvar();
  }}>
    <label className="ds-campo"><span>Um dia a gente vai…</span><input value={titulo} maxLength={80} required placeholder="Ex.: trilha da cachoeira" onChange={e => setTitulo(e.target.value)} /></label>
    <label className="ds-campo"><span>Lugar (opcional)</span><input value={lugar} maxLength={80} onChange={e => setLugar(e.target.value)} /></label>
    {opcoes.length > 0 && <Escolha legenda="Com quem (opcional)" varias marcadas={pessoas} opcoes={opcoes.map(p => ({ id: p.id, nome: p.apelido }))} aoAlternar={id => setPessoas(lista => alternarEm(lista, id))} />}
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">{antes ? 'Salvar' : 'Guardar ideia'}</button>
  </form>;
}

/** Um encargo comum, ligado à pessoa: pontua como qualquer outro. */
export function FormDeEncargo({ pessoaId, aoSalvar }: { pessoaId: string; aoSalvar: () => void }) {
  const [titulo, setTitulo] = useState(''), [dia, setDia] = useState(''), [erro, setErro] = useState('');
  const { hoje } = useLacos();
  return <form className="lacos-form" noValidate onSubmit={evento => {
    evento.preventDefault();
    if (!titulo.trim()) return setErro('O que precisa ser feito?');
    criarEncargoDoLacos(pessoaId, titulo.trim(), dia || undefined);
    aoSalvar();
  }}>
    <label className="ds-campo"><span>O que fazer</span><input value={titulo} maxLength={120} required placeholder="Ex.: ligar para o dentista com ela" onChange={e => setTitulo(e.target.value)} /></label>
    <label className="ds-campo"><span>Para quando (opcional)</span><CampoDeData rotulo="Para quando" min={hoje} value={dia} onChange={setDia} /></label>
    <Erro texto={erro} />
    <button type="submit" className="ds-botao" data-tipo="primario">Criar encargo</button>
  </form>;
}
