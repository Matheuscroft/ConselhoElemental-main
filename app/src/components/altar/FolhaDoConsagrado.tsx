/** Cadastrar ou mudar um objeto consagrado (ADR-031, fase 3): o que é, para quê, quem consagrou e o que ele faz no app. */
import { useRef, useState } from 'react';
import { tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { caminhoDoCatalogo, verboDoCaminho } from '@/lib/altar/caminhos';
import { PODERES, PRAZOS_DE_RENOVAR, TIPOS_DE_OBJETO, poderDe } from '@/lib/altar/consagrados';
import { INTENCOES, LIMITES, caminhosDe, rituaisDe, type Consagrado, type PoderId, type TipoDeObjeto } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { pessoasDe } from '@/lib/lacos/tipos';
import { useAppStore } from '@/stores/appStore';
import { CampoDaFoto } from './FotoDoObjeto';
import { EscolhaDaMarca } from './Marca';
import { nomeDaLembranca } from './lembranca';
import { useDescartarFotosDosObjetos } from './useDescartarFotos';

const NENHUM = 'nenhum';
const id = (valor: string) => valor === NENHUM ? undefined : valor;
const comNenhum = (rotulo: string, opcoes: readonly { valor: string; rotulo: string }[]) => [{ valor: NENHUM, rotulo }, ...opcoes];

export function FolhaDoConsagrado({ objeto, aoFechar }: { objeto?: Consagrado; aoFechar: () => void }) {
  const estado = useAppStore.getState(), itens = useAppStore(state => state.altarItens), descartar = useDescartarFotosDosObjetos(), hoje = dailyDateKey(new Date());
  const [nome, setNome] = useState(objeto?.nome ?? ''), [tipo, setTipo] = useState<TipoDeObjeto>(objeto?.tipo ?? 'colar'), [paraQue, setParaQue] = useState(objeto?.paraQue ?? '');
  const [quem, setQuem] = useState(objeto?.quem ?? ''), [como, setComo] = useState(objeto?.como ?? ''), [dia, setDia] = useState(objeto?.dia ?? hoje), [ritualId, setRitualId] = useState(objeto?.ritualId ?? NENHUM);
  const [poder, setPoder] = useState<PoderId | undefined>(objeto?.poder), [frase, setFrase] = useState(objeto?.frase ?? ''), [hora, setHora] = useState(objeto?.hora ?? '22:30'), [alvoId, setAlvoId] = useState(objeto?.alvoId ?? NENHUM);
  const [renova, setRenova] = useState(objeto?.renovaEmMeses ? String(objeto.renovaEmMeses) : NENHUM), [pecaId, setPecaId] = useState(objeto?.pecaId ?? NENHUM), [baralhoId, setBaralhoId] = useState(objeto?.baralhoId ?? NENHUM);
  const [marca, setMarca] = useState(objeto?.marca), [foto, setFoto] = useState(objeto?.foto), [erro, setErro] = useState(''), enviadas = useRef<string[]>([]);
  const caminhos = caminhosDe(itens), verbo = caminhos.map(caminho => caminho.verbo ?? verboDoCaminho(caminho.catalogo))[0] ?? 'consagrar', cristao = caminhos.some(caminho => caminhoDoCatalogo(caminho.catalogo)?.grupo === 'crista');
  const escolhido = poderDe(poder), rituais = rituaisDe(itens).filter(ritual => !ritual.guardado || ritual.id === ritualId), baralhos = estado.baralhosDoOraculo.filter(item => !item.guardado || item.id === baralhoId);
  const pecas = estado.espelhoItens.flatMap(item => item.kind === 'peca' && (!item.saida || item.id === pecaId) ? [{ valor: item.id, rotulo: item.nome }] : []);
  const alvos = escolhido?.pede === 'pessoa' ? pessoasDe(estado.lacosItens).filter(item => !item.guardada).map(item => ({ valor: item.id, rotulo: item.apelido }))
    : escolhido?.pede === 'meta' ? estado.cofreItens.filter(item => item.kind === 'goal').map(item => ({ valor: item.id, rotulo: item.nome }))
      : escolhido?.pede === 'lembranca' ? estado.lacosMomentos.filter(item => item.situacao === 'aconteceu').sort((a, b) => b.dia.localeCompare(a.dia)).map(item => ({ valor: item.id, rotulo: nomeDaLembranca(item) })) : [];
  const rotuloDoAlvo = escolhido?.pede === 'pessoa' ? 'Quem lembrar' : escolhido?.pede === 'meta' ? 'Qual meta' : 'Qual lembrança', livre = escolhido?.pede === 'pessoa' ? 'Quem o Laços sugerir' : escolhido?.pede === 'meta' ? 'A primeira meta' : 'A mais recente';

  /** Fecha e apaga as fotos enviadas nesta folha que não ficaram no objeto. */
  const sair = (ficou?: string) => { descartar(enviadas.current.filter(enviada => enviada !== ficou)); enviadas.current = []; aoFechar(); };
  const salvar = () => {
    let sobras: string[] = [];
    const entrada = { nome, tipo, paraQue, quem, como, dia, ritualId: id(ritualId), poder, frase, hora, alvoId: id(alvoId), renovaEmMeses: id(renova) ? Number(renova) : undefined, pecaId: id(pecaId), baralhoId: tipo === 'baralho' ? id(baralhoId) : undefined, foto, marca };
    const falha = tentar(() => { if (objeto) sobras = useAppStore.getState().updateConsagrado(objeto.id, entrada); else useAppStore.getState().addConsagrado(entrada); });
    setErro(falha);
    if (!falha) { descartar(sobras); sair(foto); }
  };

  return <Sheet open onOpenChange={aberto => { if (!aberto) sair(objeto?.foto); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{objeto ? 'Mudar o objeto' : 'Novo objeto'}</SheetTitle><SheetDescription>Algo que você, ou alguém por você, decidiu {verbo}.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} placeholder="O anel da avó" /></label>
        <div className="ds-campo"><span>O que é</span><Seletor rotulo="Tipo do objeto" opcoes={TIPOS_DE_OBJETO.map(item => ({ valor: item.id, rotulo: item.nome }))} value={tipo} onChange={valor => setTipo(valor as TipoDeObjeto)} /></div>
        <label className="ds-campo"><span>Para quê (opcional)</span><input value={paraQue} maxLength={LIMITES.nome} onChange={e => setParaQue(e.target.value)} /></label>
        <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Intenções comuns">{INTENCOES.map(item => <button key={item} type="button" aria-pressed={paraQue === item} onClick={() => setParaQue(paraQue === item ? '' : item)}>{item}</button>)}</div>
        <div className="liceu-duas">
          <label className="ds-campo"><span>Quem consagrou</span><input value={quem} maxLength={LIMITES.nome} onChange={e => setQuem(e.target.value)} placeholder="Eu" /></label>
          <label className="ds-campo"><span>Quando</span><CampoDeData rotulo="Quando" required max={hoje} value={dia} onChange={setDia} /></label>
        </div>
        <label className="ds-campo"><span>Como foi (opcional)</span><textarea rows={2} maxLength={LIMITES.texto} value={como} onChange={e => setComo(e.target.value)} /></label>

        <fieldset className="ds-campo altar-poderes"><legend>O que ele faz no dia em que está com você</legend>
          {cristao && <p className="liceu-nota">Se for um compromisso de fé, escolha “Compromisso”: ele só lembra a oração.</p>}
          <div role="group" aria-label="O que ele faz">{PODERES.map(item => <button key={item.id} type="button" className="altar-poder" aria-pressed={poder === item.id} onClick={() => { setPoder(poder === item.id ? undefined : item.id); setAlvoId(NENHUM); }}><strong>{item.nome}</strong><small>{item.oQueFaz}</small></button>)}</div>
        </fieldset>
        {escolhido?.pede === 'frase' && <label className="ds-campo"><span>{poder === 'foco' ? 'A intenção' : 'A frase ou a oração'}</span><textarea rows={3} maxLength={LIMITES.texto} value={frase} onChange={e => setFrase(e.target.value)} /></label>}
        {escolhido?.pede === 'hora' && <label className="ds-campo"><span>Hora de desligar</span><input type="time" value={hora} onChange={e => setHora(e.target.value)} /></label>}
        {(escolhido?.pede === 'pessoa' || escolhido?.pede === 'meta' || escolhido?.pede === 'lembranca') && <div className="ds-campo"><span>{rotuloDoAlvo}</span><Seletor rotulo={rotuloDoAlvo} opcoes={comNenhum(livre, alvos)} value={alvoId} onChange={setAlvoId} />
          {!alvos.length && <small>{escolhido.pede === 'meta' ? 'Você ainda não tem meta no Cofre.' : escolhido.pede === 'pessoa' ? 'Você ainda não tem ninguém no Laços.' : 'Você ainda não tem lembrança no Laços.'}</small>}</div>}

        {rituais.length > 0 && <div className="ds-campo"><span>Ritual para consagrar ou renovar (opcional)</span><Seletor rotulo="Ritual" opcoes={comNenhum('Nenhum', rituais.map(ritual => ({ valor: ritual.id, rotulo: ritual.nome })))} value={ritualId} onChange={setRitualId} /></div>}
        <div className="ds-campo"><span>Perguntar se quero renovar</span><Seletor rotulo="Renovar" opcoes={comNenhum('Não perguntar', PRAZOS_DE_RENOVAR.map(meses => ({ valor: String(meses), rotulo: meses === 1 ? 'Depois de 1 mês' : meses === 12 ? 'Depois de 1 ano' : `Depois de ${meses} meses` })))} value={renova} onChange={setRenova} /></div>
        {pecas.length > 0 && <div className="ds-campo"><span>É uma peça do Espelho?</span><Seletor rotulo="Peça do Espelho" opcoes={comNenhum('Não', pecas)} value={pecaId} onChange={setPecaId} /><small>Marcar “Usei hoje” lá também conta como estar com ele.</small></div>}
        {tipo === 'baralho' && baralhos.length > 0 && <div className="ds-campo"><span>Qual baralho do Oráculo</span><Seletor rotulo="Baralho do Oráculo" opcoes={comNenhum('Nenhum', baralhos.map(item => ({ valor: item.id, rotulo: item.nome })))} value={baralhoId} onChange={setBaralhoId} /></div>}
        <EscolhaDaMarca valor={marca} aoMudar={setMarca} />
        <CampoDaFoto foto={foto} nome={nome} aoEnviar={nova => { enviadas.current.push(nova); setFoto(nova); }} aoTirar={() => setFoto(undefined)} />
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => sair(objeto?.foto)}>Cancelar</button></div>
      </form>
    </SheetContent>
  </Sheet>;
}
