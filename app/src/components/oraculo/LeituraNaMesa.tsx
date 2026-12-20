import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Seletor } from '@/components/ui/Seletor';
import { ArrowLeft, RotateCw, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cartaPorId } from '@/lib/oraculo/cartas';
import { abandonar, anotar, colocar, concluir, cortar, embaralhar, escolher, marcarRevisita, podeConcluir, proximaPosicao, responderRevisita, retirar, trocarBaralho, virar, type Gesto, type Leitura, type PrazoDeRevisita } from '@/lib/oraculo/leitura';
import type { NotaDaCarta } from '@/lib/oraculo/notas';
import { etapaDoRitual, etapaNaMesa } from '@/lib/oraculo/ritual';
import { padroesDaLeitura } from '@/lib/oraculo/paralelos';
import { noDiaDaLeitura } from '@/lib/oraculo/com-o-app';
import type { RegistroMare } from '@/lib/mare/registros';
import type { Posicao } from '@/lib/oraculo/tiragens';
import { GradeDeCartas } from './Baralho';
import { FrenteDaCarta, VersoDaCarta } from './Carta';
import { Anotacao } from './Anotacao';
import { MinhaNotaNaLeitura, TextoDaCarta } from './FichaDaCarta';
import { imagemDaCarta } from './imagem';
import { Leque, LequeFechado } from './Leque';
import { Mesa } from './Mesa';
import { guardarInvertidas, lerInvertidas } from './preferencias';
import { Atalhos, CabecaDoResultado } from './Resultado';
import { Revelacao } from './Revelacao';
import { PassoNaMesa } from './Ritual';
import { diaPorExtenso } from './datas';
import { FotoDaMesa } from './FotoDaMesa';
import { baralhoUsado, nomeDoBaralho, type MeuBaralho } from '@/lib/oraculo/meus-baralhos';

/**
 * Os paralelos dentro da leitura (fase 3): só curiosidades, a partir de três cartas. Aparecem com a mesa inteira virada,
 * ou com a leitura encerrada: no meio, "nenhuma carta de Paus" diria o que ainda pode sair.
 */
/** A Lua e a Maré no dia da leitura (fase 3): lado a lado, só para ler. Quem não usa a Maré não ouve falar dela. */
function NoDia({ dia, mares }: { dia: string; mares: readonly RegistroMare[] }) {
  const no = useMemo(() => noDiaDaLeitura(dia, mares), [dia, mares]);
  return <p className="orac-nota orac-no-dia">
    No dia da leitura: {no.lua}, {no.iluminada}% iluminada.{no.usaMare ? (no.mare ? ` Na Maré: ${no.mare.nome.toLowerCase()}.` : ' Na Maré, sem registro nesse dia.') : ''}
  </p>;
}

function Padroes({ leitura }: { leitura: Leitura }) {
  const emCurso = leitura.estado === 'aberta' && (!!proximaPosicao(leitura) || leitura.mesa.some(item => !item.virada));
  const padroes = emCurso ? null : padroesDaLeitura(leitura);
  if (!padroes) return null;
  const { elementos, maiores, total, observacoes } = padroes;
  return <div className="orac-padroes">
    <p className="orac-nota">{leitura.estado === 'nao-terminada' ? `Nas ${total} cartas que chegaram a ser viradas:` : 'O que se repete e o que falta:'}</p>
    <ul className="orac-padroes-contagem" aria-label="Cartas por naipe">
      {elementos.map(item => <li key={item.elemento} data-vazio={!item.quantas || undefined}><strong>{item.quantas}</strong>{item.naipe}<small>{item.nome}</small></li>)}
      <li data-vazio={!maiores || undefined}><strong>{maiores}</strong>{maiores === 1 ? 'Maior' : 'Maiores'}<small>Arcanos</small></li>
    </ul>
    {observacoes.length > 0 && <ul className="orac-padroes-frases">{observacoes.map(frase => <li key={frase}>{frase}</li>)}</ul>}
    <p className="orac-nota">São curiosidades da mesa, para olhar o conjunto. Não somam nem se comparam com os seus pontos.</p>
  </div>;
}

const PRAZOS: ReadonlyArray<{ prazo: PrazoDeRevisita | null; nome: string }> = [{ prazo: null, nome: 'Não' }, { prazo: 7, nome: 'Em 7 dias' }, { prazo: 30, nome: 'Em 30 dias' }];

