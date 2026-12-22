import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Abas } from '@/components/ui/Abas';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import {
  CATEGORIAS_DE_PECA, CUIDADOS_DA_PECA, ESTACOES_DA_PECA, OCASIOES, SAIDAS, diarioDe, idDoUso, nomeNaLista, pecasParadas, ultimoUsoPorPeca,
  type CuidadoDaPeca,
} from '@/lib/espelho/guarda-roupa';
import type { Desejo, Look, Peca, Uso } from '@/lib/espelho/tipos';
import { TIPOS_DE_MOMENTO } from '@/lib/lacos/tipos';
import { useAppStore } from '@/stores/appStore';
import { CampoDeFotos, FotoDoEspelho, useDescartarFotosDoEspelho } from './Fotos';
import { emCentavos, reais } from './Servicos';
import '@/pages/liceu.css';
import '@/pages/espelho.css';

const SEM = 'nenhum';
const ABAS = [{ id: 'pecas', rotulo: 'Peças' }, { id: 'looks', rotulo: 'Looks' }, { id: 'diario', rotulo: 'Diário' }, { id: 'desejos', rotulo: 'Desejos' }] as const;
type Sub = (typeof ABAS)[number]['id'];
const opcoes = (lista: ReadonlyArray<{ id: string; nome: string }>) => lista.map(item => ({ valor: item.id, rotulo: item.nome }));
const comNenhum = (lista: ReadonlyArray<{ id: string; nome: string }>, rotulo: string) => [{ valor: SEM, rotulo }, ...opcoes(lista)];
const ou = (valor: string) => valor === SEM ? undefined : valor;

/** A aba Guarda-roupa: peças, looks, o diário do que vesti e a lista de desejos. Só registra; nada paga. */
export function GuardaRoupa() {
  const itens = useAppStore(state => state.espelhoItens);
  const [sub, setSub] = useState<Sub>('pecas');
  const todas = useMemo(() => itens.filter((item): item is Peca => item.kind === 'peca'), [itens]);
  return <>
    <Abas abas={ABAS} ativa={sub} aoMudar={setSub} rotulo="Partes do guarda-roupa" base="roupa" />
    <div role="tabpanel" id="roupa-painel" aria-labelledby={`roupa-aba-${sub}`}>
      {sub === 'pecas' ? <Pecas todas={todas} /> : sub === 'looks' ? <Looks todas={todas} /> : sub === 'diario' ? <Diario todas={todas} /> : <Desejos />}
    </div>
  </>;
}

function Folha({ titulo, descricao, aoFechar, aoSalvar, erro, salvar = 'Salvar', children, extra }: {
  titulo: string; descricao: string; aoFechar: () => void; aoSalvar: () => void; erro: string; salvar?: string; children: ReactNode; extra?: ReactNode;
}) {
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu espelho ds-folha espelho-folha">
      <SheetHeader><SheetTitle>{titulo}</SheetTitle><SheetDescription>{descricao}</SheetDescription></SheetHeader>
      <form className="liceu-form espelho-folha-corpo" onSubmit={evento => { evento.preventDefault(); aoSalvar(); }}>
        {children}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">{salvar}</button>{extra}</div>
      </form>
    </SheetContent>
  </Sheet>;
}

/** Guarda as fotos enviadas com a folha aberta: ao fechar, as que não ficaram são apagadas do servidor. */
function useFotoDaFolha(inicial: string | undefined) {
  const descartar = useDescartarFotosDoEspelho(), enviadas = useRef<string[]>([]);
  const [fotos, setFotos] = useState<string[]>(inicial ? [inicial] : []);
  return {
    foto: fotos[0], fechar: (guardou: boolean, soltas: readonly string[] = []) => descartar([...enviadas.current.filter(item => !guardou || item !== fotos[0]), ...soltas]),
    campo: <CampoDeFotos rotulo="Foto" max={1} fotos={fotos} aoMudar={setFotos} aoEnviar={foto => enviadas.current.push(foto)} />,
  };
}

