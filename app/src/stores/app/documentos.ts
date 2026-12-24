/** Módulo Documentos (ADR-033, fase 1): o documento é um item de `listasItens`; os arquivos ficam no servidor. Nada paga ponto. */
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { ARQUIVOS_POR_DOCUMENTO, conferirDocumento, renovar, semVazios, type Documento, type EntradaDeDocumento, type EntradaDeRenovacao } from '@/lib/documentos/regras';
import { ID_DOS_DOCUMENTOS, type RegistroDasListas } from '@/lib/listas/tipos';
import type { StoreGet, StoreSet } from './types';

const ehDocumento = (item: RegistroDasListas): item is Documento => item.kind === 'item' && item.paiId === ID_DOS_DOCUMENTOS;

export function createDocumentosSlice(set: StoreSet, get: StoreGet) {
  const hoje = () => dailyDateKey(new Date());
  const trocar = (novo: Documento) => set(state => ({ listasItens: state.listasItens.map(outro => outro.id === novo.id ? novo : outro) }));
  const documento = (id: string): Documento => {
    const achado = get().listasItens.find((item): item is Documento => item.id === id && ehDocumento(item));
    if (!achado) throw new Error('Este documento não está mais aqui.');
    return achado;
  };
  return {
    /** Os arquivos e os anteriores não passam por aqui: continuam como estão. */
    guardarDocumento: (entrada: EntradaDeDocumento, id?: string): Documento => {
      const antes = id ? documento(id) : undefined, { ficha, ...certo } = conferirDocumento(entrada, hoje());
      const novo: Documento = {
        id: id ?? crypto.randomUUID(), kind: 'item', paiId: ID_DOS_DOCUMENTOS, ...certo,
        ficha: semVazios({ ...ficha, arquivos: antes?.ficha?.arquivos, anteriores: antes?.ficha?.anteriores }), cadastro: antes?.cadastro ?? hoje(),
      };
      if (antes) trocar(novo); else set(state => ({ listasItens: [...state.listasItens, novo] }));
      return novo;
    },
    renovarDocumento: (id: string, entrada: EntradaDeRenovacao) => trocar(renovar(documento(id), entrada, hoje(), crypto.randomUUID())),
    juntarArquivoNoDocumento: (id: string, arquivo: string) => {
      const antes = documento(id), arquivos = antes.ficha?.arquivos ?? [];
      if (arquivos.length >= ARQUIVOS_POR_DOCUMENTO) throw new Error(`Junte até ${ARQUIVOS_POR_DOCUMENTO} arquivos.`);
      trocar({ ...antes, ficha: { ...antes.ficha, arquivos: [...arquivos, arquivo] } });
    },
    tirarArquivoDoDocumento: (id: string, arquivo: string) => {
      const antes = documento(id);
      trocar({ ...antes, ficha: semVazios({ ...antes.ficha, arquivos: antes.ficha?.arquivos?.filter(outro => outro !== arquivo) }) });
    },
    removerAnteriorDoDocumento: (id: string, anteriorId: string) => {
      const antes = documento(id);
      trocar({ ...antes, ficha: semVazios({ ...antes.ficha, anteriores: antes.ficha?.anteriores?.filter(outro => outro.id !== anteriorId) }) });
    },
    removerDocumento: (id: string) => set(state => ({ listasItens: state.listasItens.filter(item => !(item.id === id && ehDocumento(item))) })),
  };
}
