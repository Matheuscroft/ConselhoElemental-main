import { useState } from 'react';
import { getHemisphereFromLatitude, type Hemisphere } from '@/constants';

/** The latitude the app already holds, if any. Never requests or persists location. */
export function savedLatitude(): number | null {
  try {
    const raw = localStorage.getItem('ce:user-latitude');
    const latitude = raw?.trim() ? Number(raw) : null;
    return latitude !== null && Number.isFinite(latitude) && Math.abs(latitude) <= 90 ? latitude : null;
  } catch { return null; }
}
/** The hemisphere of the saved latitude (South without one). */
export const savedHemisphere = (): Hemisphere => getHemisphereFromLatitude(savedLatitude());

/** View preference only: starts from the saved hemisphere and is never stored. */
export function useHemisphereView() {
  return useState<Hemisphere>(savedHemisphere);
}
