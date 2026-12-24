import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/stores/appStore';
import { AREAS } from '@/constants';
import { ativarSom, tocarConclusao, tocarConquista, tocarNivel, tocarToque } from '@/lib/audio';
import { detectarEventos, type EstadoLido } from '@/lib/progresso/eventos';
import { emitirAscensao } from '@/lib/progresso/canal';
import { CerimoniaDeNivel } from '@/components/cerimonia/CerimoniaDeNivel';
import { Cerimonia } from '@/components/cerimonia/Cerimonia';
import { lerDiario, marcarPrimeiroRitual, premioDoPrimeiroRitual, primeiraConclusaoPaga, type ElementoDoRitual } from '@/lib/diario';
import type { Premio } from '@/lib/cerimonia/cerimonia';
import {
  adicionarPedido, atrasoDaCerimonia, concluirPedido, fracaoAntesDoGanho, pedidoAtual, progressoDoNivel, xpParaNivel,
  type PedidoDeNivel,
} from '@/lib/cerimonia/nivel';
import { MomentoDoDia } from '@/components/ofensiva/MomentoDoDia';
import { diasAtivos, momentoDoDia, quantasConclusoes, semanaDaOfensiva, type MomentoDoDia as Momento } from '@/lib/ofensiva/dia';
import { bausAbertos, estante, RELIQUIAS, type BauAberto } from '@/lib/ofensiva/reliquias';
import { jaVisto, marcarVisto } from '@/lib/ofensiva/momentos-vistos';
import { localDateKey } from '@/lib/domain/day-close';
import { getWeekStartsOnPreference } from '@/lib/temporal/preferences';
import { NoticiaElemental } from './NoticiaElemental';
import { MAX_VISIVEIS, empilhar, intensidadeDoXp, noticiasDeConclusoes, remover, type Noticia } from './fila';

const lerEstado = (s: { habits: unknown; actions: unknown; executionLogs?: unknown; user: unknown; books?: unknown; quests?: unknown[]; projects?: unknown[] }) =>
  ({ habits: s.habits, actions: s.actions, executionLogs: s.executionLogs, user: s.user, livros: s.books, conquistas: [...(s.quests ?? []), ...(s.projects ?? [])] }) as unknown as EstadoLido;

const CHAVE_DE_XP: Record<ElementoDoRitual, 'xp_earth' | 'xp_fire' | 'xp_water' | 'xp_air'> = { terra: 'xp_earth', fogo: 'xp_fire', agua: 'xp_water', ar: 'xp_air' };

type Disparo = (de: number, para: number, titulo: string) => void;
let disparoDeTeste: Disparo | null = null;

/**
 * DEV only, to see the mage's level ceremony without earning XP. Also on
 * `window.__cerimoniaNivel(de, para, titulo)`. Undefined in production.
 */
export const dispararCerimoniaDeNivelDeTeste: Disparo | undefined = import.meta.env.DEV
  ? (de, para, titulo) => disparoDeTeste?.(de, para, titulo)
  : undefined;

/**
 * Mount once inside the Router, in the layout. Listens to the store, never on
 * hydration or when the account changes, and answers each new completion and
 * ascension with a notice and a sound. Renders nothing but the notices.
 */