function EscolhaDePecas({ todas, escolhidas, aoMudar }: { todas: readonly Peca[]; escolhidas: readonly string[]; aoMudar: (ids: string[]) => void }) {
  const disponiveis = todas.filter(peca => !peca.saida || escolhidas.includes(peca.id)).sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nome.localeCompare(b.nome));
  return <fieldset className="ds-campo"><legend>Peças</legend>
    {disponiveis.length ? <div className="ds-fichas ds-fichas--linha espelho-pecas" role="group" aria-label="Peças">
      {disponiveis.map(peca => <button key={peca.id} type="button" aria-pressed={escolhidas.includes(peca.id)}
        onClick={() => aoMudar(escolhidas.includes(peca.id) ? escolhidas.filter(id => id !== peca.id) : [...escolhidas, peca.id])}>{peca.nome}</button>)}
    </div> : <small>Cadastre uma peça primeiro, na parte Peças.</small>}
  </fieldset>;
}

function Pecas({ todas }: { todas: Peca[] }) {
  const itens = useAppStore(state => state.espelhoItens), tarefas = useAppStore(state => state.tasks);
  const [editando, setEditando] = useState<Peca | 'nova' | null>(null), [cuidando, setCuidando] = useState<Peca | null>(null);
  const [categoria, setCategoria] = useState(SEM), [verSaidas, setVerSaidas] = useState(false), [anuncio, setAnuncio] = useState('');
  const hoje = dailyDateKey(new Date()), ultimos = ultimoUsoPorPeca(itens), paradas = pecasParadas(itens, hoje);
  const deHoje = itens.find((item): item is Uso => item.kind === 'uso' && item.id === idDoUso(hoje))?.pecaIds ?? [];
  const ativas = todas.filter(peca => !peca.saida), saidas = todas.filter(peca => peca.saida);
  const visiveis = ativas.filter(peca => categoria === SEM || peca.categoria === categoria);
  const usei = (peca: Peca) => { const erro = tentar(() => useAppStore.getState().usei([peca.id])); setAnuncio(erro || `${peca.nome}: anotada no diário de hoje.`); };
  return <>
    <p className="sr-only" aria-live="polite">{anuncio}</p>
    {paradas.length > 0 && <section className="ds-moldura" aria-labelledby="roupa-paradas">
      <h2 id="roupa-paradas" className="ds-titulo-ornado">Paradas há meio ano</h2>
      <p>Doar, vender ou consertar? A decisão é sua.</p>
      <ul className="liceu-lista liceu-fios">{paradas.map(({ peca, dias, nunca }) => <li key={peca.id} className="espelho-linha">
        <div><strong>{peca.nome}</strong><small>{nunca ? `Sem uso anotado há ${dias} dias` : `Usada pela última vez há ${dias} dias`}</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Decidir sobre ${peca.nome}`} onClick={() => setEditando(peca)}>Decidir</button>
      </li>)}</ul>
    </section>}
    <section className="ds-moldura" aria-labelledby="roupa-pecas">
      <h2 id="roupa-pecas" className="ds-titulo-ornado">Peças</h2>
      {ativas.length > 6 && <label className="ds-campo"><span>Mostrar</span><Seletor rotulo="Mostrar" value={categoria} onChange={setCategoria} opcoes={comNenhum(CATEGORIAS_DE_PECA, 'Todas')} /></label>}
      {ativas.length ? <ul className="liceu-lista liceu-fios">{visiveis.map(peca => {
        const ultimo = ultimos.get(peca.id), usada = deHoje.includes(peca.id), encargo = tarefas.find(tarefa => tarefa.id === peca.encargoId && !tarefa.isCompleted);
        return <li key={peca.id}><div className="espelho-manutencao">
          {peca.foto && <div className="espelho-mini"><FotoDoEspelho foto={peca.foto} alt={`Foto de ${peca.nome}`} /></div>}
          <div>
            <strong>{peca.nome}</strong>
            <small>{[nomeNaLista(CATEGORIAS_DE_PECA, peca.categoria), peca.cor, nomeNaLista(OCASIOES, peca.ocasiao), nomeNaLista(ESTACOES_DA_PECA, peca.estacao)].filter(Boolean).join(' · ')}</small>
            <small>{ultimo ? `Última vez: ${dataCurta(ultimo)}` : 'Ainda sem uso anotado'}</small>
            {encargo && <small>{encargo.title}{encargo.dueDate ? ` · até ${dataCurta(String(encargo.dueDate).slice(0, 10))}` : ''}</small>}
          </div>
          <div className="liceu-acoes">
            <button type="button" className="ds-botao" data-tipo="secundario" disabled={usada} aria-label={`${usada ? 'Usada hoje' : 'Usei hoje'}: ${peca.nome}`} onClick={() => usei(peca)}>{usada && <Check size={16} aria-hidden="true" />}{usada ? 'Usada hoje' : 'Usei hoje'}</button>
            {!encargo && <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Mandar cuidar: ${peca.nome}`} onClick={() => setCuidando(peca)}>Mandar cuidar</button>}
            <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ajustar ${peca.nome}`} onClick={() => setEditando(peca)}><Pencil size={16} aria-hidden="true" /></button>
          </div>
        </div></li>;
      })}</ul> : <div className="ds-convite"><p>Nenhuma peça ainda. Comece pelas que você mais usa: depois, um toque em "Usei hoje" conta a história.</p></div>}
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo={ativas.length ? 'secundario' : 'primario'} onClick={() => setEditando('nova')}><Plus size={16} aria-hidden="true" />Nova peça</button>
        {saidas.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" aria-expanded={verSaidas} onClick={() => setVerSaidas(!verSaidas)}>Que saíram ({saidas.length})</button>}
      </div>
      {verSaidas && <ul className="liceu-lista liceu-fios">{saidas.map(peca => <li key={peca.id} className="espelho-linha">
        <div><strong>{peca.nome}</strong><small>{peca.saida === 'doada' ? 'Doada' : peca.saida === 'vendida' ? 'Vendida' : 'Guardada longe'}</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Trazer de volta: ${peca.nome}`} onClick={() => useAppStore.getState().darSaidaNaPeca(peca.id, null)}>Trazer de volta</button>
      </li>)}</ul>}
    </section>
    {editando && <FolhaDaPeca peca={editando === 'nova' ? null : editando} aoFechar={() => setEditando(null)} />}
    {cuidando && <FolhaDoCuidado peca={cuidando} aoFechar={() => setCuidando(null)} />}
  </>;
}