/**
 * Revisitar (ADR-014, fase 2): ao guardar, a pessoa escolhe 7 ou 30 dias; no dia, a leitura volta com a pergunta
 * "o que fez sentido?". Resposta livre, sem nota de acerto.
 */
function Revisitar({ leitura, hoje, aoMudar }: { leitura: Leitura; hoje: string; aoMudar: (gesto: Gesto) => void }) {
  const id = useId(), revisita = leitura.revisita;
  const chegou = !!revisita && leitura.estado !== 'aberta' && revisita.dia <= hoje;
  if (chegou || revisita?.resposta) return <section className="orac-conjunto orac-revisita" aria-labelledby={`${id}-revisita`}>
    <h3 id={`${id}-revisita`}>{revisita.resposta ? 'Revisitada' : 'Hora de revisitar'}</h3>
    <p className="orac-nota">Você marcou para olhar de novo {revisita.prazo} dias depois. Releia as cartas e o que anotou.</p>
    <Anotacao key="revisita" rotulo="O que fez sentido? O que mudou desde então?" linhas={3} valor={revisita.resposta}
      aoMudar={texto => aoMudar(atual => atual.revisita && atual.revisita.dia <= hoje ? responderRevisita(atual, texto, new Date(), hoje) : atual)} />
    {!revisita.resposta && <div className="orac-acoes">
      <button type="button" className="ds-elo" onClick={() => aoMudar(atual => atual.revisita?.resposta ? atual : marcarRevisita(atual, 7, hoje))}>Lembrar de novo em 7 dias</button>
      <button type="button" className="ds-elo" onClick={() => aoMudar(atual => atual.revisita?.resposta ? atual : marcarRevisita(atual, null, hoje))}>Não revisitar</button>
    </div>}
  </section>;
  return <section className="orac-conjunto orac-revisita" aria-labelledby={`${id}-revisita`}>
    <h3 id={`${id}-revisita`}>Voltar a esta leitura</h3>
    <fieldset className="orac-sentidos orac-prazos">
      <legend className="sr-only">Quando o Oráculo traz esta leitura de volta</legend>
      {PRAZOS.map(({ prazo, nome }) => <label key={nome}>
        <input type="radio" name={`${id}-prazo`} checked={(revisita?.prazo ?? null) === prazo} onChange={() => aoMudar(atual => atual.revisita?.resposta ? atual : marcarRevisita(atual, prazo, hoje))} />{nome}
      </label>)}
    </fieldset>
    <p className="orac-nota">{revisita ? `Em ${diaPorExtenso(revisita.dia, hoje)}, ela volta na aba Ler com a pergunta "o que fez sentido?".` : 'Daqui a alguns dias, as mesmas cartas com outros olhos. Sem nota de acerto.'}</p>
  </section>;
}

