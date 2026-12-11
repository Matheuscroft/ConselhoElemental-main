import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, RotateCw, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cartaPorId } from '@/lib/oraculo/cartas';
import { abandonar, anotar, colocar, concluir, cortar, embaralhar, escolher, LIMITES, podeConcluir, proximaPosicao, retirar, virar, type Gesto, type Leitura } from '@/lib/oraculo/leitura';
import type { Posicao } from '@/lib/oraculo/tiragens';
import { GradeDeCartas } from './Baralho';
import { VersoDaCarta } from './Carta';
import { TextoDaCarta } from './FichaDaCarta';
import { imagemDaCarta } from './imagem';
import { Leque } from './Leque';
import { Mesa } from './Mesa';
import { guardarInvertidas, lerInvertidas } from './preferencias';
import { diaPorExtenso } from './datas';

const ESPERA_PARA_GRAVAR = 800;

/** Grava sozinha: depois de uma pausa na digitação, ao sair do campo, da tela ou do app. */
function Anotacao({ rotulo, valor = '', aoMudar }: { rotulo: string; valor?: string; aoMudar: (texto: string) => void }) {
  const [texto, setTexto] = useState(valor);
  const gravar = () => { if (texto.trim() !== valor) aoMudar(texto); };
  useEffect(() => {
    if (texto.trim() === valor) return undefined;
    const espera = setTimeout(() => aoMudar(texto), ESPERA_PARA_GRAVAR);
    return () => clearTimeout(espera);
  }, [texto, valor, aoMudar]);
  const pendente = useRef<(() => void) | null>(null);
  useEffect(() => { pendente.current = texto.trim() === valor ? null : () => aoMudar(texto); });
  useEffect(() => {
    const gravarPendente = () => { pendente.current?.(); pendente.current = null; };
    const aoEsconder = () => { if (document.visibilityState === 'hidden') gravarPendente(); };
    document.addEventListener('visibilitychange', aoEsconder);
    return () => { document.removeEventListener('visibilitychange', aoEsconder); gravarPendente(); };
  }, []);
  return <label className="orac-campo">{rotulo}
    <textarea rows={2} maxLength={LIMITES.anotacao} value={texto} onChange={event => setTexto(event.target.value)} onBlur={gravar} /></label>;
}

