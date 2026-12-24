import { useEffect } from 'react';
import { localizarAoEntrar } from '@/lib/temporal/localizacao';

const DE_NOVO = 6 * 36e5;
let ultima = 0;
const localizar = () => { if (document.visibilityState !== 'visible' || Date.now() - ultima < DE_NOVO) return; ultima = Date.now(); void localizarAoEntrar(); };

/** Dentro do app, já com a conta aberta: acha a cidade ao entrar, e de novo se o app volta depois de horas (uma viagem). Não mostra nada. */
export function LocalizacaoAoEntrar() {
  useEffect(() => { localizar(); document.addEventListener('visibilitychange', localizar); return () => document.removeEventListener('visibilitychange', localizar); }, []);
  return null;
}
