/** Consagrar um objeto (ADR-031, seção 4): o que é, para quê e de que jeito. A cerimônia abre na tela cheia do ritual, e o objeto só fica guardado no fim dela. */
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { CUIDADO, cerimoniaDe, jeitosPara, type Jeito } from '@/lib/altar/cerimonia';
import { TIPOS_DE_OBJETO, poderDe } from '@/lib/altar/consagrados';
import { desenhoNaMesa, osDaMesa } from '@/lib/altar/mesa';
import { comecaPelaBencao, grupoDe, palavrasDoObjeto } from '@/lib/altar/meus-caminhos';
import { INTENCOES, LIMITES, caminhosDe, rituaisDe, type PoderId, type Ritual, type TipoDeObjeto } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { CampoDoCaminho } from './CampoDoCaminho';
import { CampoDoPoder, poderInicial } from './CampoDoPoder';
import { FazerRitual } from './FazerRitual';
import { CampoDaFoto } from './FotoDoObjeto';
import { useDescartarFotosDosObjetos } from './useDescartarFotos';

export function NovoObjeto({ caminhoInicial, inicial, aoFechar, aoGuardar, aoChegar }: { caminhoInicial?: string; /** O que já vem escrito, como o talismã montado na oficina. A pessoa pode trocar tudo. */ inicial?: { nome: string; tipo: TipoDeObjeto; paraQue: string; poder: PoderId; frase: string }; aoFechar: () => void; /** O objeto ficou guardado, na mesa do altar ou não. */ aoGuardar?: () => void; /** O objeto foi para o altar. */ aoChegar?: (id: string) => void }) {
  const itens = useAppStore(state => state.altarItens), hoje = dailyDateKey(new Date()), descartar = useDescartarFotosDosObjetos(), caminhos = caminhosDe(itens);
  const [caminhoId, setCaminhoId] = useState(caminhoInicial ?? (caminhos.length === 1 ? caminhos[0].id : undefined)), caminho = caminhos.find(item => item.id === caminhoId), palavras = palavrasDoObjeto(caminhoId, caminhos);
  const [nome, setNome] = useState(inicial?.nome ?? ''), [tipo, setTipo] = useState<TipoDeObjeto>(inicial?.tipo ?? 'colar'), [paraQue, setParaQue] = useState(inicial?.paraQue ?? ''), [poder, setPoder] = useState(() => inicial ? { ...poderInicial(), poder: inicial.poder, frase: inicial.frase } : poderInicial()), [foto, setFoto] = useState<string>(), enviadas = useRef<string[]>([]);
  const [escolha, setEscolha] = useState<Jeito>(), [quem, setQuem] = useState(''), [como, setComo] = useState(''), [dia, setDia] = useState(hoje), [ritualId, setRitualId] = useState(''), [erro, setErro] = useState(''), [cerimonia, setCerimonia] = useState<Ritual | null>(null);
  const rituais = rituaisDe(itens).filter(ritual => !ritual.guardado), jeitos = jeitosPara(tipo, rituais.length > 0), jeito: Jeito = jeitos.find(item => item.id === escolha)?.id ?? (tipo === 'tatuagem' || comecaPelaBencao(caminho) ? 'bencao' : 'elementos'), meu = rituais.find(ritual => ritual.id === ritualId) ?? rituais[0];

  /** Fecha e apaga as fotos enviadas nesta folha que não ficaram no objeto. */
  const sair = (ficou?: string) => { descartar(enviadas.current.filter(enviada => enviada !== ficou)); enviadas.current = []; aoFechar(); };
  const entrada = (quando: string) => ({ nome, tipo, paraQue, caminhoId, ...poder, dia: quando, foto, ...(jeito === 'recebido' ? { quem, como } : {}), ...(jeito === 'meu' ? { ritualId: meu?.id } : {}) });
  const guardar = (quando: string, comigo?: boolean) => {
    const loja = useAppStore.getState(), novo = loja.addConsagrado(entrada(quando));
    if (comigo) loja.marcarComigo(novo.id, true, quando);
    const naMesa = osDaMesa(useAppStore.getState().altarItens).some(item => item.id === novo.id);
    toast(naMesa ? `“${novo.nome}” está no seu altar.` : `“${novo.nome}” está nos seus objetos.`);
    sair(foto); aoGuardar?.();
    if (naMesa) aoChegar?.(novo.id);
  };
  const seguir = () => {
    const falha = tentar(() => {
      // As mesmas regras de quando se guarda, antes de começar: ninguém faz a cerimônia para dar erro no fim.
      useAppStore.getState().conferirConsagrado(entrada(jeito === 'recebido' || jeito === 'simples' ? dia : hoje));
      if (jeito === 'recebido' && !quem.trim()) throw new Error(`Conte quem ${palavras.fez}.`);
      if (jeito === 'recebido' || jeito === 'simples') guardar(dia);
      else setCerimonia(jeito === 'meu' ? meu : cerimoniaDe(jeito, { nome: nome.trim(), tipo, paraQue: paraQue.trim() || poderDe(poder.poder)?.nome, frase: poderDe(poder.poder)?.pede === 'frase' ? poder.frase.trim() : undefined }, palavras.Verbo));
    });
    setErro(falha);
  };

  // A folha espera por baixo: quem sai no meio volta para ela, com tudo o que escreveu.
  if (cerimonia) return <FazerRitual ritual={cerimonia} objeto={{ nome: nome.trim(), tipo, foto }} aoConcluir={guardar} perguntarComigo aoFechar={() => setCerimonia(null)} />;
  return <Sheet open onOpenChange={aberto => { if (!aberto) sair(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>Novo objeto</SheetTitle><SheetDescription>Algo que você, ou alguém por você, decidiu {palavras.verbo}.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); seguir(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} placeholder="O anel da avó" /></label>
        <CampoDoCaminho caminhos={caminhos} valor={caminhoId} aoMudar={setCaminhoId} />
        <fieldset className="ds-campo altar-tipos"><legend>O que é</legend>
          <ul className="altar-materiais">{TIPOS_DE_OBJETO.map(item => <li key={item.id}><button type="button" aria-pressed={tipo === item.id} onClick={() => setTipo(item.id)}>{item.id === 'tatuagem' ? <span className="altar-sem-desenho" aria-hidden="true">✦</span> : <img src={desenhoNaMesa({ tipo: item.id, nome })!} alt="" />}<span>{item.nome}</span></button></li>)}</ul>
        </fieldset>
        <label className="ds-campo"><span>Para quê (opcional)</span><input value={paraQue} maxLength={LIMITES.nome} onChange={e => setParaQue(e.target.value)} /></label>
        <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Intenções comuns">{INTENCOES.map(item => <button key={item} type="button" aria-pressed={paraQue === item} onClick={() => setParaQue(paraQue === item ? '' : item)}>{item}</button>)}</div>
        <CampoDoPoder valor={poder} aoMudar={setPoder} cristao={grupoDe(caminho) === 'crista'} />
        <CampoDaFoto foto={foto} nome={nome} aoEnviar={nova => { enviadas.current.push(nova); setFoto(nova); }} aoTirar={() => setFoto(undefined)} />
        <fieldset className="ds-campo altar-poderes altar-jeitos"><legend>De que jeito</legend>
          <div role="group" aria-label="De que jeito">{jeitos.map(item => <button key={item.id} type="button" className="altar-poder" aria-pressed={jeito === item.id} onClick={() => setEscolha(item.id)}><strong>{item.id === 'recebido' ? `Já foi ${palavras.feito}` : item.nome}</strong><small>{item.oQue}</small></button>)}</div>
        </fieldset>
        {jeito === 'elementos' && <p className="liceu-nota">{CUIDADO}</p>}
        {jeito === 'meu' && meu && <div className="ds-campo"><span>Qual ritual</span><Seletor rotulo="Qual ritual" opcoes={rituais.map(ritual => ({ valor: ritual.id, rotulo: ritual.nome }))} value={meu.id} onChange={setRitualId} /></div>}
        {jeito === 'recebido' && <><label className="ds-campo"><span>Quem {palavras.fez}</span><input value={quem} maxLength={LIMITES.nome} onChange={e => setQuem(e.target.value)} /></label>
          <label className="ds-campo"><span>Como foi (opcional)</span><textarea rows={2} maxLength={LIMITES.texto} value={como} onChange={e => setComo(e.target.value)} /></label></>}
        {(jeito === 'recebido' || jeito === 'simples') && <label className="ds-campo"><span>Quando</span><CampoDeData rotulo="Quando" required max={hoje} value={dia} onChange={setDia} /></label>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">{jeito === 'recebido' ? 'Receber no altar' : jeito === 'simples' ? 'Salvar' : 'Começar a cerimônia'}</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => sair()}>Cancelar</button></div>
      </form>
    </SheetContent>
  </Sheet>;
}