function FolhaDaPeca({ peca, aoFechar }: { peca: Peca | null; aoFechar: () => void }) {
  const [nome, setNome] = useState(peca?.nome ?? ''), [categoria, setCategoria] = useState(peca?.categoria ?? 'camiseta'), [cor, setCor] = useState(peca?.cor ?? '');
  const [estacao, setEstacao] = useState(peca?.estacao ?? SEM), [ocasiao, setOcasiao] = useState(peca?.ocasiao ?? SEM), [onde, setOnde] = useState(peca?.onde ?? '');
  const [compradaEm, setCompradaEm] = useState(peca?.compradaEm ?? ''), [erro, setErro] = useState('');
  const foto = useFotoDaFolha(peca?.foto), hoje = dailyDateKey(new Date());
  const fechar = (guardou = false, soltas: readonly string[] = []) => { foto.fechar(guardou, soltas); aoFechar(); };
  const salvar = () => {
    let soltas: string[] = [];
    const falha = tentar(() => {
      const entrada = { nome, categoria, cor, estacao: ou(estacao), ocasiao: ou(ocasiao), onde, compradaEm, foto: foto.foto };
      if (peca) soltas = useAppStore.getState().updatePeca(peca.id, entrada); else useAppStore.getState().addPeca(entrada);
    });
    setErro(falha);
    if (!falha) fechar(true, soltas);
  };
  return <Folha titulo={peca ? 'Ajustar a peça' : 'Nova peça'} descricao="Só o nome e a categoria são necessários." aoFechar={() => fechar()} aoSalvar={salvar} erro={erro}
    extra={peca && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => {
      if (!window.confirm('Apagar esta peça, também dos looks e do diário? Para só tirar do armário, use Doei, Vendi ou Guardei.')) return;
      fechar(false, useAppStore.getState().removerPeca(peca.id));
    }}><Trash2 size={16} aria-hidden="true" />Apagar</button>}>
    <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => setNome(e.target.value)} maxLength={80} placeholder="Calça azul" /></label>
    <label className="ds-campo"><span>Categoria</span><Seletor rotulo="Categoria" value={categoria} onChange={setCategoria} opcoes={opcoes(CATEGORIAS_DE_PECA)} /></label>
    <label className="ds-campo"><span>Cor (opcional)</span><input value={cor} onChange={e => setCor(e.target.value)} maxLength={40} /></label>
    <label className="ds-campo"><span>Ocasião (opcional)</span><Seletor rotulo="Ocasião" value={ocasiao} onChange={setOcasiao} opcoes={comNenhum(OCASIOES, 'Qualquer')} /></label>
    <label className="ds-campo"><span>Estação (opcional)</span><Seletor rotulo="Estação" value={estacao} onChange={setEstacao} opcoes={comNenhum(ESTACOES_DA_PECA, 'Qualquer')} /></label>
    <label className="ds-campo"><span>Onde comprou (opcional)</span><input value={onde} onChange={e => setOnde(e.target.value)} maxLength={80} /></label>
    <label className="ds-campo"><span>Quando comprou (opcional)</span><CampoDeData rotulo="Quando comprou" value={compradaEm} max={hoje} onChange={setCompradaEm} /></label>
    {foto.campo}
    {peca && !peca.saida && <fieldset className="ds-campo"><legend>Saiu do armário?</legend>
      <div className="ds-fichas ds-fichas--linha">{SAIDAS.map(saida => <button key={saida.id} type="button" onClick={() => { useAppStore.getState().darSaidaNaPeca(peca.id, saida.id); fechar(); }}>{saida.nome}</button>)}</div>
    </fieldset>}
  </Folha>;
}