/** Uma leitura, da primeira carta à anotação final; depois de guardada, a mesma tela serve para reler. */
export function LeituraNaMesa({ leitura, hoje, aoMudar, aoApagar, aoFechar }: { leitura: Leitura; hoje: string; aoMudar: (gesto: Gesto) => void; aoApagar: () => void; aoFechar: () => void }) {
  const id = useId(), textos = useRef<HTMLDivElement>(null);
  const [invertidas, setInvertidas] = useState(lerInvertidas), [mistura, setMistura] = useState(0);
  const [registrando, setRegistrando] = useState<Posicao | null>(null), [confirmar, setConfirmar] = useState<'apagar' | 'encerrar' | null>(null), [aviso, setAviso] = useState('');
  const aberta = leitura.estado === 'aberta', virtual = leitura.modo === 'virtual', proxima = aberta ? proximaPosicao(leitura) : null;
  const fechadas = leitura.mesa.filter(item => !item.virada).length;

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
    <header>
      <h2>{leitura.cartaDoDia ? 'Carta do dia' : leitura.tiragem.nome}</h2>
      <p className="orac-nota">{diaPorExtenso(leitura.dia, hoje)}, {virtual ? 'com o baralho do app' : 'com o seu baralho'}{leitura.estado === 'nao-terminada' ? '. Não terminada' : ''}</p>
      {leitura.pergunta && <p className="orac-pergunta">{leitura.pergunta}</p>}
    </header>

    {aberta && virtual && !leitura.monte ? <section className="orac-embaralhar" aria-label="Embaralhar">
      <div className="orac-monte" aria-hidden="true"><VersoDaCarta /><VersoDaCarta /><VersoDaCarta /></div>
      <p>Segure a pergunta por um instante. Quando sentir que é hora, embaralhe.</p>
      <label className="orac-marcar"><input type="checkbox" checked={invertidas} onChange={event => setInvertidas(event.target.checked)} />Deixar sair cartas invertidas</label>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={misturar}>Embaralhar</button>
    </section> : <>
      <Mesa leitura={leitura} atual={proxima?.id} aoTocar={tocar} />
      {guia && <p className="orac-guia">{guia}</p>}
    </>}
    <p className="sr-only" role="status">{aviso}</p>

    {aberta && virtual && leitura.monte && proxima && <section aria-label="Escolher a carta">
      <Leque key={mistura} quantas={leitura.monte.length} posicao={proxima.nome}
        aoPegar={indice => { aoMudar(atual => escolher(atual, indice)); setAviso(`Carta posta em ${proxima.nome}, fechada.`); }}
        aoCortar={leitura.mesa.length ? undefined : indice => { aoMudar(atual => cortar(atual, indice)); setAviso('Monte cortado.'); }} />
      {!leitura.mesa.length && <div className="orac-acoes orac-acoes-centro"><button type="button" className="ds-elo" onClick={misturar}>Embaralhar de novo</button></div>}
    </section>}

    <div ref={textos} className="orac-textos">
      {leitura.tiragem.posicoes.map((posicao, i) => {
        const item = leitura.mesa.find(carta => carta.posicao === posicao.id), carta = item?.virada ? cartaPorId(item.carta) : undefined;
        if (!item || !carta) return null;
        return <section key={posicao.id} data-posicao={posicao.id} tabIndex={-1} aria-labelledby={`${id}-${posicao.id}`}>
          <p className="orac-posicao"><span aria-hidden="true">{i + 1}</span>{posicao.nome}</p>
          <p className="orac-nota">{posicao.pergunta}</p>
          <h3 id={`${id}-${posicao.id}`}>{carta.nome}{item.invertida && <small>, invertida</small>}</h3>
          <TextoDaCarta carta={carta} invertida={item.invertida} />
          {aberta && !virtual && <div className="orac-acoes">
            <button type="button" className="ds-elo" onClick={() => aoMudar(atual => colocar(atual, posicao.id, carta.id, !item.invertida))}><RotateCw size={16} aria-hidden="true" />{item.invertida ? 'Saiu normal' : 'Saiu invertida'}</button>
            <button type="button" className="ds-elo" onClick={() => setRegistrando(posicao)}>Trocar a carta</button>
            <button type="button" className="ds-elo" onClick={() => aoMudar(atual => retirar(atual, posicao.id))}>Tirar da mesa</button>
          </div>}
          <Anotacao key={carta.id} rotulo="O que ela me diz aqui" valor={item.anotacao} aoMudar={texto => aoMudar(atual => atual.mesa.some(outra => outra.posicao === posicao.id && outra.carta === carta.id) ? anotar(atual, texto, posicao.id) : atual)} />
        </section>;
      })}
    </div>

    {leitura.mesa.some(item => item.virada) && <section className="orac-conjunto" aria-labelledby={`${id}-conjunto`}>
      <h3 id={`${id}-conjunto`}>A leitura inteira</h3>
      <Anotacao rotulo="O que o conjunto me mostra" valor={leitura.anotacao} aoMudar={texto => aoMudar(atual => anotar(atual, texto))} />
    </section>}

    <footer className="orac-acoes">
      {podeConcluir(leitura) && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => { aoMudar(concluir); aoFechar(); }}>Guardar no diário</button>}
      {aberta && !podeConcluir(leitura) && <button type="button" className="ds-elo" onClick={() => setConfirmar('encerrar')}>Encerrar sem terminar</button>}
      <button type="button" className="ds-elo" onClick={() => setConfirmar('apagar')}><Trash2 size={16} aria-hidden="true" />Apagar a leitura</button>
    </footer>

    <Dialog open={!!registrando} onOpenChange={abrir => { if (!abrir) setRegistrando(null); }}>
      {registrando && <DialogContent className="elemental-system orac orac-ficha ds-glass-float" onOpenAutoFocus={event => event.preventDefault()}>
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
          <AlertDialogDescription>{confirmar === 'apagar' ? 'As cartas, a pergunta e as anotações saem do diário. Não dá para desfazer.' : 'Ela fica no diário como não terminada, e as cartas que faltam não podem mais ser tiradas.'}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Continuar com ela</AlertDialogCancel>
          <AlertDialogAction onClick={() => { if (confirmar === 'apagar') aoApagar(); else aoMudar(abandonar); aoFechar(); }}>{confirmar === 'apagar' ? 'Apagar' : 'Encerrar'}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </article>;
}