export function ProvedorDeProgresso() {
  const [fila, setFila] = useState<Noticia[]>([]);
  const [cerimonias, setCerimonias] = useState<PedidoDeNivel[]>([]);
  const [primeiroRitual, setPrimeiroRitual] = useState<Premio | null>(null);
  // The day's moment (the ofensiva lit, the day closed) waits for the ceremonies above it.
  const [momento, setMomento] = useState<Momento | null>(null);
  /** DEV only: the chest `__momentoDoDia('bau')` asks for. */
  const [bauDeTeste, setBauDeTeste] = useState<BauAberto | null>(null);
  const navegar = useNavigate();
  const contador = useRef(0);

  useEffect(() => {
    let hidratando = false;
    const novoId = () => `n${++contador.current}`;
    const temporizadores = new Set<number>();
    const pedir = (de: number, para: number, titulo: string, atraso: number, fracaoAntes?: number) => {
      const pedido: PedidoDeNivel = { id: `nivel${++contador.current}`, de, para, titulo, fracaoAntes };
      // Warm the WebGL chunk of the ceremony while the notices play; it is never in the entry bundle.
      void import('@/components/cerimonia/ascensao-cena').catch(() => undefined);
      if (atraso <= 0) { setCerimonias((atual) => adicionarPedido(atual, pedido)); return; }
      const t = window.setTimeout(() => {
        temporizadores.delete(t);
        setCerimonias((atual) => adicionarPedido(atual, pedido));
      }, atraso);
      temporizadores.add(t);
    };
    disparoDeTeste = (de, para, titulo) => pedir(de, para, titulo, 0);
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).__cerimoniaNivel = disparoDeTeste;
    }
    if (import.meta.env.DEV) {
      // DEV only: `__momentoDoDia('acesa' | 'fechado')` plays the day's moment with today's numbers.
      (window as unknown as Record<string, unknown>).__momentoDoDia = (tipo: 'acesa' | 'fechado' | 'bau' = 'fechado') => {
        // `bau` plays a seventh day with the first relic still missing from the shelf.
        if (tipo === 'bau') {
          const { habits, tasks, actions } = useAppStore.getState(), abertos = bausAbertos({ habits, tasks, actions });
          const reliquia = estante(abertos).find((i) => !i.vezes)?.reliquia ?? RELIQUIAS[0];
          setBauDeTeste({ dia: localDateKey(new Date()), reliquia, vez: 1 });
          setMomento({ tipo: 'acesa', de: 6, para: 7 });
          return;
        }
        const vazio = { habits: [], tasks: [] };
        const m = momentoDoDia(vazio, useAppStore.getState() as never);
        const ofensiva = Math.max(1, m?.tipo === 'fechado' ? m.ofensiva : m?.para ?? 1);
        const resumo = m?.tipo === 'fechado' ? m.resumo : { xp: 42, conclusoes: 5, minutos: 74, previstos: 5, feitos: 5 };
        setMomento(tipo === 'acesa' ? { tipo, de: ofensiva - 1, para: ofensiva } : { tipo, resumo, ofensiva, acendeu: true });
      };
    }
    const pararHidratacao = useAppStore.persist?.onHydrate(() => { hidratando = true; setFila([]); setCerimonias([]); setPrimeiroRitual(null); setMomento(null); });
    const pararFim = useAppStore.persist?.onFinishHydration(() => { hidratando = false; });
    const parar = useAppStore.subscribe((depois, antes) => {
      if (hidratando) return;
      // The day's moments: only when something was completed (a timer tick or an undo never plays them), once a day per device.
      if ((depois.habits !== antes.habits || depois.tasks !== antes.tasks) && quantasConclusoes(depois) > quantasConclusoes(antes)) {
        try {
          const m = momentoDoDia(antes as never, depois as never);
          const dia = localDateKey(new Date());
          if (m && !jaVisto(dia, m.tipo)) {
            marcarVisto(dia, m.tipo);
            if (m.tipo === 'fechado' && m.acendeu) marcarVisto(dia, 'acesa');
            setMomento(m);
          }
        } catch { /* only an answer: never in the way of the completion */ }
      }
      if (depois.habits === antes.habits && depois.actions === antes.actions && depois.user === antes.user && depois.quests === antes.quests && depois.projects === antes.projects && depois.books === antes.books) return;
      let eventos;
      try { eventos = detectarEventos(lerEstado(antes), lerEstado(depois)); } catch { return; }
      if (!eventos.length) return;

      // The first paid ritual of a new account earns the full ceremony, once. The notice still plays.
      try {
        const primeira = primeiraConclusaoPaga({ acoes: antes.actions, habitos: antes.habits }, { acoes: depois.actions, habitos: depois.habits }, lerDiario());
        if (primeira) {
          const chave = CHAVE_DE_XP[primeira.elemento];
          marcarPrimeiroRitual({ celebrado: true });
          setPrimeiroRitual(premioDoPrimeiroRitual(primeira, antes.user[chave], depois.user[chave]) as Premio);
        }
      } catch { /* the ceremony is only an answer: never in the way of the completion */ }

      const conclusoes = eventos.flatMap((e) => (e.tipo === 'conclusao' ? [e] : []));
      const areas = [...AREAS, ...useAppStore.getState().customAreas];
      const novas: Noticia[] = noticiasDeConclusoes(conclusoes, novoId, MAX_VISIVEIS, (id) => areas.find((a) => a.id === id)?.name ?? 'Área');
      // One sound per completion, except a burst: a single sound at the strength of the total.
      if (novas.length === 1 && novas[0].tipo === 'resumo') {
        const resumo = novas[0];
        if (resumo.elemento) tocarConclusao(resumo.elemento, intensidadeDoXp(resumo.xp)); else tocarToque();
      } else {
        for (const c of conclusoes) {
          if (c.elemento) tocarConclusao(c.elemento, intensidadeDoXp(c.xp)); else tocarToque();
        }
      }
      for (const e of eventos) {
        if (e.tipo !== 'ascensao') continue;
        const ouvida = emitirAscensao(e);
        tocarNivel(e.elemento, e.nivel);
        novas.push({ id: novoId(), tipo: 'ascensao', nome: '', elemento: e.elemento, xp: 0, nivel: e.nivel, semTela: !ouvida });
      }
      const haAscensao = eventos.some((e) => e.tipo === 'ascensao');
      for (const e of eventos) {
        if (e.tipo !== 'nivel') continue;
        tocarConquista();
        // An ascension plays its own ceremony in Ciclos; the mage's waits so they do not overlap.
        const xpAntes = antes.user.xp_fire + antes.user.xp_water + antes.user.xp_air + antes.user.xp_earth;
        pedir(e.de, e.para, e.titulo, atrasoDaCerimonia(haAscensao), fracaoAntesDoGanho(xpAntes, e.de));
      }
      setFila((atual) => empilhar(atual, novas));
    });
    return () => {
      parar(); pararHidratacao?.(); pararFim?.();
      temporizadores.forEach((t) => window.clearTimeout(t));
      disparoDeTeste = null;
    };
  }, []);

  // The first real gesture authorises audio, once.
  useEffect(() => {
    const aoGesto = () => {
      document.removeEventListener('pointerdown', aoGesto);
      document.removeEventListener('keydown', aoGesto);
      void ativarSom();
    };
    document.addEventListener('pointerdown', aoGesto);
    document.addEventListener('keydown', aoGesto);
    return () => { document.removeEventListener('pointerdown', aoGesto); document.removeEventListener('keydown', aoGesto); };
  }, []);

  const fechar = useCallback((id: string) => setFila((atual) => remover(atual, id)), []);
  const verNaBorda = useCallback(() => navegar('/ciclos'), [navegar]);

  const fecharCerimonia = useCallback(() => setCerimonias(concluirPedido), []);
  const cerimonia = pedidoAtual(cerimonias);
  // Read when it opens: the same XP the HUD counts. A test ceremony for a level
  // the account has not reached shows the start of that level instead.
  const progresso = useMemo(() => {
    if (!cerimonia) return null;
    const { xp_fire, xp_water, xp_air, xp_earth } = useAppStore.getState().user;
    const real = progressoDoNivel(xp_fire + xp_water + xp_air + xp_earth);
    return real.nivel === cerimonia.para ? real : progressoDoNivel(xpParaNivel(cerimonia.para) + 1);
  }, [cerimonia]);

  const nome = useAppStore((s) => s.user.name);
  // The week is read when the moment opens, from the same days as the character's streak.
  const semana = useMemo(() => {
    if (!momento) return [];
    const { habits, tasks } = useAppStore.getState();
    return semanaDaOfensiva(diasAtivos({ habits, tasks }), localDateKey(new Date()), getWeekStartsOnPreference());
  }, [momento]);
  const reliquias = useMemo(() => {
    if (!momento) return null;
    try {
      const { habits, tasks, actions } = useAppStore.getState();
      const baus = bausAbertos({ habits, tasks, actions });
      const hoje = bauDeTeste ?? baus.find((b) => b.dia === localDateKey(new Date())) ?? null;
      return { hoje, estante: estante(bauDeTeste ? [...baus, bauDeTeste] : baus) };
    } catch { return null; }
  }, [momento, bauDeTeste]);
  const fecharMomento = useCallback(() => { setMomento(null); setBauDeTeste(null); }, []);

  return (
    <>
      {fila.length ? (
        <div className="noticias">
          {fila.map((n) => (
            <NoticiaElemental key={n.id} noticia={n} onFechar={fechar} onVer={n.semTela ? verNaBorda : undefined} />
          ))}
        </div>
      ) : null}
      {primeiroRitual ? <Cerimonia premio={primeiroRitual} onFechar={() => setPrimeiroRitual(null)} /> : null}
      {cerimonia && !primeiroRitual && progresso ? (
        <CerimoniaDeNivel
          key={cerimonia.id}
          de={cerimonia.de}
          para={cerimonia.para}
          titulo={cerimonia.titulo}
          fracao={progresso.fracao}
          fracaoAntes={cerimonia.fracaoAntes}
          faltam={progresso.faltam}
          onFechar={fecharCerimonia}
        />
      ) : null}
      {momento && !primeiroRitual && !cerimonia ? (
        <MomentoDoDia momento={momento} semana={semana} nome={(nome ?? '').trim().split(/\s+/)[0] ?? ''} bau={reliquias?.hoje ?? null} estante={reliquias?.estante ?? []} onFechar={fecharMomento} />
      ) : null}
    </>
  );
}