function FolhaDoCuidado({ peca, aoFechar }: { peca: Peca; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), [cuidado, setCuidado] = useState<CuidadoDaPeca>('costureira'), [dia, setDia] = useState(hoje), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => useAppStore.getState().pedirCuidadoDaPeca(peca.id, cuidado, dia));
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Folha titulo={`Mandar cuidar: ${peca.nome}`} descricao="Vira um encargo com data, que paga como qualquer encargo quando você concluir." aoFechar={aoFechar} aoSalvar={salvar} erro={erro} salvar="Criar encargo">
    <label className="ds-campo"><span>Quem vai cuidar</span><Seletor rotulo="Quem vai cuidar" value={cuidado} onChange={valor => setCuidado(valor as CuidadoDaPeca)} opcoes={opcoes(CUIDADOS_DA_PECA)} /></label>
    <label className="ds-campo"><span>Até quando</span><CampoDeData rotulo="Até quando" value={dia} min={hoje} required onChange={setDia} /></label>
  </Folha>;
}

function Looks({ todas }: { todas: Peca[] }) {
  const itens = useAppStore(state => state.espelhoItens);
  const looks = itens.filter((item): item is Look => item.kind === 'look');
  const [editando, setEditando] = useState<Look | 'novo' | null>(null), [anuncio, setAnuncio] = useState('');
  const nomes = (ids: readonly string[]) => ids.map(id => todas.find(peca => peca.id === id)?.nome).filter(Boolean).join(', ');
  return <section className="ds-moldura" aria-labelledby="roupa-looks">
    <h2 id="roupa-looks" className="ds-titulo-ornado">Looks</h2>
    <p className="sr-only" aria-live="polite">{anuncio}</p>
    {looks.length ? <ul className="liceu-lista liceu-fios">{looks.map(look => <li key={look.id}><div className="espelho-manutencao">
      {look.foto && <div className="espelho-mini"><FotoDoEspelho foto={look.foto} alt={`Foto do look ${look.nome}`} /></div>}
      <div><strong>{look.nome}</strong><small>{nomes(look.pecaIds)}</small></div>
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Usei hoje: ${look.nome}`} onClick={() => { const erro = tentar(() => useAppStore.getState().usei(look.pecaIds)); setAnuncio(erro || `${look.nome}: anotado no diário de hoje.`); }}>Usei hoje</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ajustar ${look.nome}`} onClick={() => setEditando(look)}><Pencil size={16} aria-hidden="true" /></button>
      </div>
    </div></li>)}</ul> : <div className="ds-convite"><p>Guarde as combinações que dão certo para repetir sem pensar.</p></div>}
    <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo={looks.length ? 'secundario' : 'primario'} onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />Novo look</button></div>
    {editando && <FolhaDoLook look={editando === 'novo' ? null : editando} todas={todas} aoFechar={() => setEditando(null)} />}
  </section>;
}

