import { useMemo, useState } from 'react';
import { Archive, Check, History, Pencil, Plus, Trash2 } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { catalogoVisivel, itemDoCatalogo } from '@/lib/espelho/catalogo';
import { linhaDaLua } from '@/lib/espelho/lua';
import { diasDaManutencao, diasDoCiclo, ofertaDeAjuste, relogioDaManutencao } from '@/lib/espelho/relogio';
import { MAX_DIAS, MIN_DIAS, nomeDaSubarea, profissionaisDe, SUBAREAS_DO_ESPELHO, SUBAREA_CABELO, type AjustesDoEspelho, type Manutencao, type QuemFaz } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { useDescartarFotosDoEspelho } from './Fotos';
import { FolhaDoServico, ServicosDaManutencao } from './Servicos';
import '@/pages/liceu.css';
import '@/pages/espelho.css';

/** A aba Manutenções: cada cuidado "a cada N dias, contando da última vez", com o relógio, o "Fiz" e a média real. */
export function Manutencoes({ ajustes }: { ajustes: AjustesDoEspelho }) {
  const itens = useAppStore(state => state.espelhoItens);
  const lista = useMemo(() => itens.filter((item): item is Manutencao => item.kind === 'manutencao'), [itens]);
  const [editando, setEditando] = useState<Manutencao | 'nova' | null>(null), [mostrarArquivadas, setMostrarArquivadas] = useState(false);
  const ativas = lista.filter(item => !item.arquivado), arquivadas = lista.filter(item => item.arquivado);
  return <>
    <section className="ds-moldura" aria-labelledby="espelho-manutencoes">
      <h2 id="espelho-manutencoes" className="ds-titulo-ornado">Manutenções</h2>
      {ativas.length ? <ul className="liceu-lista liceu-fios">{ativas.map(item => <li key={item.id}><LinhaDaManutencao manutencao={item} lua={ajustes.lua} aoEditar={() => setEditando(item)} /></li>)}</ul>
        : <div className="ds-convite"><p>Nenhum cuidado ainda. Escolha o corte, a barba ou a unha e o Espelho conta os dias desde a última vez.</p></div>}
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo={ativas.length ? 'secundario' : 'primario'} onClick={() => setEditando('nova')}><Plus size={16} aria-hidden="true" />Novo cuidado</button>
        {arquivadas.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setMostrarArquivadas(!mostrarArquivadas)}><Archive size={16} aria-hidden="true" />{mostrarArquivadas ? 'Esconder' : 'Ver'} arquivados ({arquivadas.length})</button>}
      </div>
      {mostrarArquivadas && <ul className="liceu-lista liceu-fios">{arquivadas.map(item => <li key={item.id} className="espelho-linha">
        <div><strong>{item.titulo}</strong><small>Arquivado · o histórico fica guardado</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => useAppStore.getState().arquivarManutencao(item.id, false)}>Voltar a usar</button>
      </li>)}</ul>}
    </section>
    {editando && <FolhaDaManutencao manutencao={editando === 'nova' ? null : editando} ajustes={ajustes} aoFechar={() => setEditando(null)} />}
  </>;
}