/** Uma leitura, da primeira carta à anotação final; depois de guardada, a mesma tela serve para reler. */
export function LeituraNaMesa({ leitura, hoje, aoMudar, aoApagar, aoFechar, notas = [], mares = [], baralhos = [] }: { leitura: Leitura; /** Meus baralhos (fase 4), para dizer com qual foi a leitura física. */ baralhos?: readonly MeuBaralho[]; hoje: string; aoMudar: (gesto: Gesto) => void; aoApagar: () => void; aoFechar: () => void; /** Minha anotação sobre cada carta, para lembrar ao lado do texto. */ notas?: readonly NotaDaCarta[]; /** A Maré, só para ler. */ mares?: readonly RegistroMare[] }) {
  const id = useId(), textos = useRef<HTMLDivElement>(null);
  const [invertidas, setInvertidas] = useState(lerInvertidas), [mistura, setMistura] = useState(0);
  const [registrando, setRegistrando] = useState<Posicao | null>(null), [confirmar, setConfirmar] = useState<'apagar' | 'encerrar' | null>(null), [aviso, setAviso] = useState('');
  const aberta = leitura.estado === 'aberta', virtual = leitura.modo === 'virtual', proxima = aberta ? proximaPosicao(leitura) : null;
  const fechadas = leitura.mesa.filter(item => !item.virada).length;
  const [semRitual, setSemRitual] = useState(false), etapa = semRitual ? null : etapaNaMesa(leitura);
  // A revelação começa quando todas as cartas estão na mesa e segue até a pessoa pedir a leitura, mesmo com tudo virado.
  const [segurando, setSegurando] = useState(false);
  const escolhendo = aberta && virtual && !!leitura.monte && !!proxima;
  const revelando = aberta && virtual && !proxima && !!leitura.mesa.length && (fechadas > 0 || segurando);

  const embaralhando = aberta && virtual && !leitura.monte;
  const resultado = !embaralhando && !escolhendo && !revelando && !proxima && !!leitura.mesa.length && !fechadas;
  const quando = `${diaPorExtenso(leitura.dia, hoje)}, ${virtual ? 'com o baralho do app' : leitura.baralho ? `com o baralho ${nomeDoBaralho(leitura.baralho, baralhos)}` : 'com o seu baralho'}${leitura.estado === 'nao-terminada' ? '. Não terminada' : ''}`;
  const nomeDaLeitura = leitura.cartaDoDia ? 'Carta do dia' : leitura.tiragem.nome;

  // A imagem começa a carregar quando a carta vai para a mesa, para já estar pronta na virada.
  const naMesa = leitura.mesa.map(item => item.carta).join(' ');
  useEffect(() => { for (const carta of naMesa.split(' ').filter(Boolean)) new Image().src = imagemDaCarta(carta); }, [naMesa]);

  const misturar = () => {
    guardarInvertidas(invertidas);
    aoMudar(atual => embaralhar(atual, invertidas));
    setMistura(vez => vez + 1);
    setAviso('Baralho embaralhado.');
  };
  const irAoTexto = (posicao: string) => {
    const alvo = textos.current?.querySelector<HTMLElement>(`[data-posicao="${CSS.escape(posicao)}"]`);
    alvo?.scrollIntoView({ block: 'start' });
    alvo?.focus({ preventScroll: true });
  };
  const tocar = (posicao: string) => {
    const item = leitura.mesa.find(carta => carta.posicao === posicao);
    if (!item) { if (aberta && !virtual) setRegistrando(leitura.tiragem.posicoes.find(p => p.id === posicao) ?? null); return; }
    if (item.virada) { irAoTexto(posicao); return; }
    aoMudar(atual => virar(atual, posicao));
    setAviso(`${leitura.tiragem.posicoes.find(p => p.id === posicao)?.nome}: ${cartaPorId(item.carta)?.nome}${item.invertida ? ', invertida' : ''}.`);
  };

  const guia = !aberta ? null
    : proxima ? (virtual ? null : 'Toque num lugar da mesa e escolha a carta que saiu nele.')
      : fechadas ? `Toque em cada carta para virar. ${fechadas === 1 ? 'Falta uma.' : `Faltam ${fechadas}.`}` : null;

  return <article className="orac-leitura">
    <button type="button" className="ds-elo" onClick={aoFechar}><ArrowLeft size={16} aria-hidden="true" />Voltar ao Oráculo</button>
    {embaralhando ? <header className="orac-titulo">
      <h2>Embaralhe as cartas</h2>
      <p>Segure a pergunta por um instante. Quando sentir que é hora, embaralhe.</p>
      {leitura.pergunta && <p className="orac-pergunta">{leitura.pergunta}</p>}
    </header> : escolhendo ? <header className="orac-titulo">
      <h2>Escolha {leitura.tiragem.posicoes.length === 1 ? 'a sua carta' : <><em>{leitura.tiragem.posicoes.length}</em> cartas</>}</h2>
      {leitura.pergunta && <p className="orac-pergunta">{leitura.pergunta}</p>}
    </header> : resultado ? <CabecaDoResultado titulo={leitura.mesa.length === 1 ? 'A carta mostrou a sua mensagem' : 'As cartas mostraram a sua mensagem'} detalhe={`${nomeDaLeitura}. ${quando}`} pergunta={leitura.pergunta} />
    : !revelando && <header>
      <h2>{nomeDaLeitura}</h2>
      <p className="orac-nota">{quando}</p>
      {leitura.pergunta && <p className="orac-pergunta">{leitura.pergunta}</p>}
    </header>}

    {etapa && <PassoNaMesa etapa={etapa} fisica={!virtual} aoEsconder={() => setSemRitual(true)} />}

    {embaralhando ? <section className="orac-embaralhar" aria-label="Embaralhar">
      <LequeFechado />
      <span className="orac-moldura"><button type="button" className="ds-botao orac-cta" data-tipo="primario" onClick={misturar}>Embaralhar</button></span>
      <label className="orac-marcar"><input type="checkbox" checked={invertidas} onChange={event => setInvertidas(event.target.checked)} />Deixar sair cartas invertidas</label>
    </section> : revelando ? <Revelacao leitura={leitura} aoFim={() => { setSegurando(false); window.scrollTo({ top: 0 }); }} aoVirar={posicao => { setSegurando(true); tocar(posicao); }} />
    : escolhendo ? <>
      {leitura.tiragem.posicoes.length > 1 && <ol className="orac-marcadores" aria-label="Cartas escolhidas">
        {leitura.tiragem.posicoes.map((posicao, i) => {
          const posta = leitura.mesa.some(item => item.posicao === posicao.id);
          return <li key={posicao.id} data-posta={posta ? '' : undefined} data-atual={posicao.id === proxima!.id ? '' : undefined}>
            {posta ? <VersoDaCarta /> : <span aria-hidden="true">{i + 1}</span>}<span className="sr-only">{posicao.nome}: {posta ? 'carta escolhida' : 'por escolher'}</span>
          </li>;
        })}
      </ol>}
      <Leque key={mistura} quantas={leitura.monte!.length} posicao={proxima!.nome}
        aoPegar={indice => { aoMudar(atual => escolher(atual, indice)); setAviso(`Carta posta em ${proxima!.nome}, fechada.`); }}
        aoCortar={leitura.mesa.length ? undefined : indice => { aoMudar(atual => cortar(atual, indice)); setAviso('Monte cortado.'); }} />
      {!leitura.mesa.length && <div className="orac-acoes orac-acoes-centro"><button type="button" className="ds-elo" onClick={misturar}>Embaralhar de novo</button></div>}
    </> : <>
      <Mesa leitura={leitura} atual={proxima?.id} aoTocar={tocar} />
      {guia && <p className="orac-guia">{guia}</p>}
    </>}
    <p className="sr-only" role="status">{aviso}</p>

    {!revelando && <>
    <div ref={textos} className="orac-textos" data-resultado={resultado ? '' : undefined}>
      {leitura.tiragem.posicoes.map((posicao, i) => {
        const item = leitura.mesa.find(carta => carta.posicao === posicao.id), carta = item?.virada ? cartaPorId(item.carta) : undefined;
        if (!item || !carta) return null;
        return <section key={posicao.id} data-posicao={posicao.id} tabIndex={-1} aria-labelledby={`${id}-${posicao.id}`}>
          <p className="orac-posicao"><span aria-hidden="true">{i + 1}</span>{posicao.nome}</p>
          {posicao.pergunta && <p className="orac-nota">{posicao.pergunta}</p>}
          <h3 id={`${id}-${posicao.id}`}>{carta.nome}{item.invertida && <small>, invertida</small>}</h3>
          {resultado && <div className="orac-resultado-carta"><FrenteDaCarta carta={carta} invertida={item.invertida} grande /></div>}
          <TextoDaCarta carta={carta} invertida={item.invertida} />
          <MinhaNotaNaLeitura carta={carta.id} notas={notas} />
          {aberta && !virtual && <div className="orac-acoes">
            <button type="button" className="ds-elo" onClick={() => aoMudar(atual => colocar(atual, posicao.id, carta.id, !item.invertida))}><RotateCw size={16} aria-hidden="true" />{item.invertida ? 'Saiu normal' : 'Saiu invertida'}</button>
            <button type="button" className="ds-elo" onClick={() => setRegistrando(posicao)}>Trocar a carta</button>
            <button type="button" className="ds-elo" onClick={() => aoMudar(atual => retirar(atual, posicao.id))}>Tirar da mesa</button>
          </div>}
          <Anotacao key={carta.id} rotulo="O que ela me diz aqui" valor={item.anotacao} aoMudar={texto => aoMudar(atual => atual.mesa.some(outra => outra.posicao === posicao.id && outra.carta === carta.id) ? anotar(atual, texto, posicao.id) : atual)} />
        </section>;
      })}
    </div>

    {!virtual && (leitura.baralho || baralhos.some(item => !item.guardado)) && <label className="orac-campo ds-campo orac-qual-baralho"><span>Com qual baralho</span>
      <Seletor rotulo="Com qual baralho" value={leitura.baralho?.id ?? ''} onChange={valor => { const novo = baralhos.find(item => item.id === valor); aoMudar(atual => trocarBaralho(atual, novo && baralhoUsado(novo))); setAviso(novo ? `Leitura com o baralho ${novo.nome}.` : 'Leitura sem dizer o baralho.'); }}
        opcoes={[...baralhos.filter(item => !item.guardado || item.id === leitura.baralho?.id).map(item => ({ valor: item.id, rotulo: item.nome })),
          ...(leitura.baralho && !baralhos.some(item => item.id === leitura.baralho!.id) ? [{ valor: leitura.baralho.id, rotulo: leitura.baralho.nome }] : []),
          { valor: '', rotulo: 'Sem dizer qual' }]} /></label>}
    {!virtual && <FotoDaMesa leitura={leitura.id} />}

    {leitura.mesa.some(item => item.virada) && <section className="orac-conjunto" aria-labelledby={`${id}-conjunto`}>
      <h3 id={`${id}-conjunto`}>A leitura inteira</h3>
      <Padroes leitura={leitura} />
      <NoDia dia={leitura.dia} mares={mares} />
      <Anotacao rotulo="O que o conjunto me mostra" valor={leitura.anotacao} aoMudar={texto => aoMudar(atual => anotar(atual, texto))} />
    </section>}

    {leitura.mesa.some(item => item.virada) && <Revisitar leitura={leitura} hoje={hoje} aoMudar={aoMudar} />}

    {etapa === 'interpretar' && <aside className="orac-ritual orac-ritual-mesa" aria-label="Ritual de leitura">
      <p className="orac-ritual-passo">Passo 6 de 6 · <strong>{etapaDoRitual('encerrar').nome}</strong></p>
      <p>{etapaDoRitual('encerrar').texto}</p>
    </aside>}

    <footer className="orac-acoes">
      {podeConcluir(leitura) && <span className="orac-moldura"><button type="button" className="ds-botao orac-cta" data-tipo="primario" onClick={() => { aoMudar(concluir); aoFechar(); }}>Guardar no diário</button></span>}
      {aberta && !podeConcluir(leitura) && <button type="button" className="ds-elo" onClick={() => setConfirmar('encerrar')}>Encerrar sem terminar</button>}
      <button type="button" className="ds-elo" onClick={() => setConfirmar('apagar')}><Trash2 size={16} aria-hidden="true" />Apagar a leitura</button>
    </footer>
    {resultado && leitura.tiragem.posicoes.length > 1 && <Atalhos textos={textos} posicoes={leitura.tiragem.posicoes} />}
    </>}

    <Dialog open={!!registrando} onOpenChange={abrir => { if (!abrir) setRegistrando(null); }}>
      {registrando && <DialogContent className="elemental-system orac orac-ficha ds-folha" onOpenAutoFocus={event => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="orac-ficha-titulo">{registrando.nome}</DialogTitle>
          <DialogDescription>Qual carta saiu aqui? Se ela saiu invertida, marque depois, no texto dela.</DialogDescription>
        </DialogHeader>
        <GradeDeCartas acao="Escolher" usadas={new Set(leitura.mesa.map(item => item.carta))}
          aoEscolher={carta => { aoMudar(atual => colocar(atual, registrando.id, carta.id)); setAviso(`${registrando.nome}: ${carta.nome}.`); setRegistrando(null); }} />
      </DialogContent>}
    </Dialog>

    <AlertDialog open={!!confirmar} onOpenChange={abrir => { if (!abrir) setConfirmar(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{confirmar === 'apagar' ? 'Apagar esta leitura?' : 'Encerrar sem terminar?'}</AlertDialogTitle>
          <AlertDialogDescription>{confirmar === 'apagar' ? `As cartas, a pergunta e as anotações saem do diário${virtual ? '' : ', e a foto da mesa sai deste aparelho'}. Não dá para desfazer.` : 'Ela fica no diário como não terminada, e as cartas que faltam não podem mais ser tiradas.'}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Continuar com ela</AlertDialogCancel>
          <AlertDialogAction onClick={() => { if (confirmar === 'apagar') aoApagar(); else aoMudar(abandonar); aoFechar(); }}>{confirmar === 'apagar' ? 'Apagar' : 'Encerrar'}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </article>;
}