function FolhaDoLook({ look, todas, aoFechar }: { look: Look | null; todas: Peca[]; aoFechar: () => void }) {
  const [nome, setNome] = useState(look?.nome ?? ''), [pecaIds, setPecaIds] = useState<string[]>(look?.pecaIds ?? []), [erro, setErro] = useState('');
  const foto = useFotoDaFolha(look?.foto);
  const fechar = (guardou = false, soltas: readonly string[] = []) => { foto.fechar(guardou, soltas); aoFechar(); };
  const salvar = () => {
    let soltas: string[] = [];
    const falha = tentar(() => { soltas = useAppStore.getState().salvarLook({ nome, pecaIds, foto: foto.foto }, look?.id); });
    setErro(falha);
    if (!falha) fechar(true, soltas);
  };
  return <Folha titulo={look ? 'Ajustar o look' : 'Novo look'} descricao="Um nome e as peças que vão juntas." aoFechar={() => fechar()} aoSalvar={salvar} erro={erro}
    extra={look && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { if (window.confirm('Apagar este look? As peças ficam.')) fechar(false, useAppStore.getState().removerLook(look.id)); }}><Trash2 size={16} aria-hidden="true" />Apagar</button>}>
    <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => setNome(e.target.value)} maxLength={80} placeholder="Reunião de segunda" /></label>
    <EscolhaDePecas todas={todas} escolhidas={pecaIds} aoMudar={setPecaIds} />
    {foto.campo}
  </Folha>;
}