function LinhaDaManutencao({ manutencao, lua, aoEditar }: { manutencao: Manutencao; lua: boolean; aoEditar: () => void }) {
  const habits = useAppStore(state => state.habits);
  const [outroDia, setOutroDia] = useState(false), [historico, setHistorico] = useState(false), [servico, setServico] = useState(false), [erro, setErro] = useState('');
  const comProfissional = manutencao.quem === 'profissional';
  const hoje = dailyDateKey(new Date()), doCiclo = diasDoCiclo(habits, manutencao.id), relogio = relogioDaManutencao(manutencao, doCiclo, hoje);
  const oferta = ofertaDeAjuste(manutencao, relogio), dias = diasDaManutencao(manutencao, doCiclo).reverse();
  const daLua = manutencao.tipo === 'corte-de-cabelo' ? linhaDaLua(lua, new Date()) : null;
  return <div className="espelho-manutencao" data-estado={relogio.estado}>
    <div>
      <strong>{manutencao.titulo}</strong>
      <small>A cada {manutencao.cadaDias} dias · {manutencao.quem === 'profissional' ? 'com profissional' : 'em casa'} · {nomeDaSubarea(manutencao.subarea)}</small>
      <small>{relogio.texto}</small>
      {relogio.mediaReal !== null && <small>Você costuma fazer a cada {relogio.mediaReal} dias.{oferta !== null && <>{' '}
        <button type="button" className="ds-elo" onClick={() => useAppStore.getState().updateManutencao(manutencao.id, { titulo: manutencao.titulo, cadaDias: oferta, subarea: manutencao.subarea, quem: manutencao.quem, ultimaVez: manutencao.ultimaVez, tipo: manutencao.tipo })}>Usar {oferta} dias</button></>}</small>}
      {daLua && <small className="espelho-lua">{daLua}</small>}
    </div>
    <div className="liceu-acoes">
      <button type="button" className="ds-botao" data-tipo={relogio.estado === 'atrasado' || relogio.estado === 'hoje' ? 'primario' : 'secundario'}
        onClick={() => { if (comProfissional) setServico(true); else setErro(tentar(() => useAppStore.getState().fazerManutencao(manutencao.id))); }}><Check size={16} aria-hidden="true" />{comProfissional ? 'Fui' : 'Fiz hoje'}</button>
      {!comProfissional && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setOutroDia(true)}>Outro dia</button>}
      {dias.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" aria-expanded={historico} onClick={() => setHistorico(!historico)}><History size={16} aria-hidden="true" />Histórico</button>}
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ajustar ${manutencao.titulo}`} onClick={aoEditar}><Pencil size={16} aria-hidden="true" /></button>
    </div>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {comProfissional && <ServicosDaManutencao manutencao={manutencao} />}
    {historico && <ul className="espelho-historico" aria-label={`Histórico de ${manutencao.titulo}`}>{dias.slice(0, 12).map(dia => <li key={dia}>
      <span>{dataCurta(dia)}</span>
      {doCiclo.includes(dia) ? <button type="button" className="ds-elo" onClick={() => useAppStore.getState().desfazerManutencao(manutencao.id, dia)}>Desfazer</button> : <small>Antes do app</small>}
    </li>)}</ul>}
    {outroDia && <FolhaDeOutroDia manutencao={manutencao} aoFechar={() => setOutroDia(false)} />}
    {servico && <FolhaDoServico manutencao={manutencao} aoFechar={() => setServico(false)} />}
  </div>;
}

/** "Fiz em outro dia": só a data. Um por dia; o ciclo paga a base 5 e o relógio recomeça dela. */
function FolhaDeOutroDia({ manutencao, aoFechar }: { manutencao: Manutencao; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), [dia, setDia] = useState(hoje), [erro, setErro] = useState('');
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu espelho ds-folha espelho-folha">
      <SheetHeader><SheetTitle>{manutencao.titulo}</SheetTitle><SheetDescription>Em que dia você fez? O relógio conta os dias a partir dele.</SheetDescription></SheetHeader>
      <form className="liceu-form espelho-folha-corpo" onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => useAppStore.getState().fazerManutencao(manutencao.id, dia)); setErro(falha); if (!falha) aoFechar(); }}>
        <label className="ds-campo"><span>Quando</span><CampoDeData rotulo="Quando" value={dia} max={hoje} required onChange={setDia} /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">Registrar</button>
      </form>
    </SheetContent>
  </Sheet>;
}

const QUEM: ReadonlyArray<{ id: QuemFaz; rotulo: string }> = [{ id: 'casa', rotulo: 'Em casa' }, { id: 'profissional', rotulo: 'Com profissional' }];

/** Novo cuidado (do catálogo ou da pessoa) ou o ajuste de um que existe: nome, "a cada N dias", quem faz e a última vez. */
function FolhaDaManutencao({ manutencao, ajustes, aoFechar }: { manutencao: Manutencao | null; ajustes: AjustesDoEspelho; aoFechar: () => void }) {
  const itens = useAppStore(state => state.espelhoItens), descartar = useDescartarFotosDoEspelho();
  const jaTem = new Set(itens.filter((item): item is Manutencao => item.kind === 'manutencao' && !item.arquivado).map(item => item.tipo));
  const sugestoes = catalogoVisivel(ajustes.interruptores).filter(item => !jaTem.has(item.id));
  const [tipo, setTipo] = useState(manutencao?.tipo ?? (sugestoes[0]?.id ?? 'outra'));
  const inicial = manutencao ?? (itemDoCatalogo(tipo) ? { titulo: itemDoCatalogo(tipo)!.titulo, cadaDias: itemDoCatalogo(tipo)!.cadaDias, subarea: itemDoCatalogo(tipo)!.subarea, quem: itemDoCatalogo(tipo)!.quem, ultimaVez: undefined } : null);
  const [titulo, setTitulo] = useState(inicial?.titulo ?? ''), [cada, setCada] = useState(String(inicial?.cadaDias ?? 30)), [subarea, setSubarea] = useState(inicial?.subarea ?? SUBAREA_CABELO);
  const [quem, setQuem] = useState<QuemFaz>(inicial?.quem ?? 'casa'), [ultima, setUltima] = useState(manutencao?.ultimaVez ?? ''), [erro, setErro] = useState('');
  const [profissional, setProfissional] = useState(manutencao?.profissionalId ?? 'nenhum');
  const profissionais = profissionaisDe(itens).filter(item => !item.arquivado || item.id === manutencao?.profissionalId);
  const escolher = (id: string) => {
    const item = itemDoCatalogo(id);
    setTipo(id);
    if (item) { setTitulo(item.titulo); setCada(String(item.cadaDias)); setSubarea(item.subarea); setQuem(item.quem); } else { setTitulo(''); setCada('30'); }
  };
  const salvar = () => {
    const falha = tentar(() => {
      const entrada = { titulo, cadaDias: Number(cada), subarea, quem, ultimaVez: ultima || null, tipo: manutencao?.tipo ?? tipo };
      const salva = manutencao ? (useAppStore.getState().updateManutencao(manutencao.id, entrada), manutencao) : useAppStore.getState().addManutencao(entrada);
      const escolhido = quem === 'profissional' && profissional !== 'nenhum' ? profissional : null;
      if (escolhido !== (salva.profissionalId ?? null)) useAppStore.getState().definirProfissionalDaManutencao(salva.id, escolhido);
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu espelho ds-folha espelho-folha">
      <SheetHeader><SheetTitle>{manutencao ? 'Ajustar o cuidado' : 'Novo cuidado'}</SheetTitle><SheetDescription>Conta os dias da última vez que você fez. Passar do prazo não tira ponto.</SheetDescription></SheetHeader>
      <form className="liceu-form espelho-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        {!manutencao && <fieldset className="ds-campo"><legend>Começar por</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Cuidados sugeridos">
            {sugestoes.map(item => <button key={item.id} type="button" aria-pressed={tipo === item.id} onClick={() => escolher(item.id)}>{item.titulo}</button>)}
            <button type="button" aria-pressed={tipo === 'outra'} onClick={() => escolher('outra')}>Outro cuidado</button>
          </div></fieldset>}
        <label className="ds-campo"><span>Cuidado</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={80} placeholder="Corte de cabelo" /></label>
        <label className="ds-campo"><span>A cada quantos dias</span><input type="number" inputMode="numeric" min={MIN_DIAS} max={MAX_DIAS} value={cada} onChange={e => setCada(e.target.value)} /><small>Um ponto de partida: troque pelo seu ritmo.</small></label>
        <fieldset className="ds-campo"><legend>Quem faz</legend>
          <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Quem faz">
            {QUEM.map(opcao => <button key={opcao.id} type="button" role="radio" aria-checked={quem === opcao.id} onClick={() => setQuem(opcao.id)}>{opcao.rotulo}</button>)}
          </div></fieldset>
        {quem === 'profissional' && <label className="ds-campo"><span>Profissional de sempre</span><Seletor rotulo="Profissional de sempre" value={profissional} onChange={setProfissional}
          opcoes={[{ valor: 'nenhum', rotulo: 'Nenhum por enquanto' }, ...profissionais.map(item => ({ valor: item.id, rotulo: item.nome }))]} /><small>Cadastre na aba Profissionais. O "Fui" já sugere este.</small></label>}
        {(manutencao ? manutencao.tipo === 'outra' : tipo === 'outra') && <label className="ds-campo"><span>Onde fica</span><Seletor rotulo="Onde fica" value={subarea} onChange={setSubarea} opcoes={SUBAREAS_DO_ESPELHO.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>}
        <label className="ds-campo"><span>Última vez (opcional)</span><CampoDeData rotulo="Última vez" value={ultima} max={dailyDateKey(new Date())} vazio="Não sei" onChange={setUltima} /><small>Se já fez antes de usar o app. Não paga pontos; só acerta o relógio.</small></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {manutencao && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().arquivarManutencao(manutencao.id, true); aoFechar(); }}><Archive size={16} aria-hidden="true" />Arquivar</button>}
          {manutencao && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => {
            if (!window.confirm('Tirar este cuidado e os serviços dele, com as fotos? Os pontos já pagos ficam.')) return;
            descartar(useAppStore.getState().removerManutencao(manutencao.id)); aoFechar();
          }}><Trash2 size={16} aria-hidden="true" />Tirar o cuidado</button>}
        </div>
      </form>
    </SheetContent>
  </Sheet>;
}
