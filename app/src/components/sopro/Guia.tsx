import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Check, MessageSquareText, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { EscolhaDoSentir } from '@/components/altar/comum';
import { useTelaAcesa } from '@/components/foco/useTelaAcesa';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { chaveDaPratica, jaFoiPaga } from '@/lib/altar/pontos';
import type { Sentir } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { SONS, type PraticaDoSopro } from '@/lib/sopro/praticas';
import { CALMO, MINIMO, abrirSessao, continuar, falaEm, minutosFeitos, noAr, pausar, relogio, segundosDa, type Escolhas } from '@/lib/sopro/sessao';
import { useAppStore } from '@/stores/appStore';
import { Cena } from './Cena';
import { flor, pintar, type Quadro } from './cenas';
import { calarVoz, dizer, temVoz, type SonsDoSopro } from './sons';

/** Como a pessoa saiu. `depois`: terminou e fechou sem responder, e a casa do Sopro ainda convida a anotar. */
export type SaidaDoGuia = 'anotou' | 'sem-anotar' | 'depois' | 'cedo';

/** Aberto por um toque: `sons` já vem com o áudio liberado, e quem abre é quem cala ao fechar. `aoTerminar` guarda o que falta anotar. */
export function Guia({ pratica, escolhas, sons, aoTerminar, aoFechar }: { pratica: PraticaDoSopro; escolhas: Escolhas; sons: SonsDoSopro; aoTerminar: (minutos: number, dia: string) => void; aoFechar: (saida: SaidaDoGuia) => void }) {
  const [sessao, setSessao] = useState(() => abrirSessao(pratica, escolhas, Date.now())), [agora, setAgora] = useState(Date.now), [dia] = useState(() => dailyDateKey(new Date()));
  const [som, setSom] = useState(escolhas.som !== 'nenhum'), [voz, setVoz] = useState(escolhas.voz && temVoz()), [aviso, setAviso] = useState(''), [feito, setFeito] = useState<number>(), memoria = useRef<Quadro['memoria']>({});
  const segundos = segundosDa(sessao, agora), correndo = sessao.desde !== undefined && feito === undefined, chegando = segundos < 0, falas = pratica.falas ?? [], fala = falas.length ? falaEm(falas.length, segundos, sessao.total) : 0;
  const ar = sessao.ritmo && noAr(sessao.ritmo, segundos), diz = chegando ? 'Acomode-se' : ar ? ar.texto : falas[fala], qualSom = escolhas.som === 'nenhum' ? 'vento' : escolhas.som;
  useTelaAcesa(correndo);

  const terminar = (minutos: number) => { sons.calar(); calarVoz(); if (!pratica.mudo && pratica.porta !== 'noite') sons.sino(); setFeito(minutos); aoTerminar(minutos, dia); };
  const bater = useEffectEvent(() => { const quando = Date.now(); setAgora(quando); if (segundosDa(sessao, quando) >= sessao.total) terminar(sessao.min); });
  useEffect(() => { if (!correndo) return; const relogioVivo = window.setInterval(() => bater(), 200); return () => window.clearInterval(relogioVivo); }, [correndo]);
  useEffect(() => { if (voz && correndo && !chegando) dizer(diz); }, [diz, voz, correndo, chegando]);
  useEffect(() => { if (ar && correndo) sons.ar(ar.ar); });
  useEffect(() => { if (!aviso) return; const some = window.setTimeout(() => setAviso(''), 2200); return () => window.clearTimeout(some); }, [aviso]);

  const alternar = () => {
    const quando = Date.now(); setAgora(quando);
    if (correndo) { setSessao(pausar(sessao, quando)); sons.calar(); calarVoz(); return; }
    setSessao(continuar(sessao, quando)); if (som) sons.tocar(qualSom, sessao.hz);
  };
  const mudarSom = () => { setSom(!som); if (som) sons.calar(); else if (correndo) sons.tocar(qualSom, sessao.hz); setAviso(som ? 'Sem som' : SONS.find(item => item.id === qualSom)!.nome); };
  const mudarVoz = () => { setVoz(!voz); if (voz) calarVoz(); setAviso(voz ? 'Voz desligada' : 'Lendo em voz alta'); };
  /** Sair com um minuto ou mais ainda vale o que foi feito; antes disso, só fecha. */
  const sair = () => { if (feito !== undefined) return aoFechar('depois'); if (segundos < MINIMO) return aoFechar('cedo'); terminar(minutosFeitos(sessao, segundos)); };

  return <Dialog open onOpenChange={aberto => { if (!aberto) sair(); }}>
    <DialogContent showCloseButton={false} tabIndex={-1} onOpenAutoFocus={evento => { evento.preventDefault(); (evento.currentTarget as HTMLElement).focus({ preventScroll: true }); }} className="elemental-system liceu sopro-guia" data-element="ar" data-fim={feito !== undefined || undefined} style={{ '--cor': sessao.cor } as CSSProperties}>
      {feito !== undefined ? <Fim pratica={pratica} minutos={feito} dia={dia} aoFechar={aoFechar} /> : <>
        <Cena className="sopro-cena" desenhar={(c, w, h, s) => {
          const t = segundosDa(sessao, Date.now()), a = noAr(sessao.ritmo ?? CALMO, sessao.ritmo ? t : s);
          pintar(c, w, h, pratica, { s, anda: Math.min(1, Math.max(0, t) / sessao.total), ar: t < 0 ? 0 : a.ar, sobe: a.sobe, lado: a.lado, treme: a.treme && t >= 0, cor: sessao.cor, elem: pratica.elemento ? sessao.elemento : undefined, fala, memoria: memoria.current, batida: som && qualSom === 'tigela' && correndo ? Math.max(0, 1 - ((t + 3) % 11) / 4) : 0 });
        }} />
        <div className="sopro-barra"><button type="button" className="sopro-redondo" aria-label="Encerrar a prática" onClick={sair}><X size={22} aria-hidden="true" /></button><DialogTitle>{pratica.nome}</DialogTitle><span className="sopro-tempo"><span className="sr-only">Faltam </span>{relogio(Math.ceil(sessao.total - Math.max(0, segundos)))}</span></div>
        <DialogDescription className="sr-only">{pratica.uma} Fechar encerra a prática.</DialogDescription>
        <div className="sopro-fala"><p className="sopro-diz" aria-live="polite">{correndo ? diz : 'Em pausa. Respire como quiser.'}</p><p className="sopro-conta" aria-hidden="true">{!correndo ? '' : chegando ? Math.ceil(-segundos) : ar ? ar.resta : pratica.palavra ? sessao.palavra : ''}</p></div>
        <div className="sopro-pe">
          <div className="sopro-anda" aria-hidden="true"><i style={{ inlineSize: `${Math.max(0, segundos) / sessao.total * 100}%` }} /></div>
          <div className="sopro-tres">
            {pratica.mudo ? <span /> : <button type="button" className="sopro-redondo" aria-pressed={som} aria-label="Som" onClick={mudarSom}>{som ? <Volume2 size={21} aria-hidden="true" /> : <VolumeX size={21} aria-hidden="true" />}</button>}
            <button type="button" className="sopro-redondo" data-grande aria-label={correndo ? 'Pausar' : 'Continuar'} onClick={alternar}>{correndo ? <Pause size={28} aria-hidden="true" /> : <Play size={28} aria-hidden="true" />}</button>
            {pratica.mudo || !temVoz() ? <span /> : <button type="button" className="sopro-redondo" aria-pressed={voz} aria-label="Ler em voz alta" onClick={mudarVoz}><MessageSquareText size={21} aria-hidden="true" /></button>}
          </div>
          <p className="sopro-aviso" role="status">{aviso}</p>
        </div>
      </>}
    </DialogContent>
  </Dialog>;
}

