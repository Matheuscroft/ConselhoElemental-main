/** Os objetos consagrados (ADR-031, fase 3): a aba, a ficha de cada um e "Com você hoje". */
import { useState } from 'react';
import { Check, Gem, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { dataCurta } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ID_DA_CERIMONIA } from '@/lib/altar/cerimonia';
import { comigoNoDia, consagradosDe, diasCom, historiaDo, nomeDoTipo, perguntaRenovar, poderDe, ultimaConsagracao } from '@/lib/altar/consagrados';
import type { Pratica } from '@/lib/altar/praticas';
import { botaoDeConsagrar, palavraComum, palavrasDe, palavrasDoObjeto } from '@/lib/altar/meus-caminhos';
import { caminhosDe, rituaisDe, type Consagrado } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { degrauDe } from '@/lib/mare/registros';
import { useAppStore } from '@/stores/appStore';
import { fazer } from './fazer';
import { FolhaDoConsagrado } from './FolhaDoConsagrado';
import { MagoComObjetos } from './MagoComObjetos';
import { Marca } from './Marca';
import { FotoDoObjeto } from './FotoDoObjeto';
import { PoderDoObjeto } from './PoderDoObjeto';
import { useDescartarFotosDosObjetos } from './useDescartarFotos';

const loja = useAppStore.getState;
export type AoConsagrar = (ritualId: string, objetoId: string) => void;

function BotaoComigo({ objeto, hoje }: { objeto: Consagrado; hoje: string }) {
  const registros = useAppStore(state => state.altarRegistros), espelho = useAppStore(state => state.espelhoItens);
  const marcado = registros.some(item => item.kind === 'comigo' && item.paiId === objeto.id && item.dia === hoje), pelaPeca = !marcado && diasCom(objeto, registros, espelho).includes(hoje);
  if (pelaPeca) return <span className="altar-anotado"><Check size={16} aria-hidden="true" />Com você, pelo Espelho</span>;
  return <button type="button" className="ds-botao" data-tipo={marcado ? 'fantasma' : 'secundario'} aria-pressed={marcado} aria-label={`Está comigo hoje: ${objeto.nome}`} onClick={() => fazer(() => loja().marcarComigo(objeto.id, !marcado))}>{marcado && <Check size={16} aria-hidden="true" />}{marcado ? 'Com você' : 'Está comigo'}</button>;
}

