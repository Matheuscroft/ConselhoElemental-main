/** Mudar um objeto consagrado (ADR-031, fase 3): o que é, para quê, quem consagrou e o que ele faz no app. O novo entra por `NovoObjeto`. */
import { useRef, useState } from 'react';
import { tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { grupoDe, palavrasDoObjeto } from '@/lib/altar/meus-caminhos';
import { PRAZOS_DE_RENOVAR, TIPOS_DE_OBJETO } from '@/lib/altar/consagrados';
import { INTENCOES, LIMITES, caminhosDe, rituaisDe, type Consagrado, type TipoDeObjeto } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { CampoDoCaminho } from './CampoDoCaminho';
import { CampoDoPoder, poderInicial } from './CampoDoPoder';
import { CampoDaFoto } from './FotoDoObjeto';
import { EscolhaDaMarca } from './Marca';
import { useDescartarFotosDosObjetos } from './useDescartarFotos';

const NENHUM = 'nenhum';
const id = (valor: string) => valor === NENHUM ? undefined : valor;
const comNenhum = (rotulo: string, opcoes: readonly { valor: string; rotulo: string }[]) => [{ valor: NENHUM, rotulo }, ...opcoes];

export function FolhaDoConsagrado({ objeto, aoFechar }: { objeto: Consagrado; aoFechar: () => void }) {
  const estado = useAppStore.getState(), itens = useAppStore(state => state.altarItens), descartar = useDescartarFotosDosObjetos(), hoje = dailyDateKey(new Date());
  const [nome, setNome] = useState(objeto.nome ?? ''), [tipo, setTipo] = useState<TipoDeObjeto>(objeto.tipo ?? 'colar'), [paraQue, setParaQue] = useState(objeto.paraQue ?? '');
  const [quem, setQuem] = useState(objeto.quem ?? ''), [como, setComo] = useState(objeto.como ?? ''), [dia, setDia] = useState(objeto.dia ?? hoje), [ritualId, setRitualId] = useState(objeto.ritualId ?? NENHUM);
  const [poder, setPoder] = useState(() => poderInicial(objeto));
  const [renova, setRenova] = useState(objeto.renovaEmMeses ? String(objeto.renovaEmMeses) : NENHUM), [pecaId, setPecaId] = useState(objeto.pecaId ?? NENHUM), [baralhoId, setBaralhoId] = useState(objeto.baralhoId ?? NENHUM);
  const [marca, setMarca] = useState(objeto.marca), [foto, setFoto] = useState(objeto.foto), [erro, setErro] = useState(''), enviadas = useRef<string[]>([]);
  const caminhos = caminhosDe(itens), [caminhoId, setCaminhoId] = useState(objeto.caminhoId), palavras = palavrasDoObjeto(caminhoId, caminhos);
  const rituais = rituaisDe(itens).filter(ritual => !ritual.guardado || ritual.id === ritualId), baralhos = estado.baralhosDoOraculo.filter(item => !item.guardado || item.id === baralhoId);
  const pecas = estado.espelhoItens.flatMap(item => item.kind === 'peca' && (!item.saida || item.id === pecaId) ? [{ valor: item.id, rotulo: item.nome }] : []);

  /** Fecha e apaga as fotos enviadas nesta folha que não ficaram no objeto. */
  const sair = (ficou?: string) => { descartar(enviadas.current.filter(enviada => enviada !== ficou)); enviadas.current = []; aoFechar(); };
  const salvar = () => {
    let sobras: string[] = [];
    const entrada = { nome, tipo, paraQue, caminhoId, quem, como, dia, ritualId: id(ritualId), ...poder, renovaEmMeses: id(renova) ? Number(renova) : undefined, pecaId: id(pecaId), baralhoId: tipo === 'baralho' ? id(baralhoId) : undefined, foto, marca };
    const falha = tentar(() => { sobras = useAppStore.getState().updateConsagrado(objeto.id, entrada); });
    setErro(falha);
    if (!falha) { descartar(sobras); sair(foto); }
  };

  return <Sheet open onOpenChange={aberto => { if (!aberto) sair(objeto.foto); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>Mudar o objeto</SheetTitle><SheetDescription>Algo que você, ou alguém por você, decidiu {palavras.verbo}.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} placeholder="O anel da avó" /></label>
        <div className="ds-campo"><span>O que é</span><Seletor rotulo="Tipo do objeto" opcoes={TIPOS_DE_OBJETO.map(item => ({ valor: item.id, rotulo: item.nome }))} value={tipo} onChange={valor => setTipo(valor as TipoDeObjeto)} /></div>
        <CampoDoCaminho caminhos={caminhos} valor={caminhoId} aoMudar={setCaminhoId} />
        <label className="ds-campo"><span>Para quê (opcional)</span><input value={paraQue} maxLength={LIMITES.nome} onChange={e => setParaQue(e.target.value)} /></label>
        <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Intenções comuns">{INTENCOES.map(item => <button key={item} type="button" aria-pressed={paraQue === item} onClick={() => setParaQue(paraQue === item ? '' : item)}>{item}</button>)}</div>
        <div className="liceu-duas">
          <label className="ds-campo"><span>Quem {palavras.fez}</span><input value={quem} maxLength={LIMITES.nome} onChange={e => setQuem(e.target.value)} placeholder="Eu" /></label>
          <label className="ds-campo"><span>Quando</span><CampoDeData rotulo="Quando" required max={hoje} value={dia} onChange={setDia} /></label>
        </div>
        <label className="ds-campo"><span>Como foi (opcional)</span><textarea rows={2} maxLength={LIMITES.texto} value={como} onChange={e => setComo(e.target.value)} /></label>

        <CampoDoPoder valor={poder} aoMudar={setPoder} cristao={grupoDe(caminhos.find(caminho => caminho.id === caminhoId)) === 'crista'} />

        {rituais.length > 0 && <div className="ds-campo"><span>Ritual para {palavras.verbo} ou renovar (opcional)</span><Seletor rotulo="Ritual" opcoes={comNenhum('Nenhum', rituais.map(ritual => ({ valor: ritual.id, rotulo: ritual.nome })))} value={ritualId} onChange={setRitualId} /></div>}
        <div className="ds-campo"><span>Perguntar se quero renovar</span><Seletor rotulo="Renovar" opcoes={comNenhum('Não perguntar', PRAZOS_DE_RENOVAR.map(meses => ({ valor: String(meses), rotulo: meses === 1 ? 'Depois de 1 mês' : meses === 12 ? 'Depois de 1 ano' : `Depois de ${meses} meses` })))} value={renova} onChange={setRenova} /></div>
        {pecas.length > 0 && <div className="ds-campo"><span>É uma peça do Espelho?</span><Seletor rotulo="Peça do Espelho" opcoes={comNenhum('Não', pecas)} value={pecaId} onChange={setPecaId} /><small>Marcar “Usei hoje” lá também conta como estar com ele.</small></div>}
        {tipo === 'baralho' && baralhos.length > 0 && <div className="ds-campo"><span>Qual baralho do Oráculo</span><Seletor rotulo="Baralho do Oráculo" opcoes={comNenhum('Nenhum', baralhos.map(item => ({ valor: item.id, rotulo: item.nome })))} value={baralhoId} onChange={setBaralhoId} /></div>}
        <EscolhaDaMarca valor={marca} aoMudar={setMarca} />
        <CampoDaFoto foto={foto} nome={nome} aoEnviar={nova => { enviadas.current.push(nova); setFoto(nova); }} aoTirar={() => setFoto(undefined)} />
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => sair(objeto.foto)}>Cancelar</button></div>
      </form>
    </SheetContent>
  </Sheet>;
}
