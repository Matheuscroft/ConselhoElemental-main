/**
 * Metas do céu (ADR-015, fase 1): uma por estação, uma por signo e uma intenção por ciclo da Lua, em `metasDoCeu`
 * (uma linha cada, sincroniza por registro). Não pontuam e não criam encargo nem ciclo.
 */
import { validarLigacao, type Ligacao } from '@/lib/metas-do-ceu/contagem';
import { destinoAdiante, metaDe, novaMeta, validarNota, validarTexto, type Fechamento, type MetaDoCeu } from '@/lib/metas-do-ceu/metas';
import { chaveDoDia, periodoEm, type MomentoId, type TipoDeMeta } from '@/lib/metas-do-ceu/periodos';
import type { StoreGet, StoreSet } from './types';

/** Uma cópia sem o campo: campo vazio não é gravado. */
function sem<K extends keyof MetaDoCeu>(meta: MetaDoCeu, campo: K): MetaDoCeu {
  const copia = { ...meta };
  delete copia[campo];
  return copia;
}

export function createMetasDoCeuSlice(set: StoreSet, get: StoreGet) {
  const achar = (id: string): MetaDoCeu => {
    const meta = get().metasDoCeu.find(item => item.id === id);
    if (!meta) throw new Error('Esta meta não existe mais.');
    return meta;
  };
  const trocar = (meta: MetaDoCeu): MetaDoCeu => {
    set(state => ({ metasDoCeu: state.metasDoCeu.map(item => item.id === meta.id ? meta : item) }));
    return meta;
  };

  return {
    metasDoCeu: [] as MetaDoCeu[],

    /** Cria a meta do período em que `quando` cai ou, se ela já existe, troca o texto. */
    definirMeta: (tipo: TipoDeMeta, texto: string, hemisferio?: 'north' | 'south', quando: Date = new Date()): MetaDoCeu => {
      const periodo = periodoEm(tipo, chaveDoDia(quando)), atual = metaDe(get().metasDoCeu, periodo);
      if (atual?.fechamento) throw new Error('Reabra a meta para mudar o texto.');
      if (atual) return trocar({ ...sem(atual, 'veioDe'), texto: validarTexto(texto) });
      const meta = novaMeta(periodo, texto, quando, tipo === 'season' && hemisferio ? { hemisferio } : {});
      set(state => ({ metasDoCeu: [...state.metasDoCeu, meta] }));
      return meta;
    },

    /**
     * "Levo adiante" copia o texto para o próximo período, se ele ainda está livre. A estação levada ganha o hemisfério
     * de agora (`hemisferio`), não o da meta antiga: quem fez a meta numa viagem ao outro hemisfério e voltou leva o
     * texto para a estação de casa, com o nome de casa (Matheus, 13/12/2026).
     */
    fecharMeta: (id: string, como: Fechamento, nota?: string, quando: Date = new Date(), hemisferio?: 'north' | 'south'): void => {
      const meta = achar(id), limpa = validarNota(nota);
      trocar({ ...meta, fechamento: { como, ...(limpa ? { nota: limpa } : {}), em: quando.toISOString() } });
      if (como !== 'adiante') return;
      const destino = destinoAdiante(meta, chaveDoDia(quando));
      if (metaDe(get().metasDoCeu, destino)) return;
      // A contagem vai junto: o próximo período conta a mesma coisa, do zero.
      const doDestino = meta.tipo === 'season' ? hemisferio ?? meta.hemisferio : undefined;
      const levada = novaMeta(destino, meta.texto, quando, { veioDe: meta.id, ...(doDestino ? { hemisferio: doDestino } : {}),
        ...(meta.ligacao ? { ligacao: meta.ligacao } : {}), ...(meta.alvo ? { alvo: meta.alvo } : {}) });
      set(state => ({ metasDoCeu: [...state.metasDoCeu, levada] }));
    },

    /** Desfaz o fechamento; a cópia do "Levo adiante" sai junto, se ninguém mexeu nela. */
    reabrirMeta: (id: string): void => {
      const meta = achar(id);
      trocar(sem(meta, 'fechamento'));
      if (meta.fechamento?.como !== 'adiante') return;
      set(state => ({ metasDoCeu: state.metasDoCeu.filter(item => item.veioDe !== id || !!item.fechamento || !!item.momentos) }));
    },

    /** A linha de um momento da Lua; vazia, apaga. */
    anotarMomento: (id: string, momento: MomentoId, texto: string): void => {
      const meta = achar(id), nota = validarNota(texto), momentos = { ...meta.momentos };
      if (nota) momentos[momento] = nota; else delete momentos[momento];
      trocar(Object.keys(momentos).length ? { ...meta, momentos } : sem(meta, 'momentos'));
    },

    /** Liga a meta ao que ela conta sozinha (fase 2), com um número opcional; `null` desliga e volta à avaliação da pessoa. */
    ligarMeta: (id: string, ligacao: Ligacao | null, alvo?: number): void => {
      const meta = achar(id);
      if (meta.fechamento) throw new Error('Reabra a meta para mudar a contagem.');
      if (!ligacao) { trocar(sem(sem(meta, 'ligacao'), 'alvo')); return; }
      const valida = validarLigacao(ligacao, alvo);
      trocar({ ...sem(sem(meta, 'ligacao'), 'alvo'), ...valida });
    },

    removerMeta: (id: string): void => {
      achar(id);
      set(state => ({ metasDoCeu: state.metasDoCeu.filter(item => item.id !== id) }));
    },
  };
}