function Diario({ todas }: { todas: Peca[] }) {
  const itens = useAppStore(state => state.espelhoItens), momentos = useAppStore(state => state.lacosMomentos);
  const dias = diarioDe(itens), [aberto, setAberto] = useState<Uso | 'novo' | null>(null), [quantos, setQuantos] = useState(30);
  const role = (id: string | undefined) => { const momento = momentos.find(item => item.id === id); return momento ? momento.titulo || TIPOS_DE_MOMENTO[momento.tipo] : null; };
  return <section className="ds-moldura" aria-labelledby="roupa-diario">
    <h2 id="roupa-diario" className="ds-titulo-ornado">Diário do que vesti</h2>
    {dias.length ? <ul className="liceu-lista liceu-fios">{dias.slice(0, quantos).map(uso => <li key={uso.id} className="espelho-linha">
      <div>
        <strong>{dataCurta(uso.dia)}</strong>
        <small>{uso.pecaIds.map(id => todas.find(peca => peca.id === id)?.nome).filter(Boolean).join(', ')}</small>
        {(uso.ocasiao || role(uso.momentoId)) && <small>{[nomeNaLista(OCASIOES, uso.ocasiao), role(uso.momentoId)].filter(Boolean).join(' · ')}</small>}
        {uso.nota && <small>{uso.nota}</small>}
      </div>
      <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Ajustar o dia ${dataCurta(uso.dia)}`} onClick={() => setAberto(uso)}><Pencil size={16} aria-hidden="true" /></button>
    </li>)}</ul> : <div className="ds-convite"><p>Cada "Usei hoje" aparece aqui. Ligado a um rolê do Laços, dá para lembrar o que você usou.</p></div>}
    <div className="liceu-acoes">
      <button type="button" className="ds-botao" data-tipo={dias.length ? 'secundario' : 'primario'} onClick={() => setAberto('novo')}><Plus size={16} aria-hidden="true" />Anotar um dia</button>
      {dias.length > quantos && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setQuantos(quantos + 30)}>Ver mais</button>}
    </div>
    {aberto && <FolhaDoDia uso={aberto === 'novo' ? null : aberto} todas={todas} aoFechar={() => setAberto(null)} />}
  </section>;
}

function FolhaDoDia({ uso, todas, aoFechar }: { uso: Uso | null; todas: Peca[]; aoFechar: () => void }) {
  const itens = useAppStore(state => state.espelhoItens), momentos = useAppStore(state => state.lacosMomentos);
  const hoje = dailyDateKey(new Date()), inicial = uso ?? itens.find((item): item is Uso => item.kind === 'uso' && item.id === idDoUso(hoje));
  const [dia, setDia] = useState(inicial?.dia ?? hoje), [pecaIds, setPecaIds] = useState<string[]>(inicial?.pecaIds ?? []), [ocasiao, setOcasiao] = useState(inicial?.ocasiao ?? SEM);
  const [momentoId, setMomentoId] = useState(inicial?.momentoId ?? SEM), [nota, setNota] = useState(inicial?.nota ?? ''), [erro, setErro] = useState('');
  const doDia = momentos.filter(momento => momento.dia === dia && momento.situacao !== 'nao_rolou');
  // Ao trocar de dia, a folha mostra o que já está anotado nele, para não apagar sem querer.
  const trocarDia = (novo: string) => {
    const anotado = itens.find((item): item is Uso => item.kind === 'uso' && item.id === idDoUso(novo));
    setDia(novo); setPecaIds(anotado?.pecaIds ?? []); setOcasiao(anotado?.ocasiao ?? SEM); setMomentoId(anotado?.momentoId ?? SEM); setNota(anotado?.nota ?? '');
  };
  const salvar = () => {
    const falha = tentar(() => {
      if (!uso && !pecaIds.length) throw new Error('Escolha ao menos uma peça.');
      useAppStore.getState().salvarUso({ dia, pecaIds, ocasiao: ou(ocasiao), momentoId: doDia.some(item => item.id === momentoId) ? momentoId : undefined, nota });
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Folha titulo={uso ? `O que vesti em ${dataCurta(uso.dia)}` : 'Anotar um dia'} descricao={uso ? 'Sem nenhuma peça marcada, o dia sai do diário.' : 'Um registro por dia.'} aoFechar={aoFechar} aoSalvar={salvar} erro={erro}>
    {!uso && <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" value={dia} max={hoje} required onChange={trocarDia} /></label>}
    <EscolhaDePecas todas={todas} escolhidas={pecaIds} aoMudar={setPecaIds} />
    <label className="ds-campo"><span>Ocasião (opcional)</span><Seletor rotulo="Ocasião" value={ocasiao} onChange={setOcasiao} opcoes={comNenhum(OCASIOES, 'Nenhuma')} /></label>
    {doDia.length > 0 && <label className="ds-campo"><span>Rolê do Laços (opcional)</span><Seletor rotulo="Rolê do Laços" value={momentoId} onChange={setMomentoId}
      opcoes={[{ valor: SEM, rotulo: 'Nenhum' }, ...doDia.map(item => ({ valor: item.id, rotulo: item.titulo || TIPOS_DE_MOMENTO[item.tipo] }))]} /></label>}
    <label className="ds-campo"><span>Nota (opcional)</span><textarea value={nota} onChange={e => setNota(e.target.value)} maxLength={300} rows={2} /></label>
  </Folha>;
}

function Desejos() {
  const itens = useAppStore(state => state.espelhoItens);
  const desejos = itens.filter((item): item is Desejo => item.kind === 'desejo');
  const [novo, setNovo] = useState(false), [anuncio, setAnuncio] = useState('');
  return <section className="ds-moldura" aria-labelledby="roupa-desejos">
    <h2 id="roupa-desejos" className="ds-titulo-ornado">Lista de desejos</h2>
    <p className="sr-only" aria-live="polite">{anuncio}</p>
    {desejos.length ? <ul className="liceu-lista liceu-fios">{desejos.map(item => <li key={item.id}><div className="espelho-manutencao">
      <div>
        <strong>{item.nome}</strong>
        <small>{[nomeNaLista(CATEGORIAS_DE_PECA, item.categoria), item.preco ? reais(item.preco) : null].filter(Boolean).join(' · ')}</small>
        {item.link && <a className="ds-elo" href={item.link} target="_blank" rel="noreferrer noopener" aria-label={`Abrir o link de ${item.nome}`}>Abrir o link</a>}
      </div>
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Comprei: ${item.nome}`} onClick={() => { useAppStore.getState().comprarDesejo(item.id); setAnuncio(`${item.nome} foi para as peças.`); }}>Comprei</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Tirar ${item.nome} dos desejos`} onClick={() => useAppStore.getState().removerDesejo(item.id)}>Tirar</button>
      </div>
    </div></li>)}</ul> : <div className="ds-convite"><p>A peça que você quer, com o link e o preço, para não comprar por impulso duas vezes.</p></div>}
    <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo={desejos.length ? 'secundario' : 'primario'} onClick={() => setNovo(true)}><Plus size={16} aria-hidden="true" />Novo desejo</button></div>
    {novo && <FolhaDoDesejo aoFechar={() => setNovo(false)} />}
  </section>;
}

function FolhaDoDesejo({ aoFechar }: { aoFechar: () => void }) {
  const [nome, setNome] = useState(''), [categoria, setCategoria] = useState('camiseta'), [link, setLink] = useState(''), [preco, setPreco] = useState(''), [erro, setErro] = useState('');
  const salvar = () => {
    const valor = emCentavos(preco);
    if (Number.isNaN(valor)) { setErro('Informe um valor válido.'); return; }
    const falha = tentar(() => useAppStore.getState().addDesejo({ nome, categoria, link, preco: valor }));
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Folha titulo="Novo desejo" descricao="Comprar não paga pontos." aoFechar={aoFechar} aoSalvar={salvar} erro={erro}>
    <label className="ds-campo"><span>O que você quer</span><input value={nome} onChange={e => setNome(e.target.value)} maxLength={80} /></label>
    <label className="ds-campo"><span>Categoria</span><Seletor rotulo="Categoria" value={categoria} onChange={setCategoria} opcoes={opcoes(CATEGORIAS_DE_PECA)} /></label>
    <label className="ds-campo"><span>Link (opcional)</span><input type="url" inputMode="url" value={link} onChange={e => setLink(e.target.value)} maxLength={500} placeholder="https://" /></label>
    <label className="ds-campo"><span>Preço (opcional)</span><input value={preco} onChange={e => setPreco(e.target.value)} inputMode="decimal" placeholder="89,90" /></label>
  </Folha>;
}