function Fim({ pratica, minutos, dia, aoFechar }: { pratica: PraticaDoSopro; minutos: number; dia: string; aoFechar: (saida: SaidaDoGuia) => void }) {
  const [sentir, setSentir] = useState<Sentir>(), noite = pratica.porta === 'noite', titulo = useRef<HTMLHeadingElement>(null);
  const jaPaga = useAppStore(state => jaFoiPaga(state.altarRegistros, state.leiturasDosChakras, chaveDaPratica(pratica.vale), dia));
  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, []);
  const anotar = () => { useAppStore.getState().registrarSopro(pratica.id, { dia, minutos, sentir }); aoFechar('anotou'); };
  return <div className="sopro-fim">
    <Cena desenhar={(c, w, h, s) => { const a = noAr(CALMO, s); flor(c, w, h, { s, anda: 1, ar: a.ar, sobe: a.sobe, cor: '#c9d7f5', memoria: {} }); }} />
    <DialogTitle ref={titulo} tabIndex={-1}>{noite ? 'Boa noite' : 'De volta'}</DialogTitle>
    <DialogDescription>{pratica.nome}, {minutos} min.</DialogDescription>
    {pratica.sonho ? <p>Ao acordar, conte o sonho no Repouso. Os selos de lúcido e de projeção já estão lá. <Link className="ds-elo" to="/repouso?aba=sonhos">Abrir os sonhos</Link></p> : <EscolhaDoSentir valor={sentir} aoMudar={setSentir} />}
    <div className="sopro-saidas"><button type="button" className="ds-botao" data-tipo="primario" onClick={anotar}><Check size={18} aria-hidden="true" />Anotar</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoFechar('sem-anotar')}>Sair sem anotar</button></div>
    <p className="liceu-nota">{jaPaga ? 'Esta prática já contou hoje. Anotar soma o tempo, sem pagar outra vez.' : 'Vai para o diário do Altar e conta uma vez no dia, com os pontos de sempre.'}</p>
  </div>;
}