/** Na aba Hoje. Sem objeto cadastrado, não ocupa lugar. */
export function ComVoceHoje({ hoje, aoAnotar }: { hoje: string; aoAnotar: (pratica: Pratica) => void }) {
  const itens = useAppStore(state => state.altarItens), registros = useAppStore(state => state.altarRegistros), espelho = useAppStore(state => state.espelhoItens);
  const objetos = consagradosDe(itens).filter(objeto => !objeto.guardado), comigo = comigoNoDia(itens, registros, espelho, hoje), longe = objetos.filter(objeto => !comigo.includes(objeto));
  if (!objetos.length) return null;
  return <section className="ds-moldura" aria-labelledby="altar-comigo">
    <h2 id="altar-comigo" className="ds-titulo-ornado">Com você hoje</h2>
    <MagoComObjetos comigo={comigo} />
    {comigo.length > 0 ? <ul className="liceu-lista liceu-fios">{comigo.map(objeto => <li key={objeto.id} className="altar-comigo">
      <div className="altar-linha"><Marca marca={objeto.marca} /><div><strong>{objeto.nome}</strong>{(objeto.paraQue || objeto.poder) && <small>{objeto.paraQue ?? poderDe(objeto.poder)?.nome}</small>}</div><BotaoComigo objeto={objeto} hoje={hoje} /></div>
      {objeto.poder && <div className="altar-efeito"><PoderDoObjeto objeto={objeto} hoje={hoje} aoAnotar={aoAnotar} /></div>}
    </li>)}</ul> : <p className="liceu-nota altar-quieto">O que você leva hoje?</p>}
    {longe.length > 0 && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Marcar o que está com você">{longe.map(objeto => <button key={objeto.id} type="button" aria-pressed={false} aria-label={`Está comigo hoje: ${objeto.nome}`} onClick={() => fazer(() => loja().marcarComigo(objeto.id, true))}><Plus size={14} aria-hidden="true" />{objeto.nome}</button>)}</div>}
  </section>;
}

export function Objetos({ hoje, aoConsagrar, aoNovo }: { hoje: string; aoConsagrar: AoConsagrar; aoNovo: () => void }) {
  const itens = useAppStore(state => state.altarItens), objetos = consagradosDe(itens), ativos = objetos.filter(objeto => !objeto.guardado), guardados = objetos.filter(objeto => objeto.guardado), renovar = ativos.filter(objeto => perguntaRenovar(objeto, hoje));
  const caminhos = caminhosDe(itens), palavras = palavraComum(caminhos) ?? palavrasDe('consagrar'), botao = botaoDeConsagrar(caminhos);
  const [folha, setFolha] = useState<Consagrado | null>(null), [ficha, setFicha] = useState<string | null>(null), aberto = objetos.find(objeto => objeto.id === ficha);
  const linha = (objeto: Consagrado) => <li key={objeto.id} className={objeto.marca && 'altar-com-marca'}><Marca marca={objeto.marca} /><button type="button" className="altar-pratica" onClick={() => setFicha(objeto.id)}><strong>{objeto.nome}</strong><small>{[nomeDoTipo(objeto.tipo), objeto.paraQue].filter(Boolean).join(' · ')}</small></button></li>;
  return <>
    {!objetos.length ? <section className="ds-moldura"><div className="ds-convite">
      <span className="ds-convite-medalhao"><Gem aria-hidden="true" /></span>
      <h2>O que você {palavras.fez}</h2>
      <p>Um colar, um terço, uma pedra, um baralho. Diga para quê, e ele passa a fazer algo no dia em que estiver com você.</p>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={aoNovo}><Plus size={16} aria-hidden="true" />{botao}</button>
    </div></section> : <>
      {renovar.length > 0 && <section className="ds-moldura" aria-labelledby="altar-renovar">
        <h2 id="altar-renovar" className="ds-titulo-ornado">Quer renovar?</h2>
        <ul className="liceu-lista liceu-fios">{renovar.map(objeto => <li key={objeto.id} className="altar-linha">
          <div><strong>{objeto.nome}</strong><small>Desde {dataCurta(ultimaConsagracao(objeto))}. Ele continua valendo.</small></div>
          <div className="altar-botoes"><Renovar objeto={objeto} aoConsagrar={aoConsagrar} /><button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Não perguntar mais: ${objeto.nome}`} onClick={() => fazer(() => loja().pararDeRenovar(objeto.id))}>Não precisa</button></div>
        </li>)}</ul>
      </section>}
      <section className="ds-moldura" aria-labelledby="altar-objetos">
        <h2 id="altar-objetos" className="ds-titulo-ornado">Seus objetos</h2>
        {ativos.length > 0 ? <ul className="liceu-lista liceu-fios">{ativos.map(linha)}</ul> : <p className="liceu-nota altar-quieto">Todos estão guardados.</p>}
        {guardados.length > 0 && <details className="altar-grupo"><summary>Guardados <small>{guardados.length}</small></summary><ul className="liceu-lista liceu-fios">{guardados.map(linha)}</ul></details>}
        <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={aoNovo}><Plus size={16} aria-hidden="true" />{botao}</button></div>
      </section>
    </>}
    {aberto && !folha && <FichaDoObjeto objeto={aberto} hoje={hoje} aoConsagrar={(ritual, objeto) => { setFicha(null); aoConsagrar(ritual, objeto); }} aoMudar={() => setFolha(aberto)} aoFechar={() => setFicha(null)} />}
    {folha && <FolhaDoConsagrado objeto={folha} aoFechar={() => setFolha(null)} />}
  </>;
}

/** Com ritual ligado, renovar é fazer o ritual; sem ele, é a cerimônia curta. As duas pagam como qualquer ritual. */
function Renovar({ objeto, aoConsagrar }: { objeto: Consagrado; aoConsagrar: AoConsagrar }) {
  const itens = useAppStore(state => state.altarItens), ritual = rituaisDe(itens).find(item => item.id === objeto.ritualId && !item.guardado), feito = ultimaConsagracao(objeto) === dailyDateKey(new Date());
  if (ritual) return <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Fazer ${ritual.nome} com ${objeto.nome}`} onClick={() => aoConsagrar(ritual.id, objeto.id)}><Play size={16} aria-hidden="true" />{ritual.nome}</button>;
  return <button type="button" className="ds-botao" data-tipo="secundario" disabled={feito} aria-label={`Renovar: ${objeto.nome}`} onClick={() => aoConsagrar(ID_DA_CERIMONIA, objeto.id)}>{feito ? `${palavrasDoObjeto(objeto.caminhoId, caminhosDe(itens)).feito.replace(/^./u, letra => letra.toUpperCase())} hoje` : 'Renovar'}</button>;
}

export function FichaDoObjeto({ objeto, hoje, aoConsagrar, aoMudar, aoFechar }: { objeto: Consagrado; hoje: string; aoConsagrar: AoConsagrar; aoMudar: () => void; aoFechar: () => void }) {
  const registros = useAppStore(state => state.altarRegistros), espelho = useAppStore(state => state.espelhoItens), mares = useAppStore(state => state.mares), baralho = useAppStore(state => state.baralhosDoOraculo.find(item => item.id === objeto.baralhoId));
  const descartar = useDescartarFotosDosObjetos(), [pedir, confirmacao] = useConfirmar(), historia = historiaDo(objeto, registros, espelho, mares), poder = poderDe(objeto.poder);
  const caminhos = caminhosDe(useAppStore(state => state.altarItens)), caminho = caminhos.find(item => item.id === objeto.caminhoId), { feito } = palavrasDoObjeto(objeto.caminhoId, caminhos), Feito = feito[0].toUpperCase() + feito.slice(1);
  const peca = espelho.find(item => item.kind === 'peca' && item.id === objeto.pecaId);
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{objeto.nome}</SheetTitle><SheetDescription>{[nomeDoTipo(objeto.tipo), objeto.paraQue].filter(Boolean).join(' · ')}</SheetDescription></SheetHeader>
      <div className="altar-folha-corpo">
        {objeto.marca && <div className="altar-marca-grande"><Marca marca={objeto.marca} /></div>}
        {objeto.foto && <FotoDoObjeto foto={objeto.foto} alt={objeto.nome} />}
        <p className="liceu-nota">{Feito} por {objeto.quem ?? 'você'}, {dataCurta(objeto.dia)}.{caminho && caminhos.length > 1 ? ` Do caminho: ${caminho.nome}.` : ''}{objeto.renovado?.length ? ` Renovado em ${dataCurta(objeto.renovado.at(-1)!)}.` : ''}</p>
        {objeto.como && <p className="altar-nota">{objeto.como}</p>}
        {poder && <p><strong>{poder.nome}.</strong> {poder.oQueFaz}</p>}
        {objeto.frase && <p className="altar-frase">{objeto.frase}</p>}
        {(peca || baralho) && <p className="liceu-nota">{[peca?.kind === 'peca' && `No Espelho: ${peca.nome}`, baralho && `No Oráculo: ${baralho.nome}`].filter(Boolean).join('. ')}.</p>}
        <section className="altar-passos" aria-label="A história dele"><h3>A história dele</h3>
          {historia.dias ? <>
            <p>{historia.dias === 1 ? '1 dia com você' : `${historia.dias} dias com você`}{historia.ultimo && historia.ultimo !== hoje ? `, o último em ${dataCurta(historia.ultimo)}` : ''}.</p>
            {historia.praticas.length > 0 && <p className="liceu-nota">Nesses dias você fez: {historia.praticas.slice(0, 5).map(item => item.vezes > 1 ? `${item.nome} (${item.vezes} vezes)` : item.nome).join(', ')}.</p>}
            {historia.mare && <p className="liceu-nota">A Maré de {historia.mare.dias} desses dias ficou, em média, em “{degrauDe(Math.round(historia.mare.media)).nome}”. É só o que andou junto, sem dizer que um causou o outro.</p>}
          </> : <p className="liceu-nota">Marque os dias em que ele está com você, e a história aparece aqui.</p>}
        </section>
        <div className="liceu-acoes">
          {!objeto.guardado && <BotaoComigo objeto={objeto} hoje={hoje} />}
          {!objeto.guardado && <Renovar objeto={objeto} aoConsagrar={aoConsagrar} />}
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoMudar}><Pencil size={16} aria-hidden="true" />Mudar</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { if (fazer(() => loja().guardarConsagrado(objeto.id, !objeto.guardado))) aoFechar(); }}>{objeto.guardado ? 'Trazer de volta' : 'Guardar'}</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Apagar "${objeto.nome}"?`, texto: 'Saem a ficha, a foto e os dias com ele. O diário e os pontos ficam. Não dá para desfazer.', acao: 'Apagar', aoConfirmar: () => { descartar(loja().removerConsagrado(objeto.id)); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button>
        </div>
      </div>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}
