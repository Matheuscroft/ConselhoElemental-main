import { useState } from 'react';
import { getHemisphereFromLatitude, type Hemisphere } from '@/constants';

/** The hemisphere of the latitude the app already holds (South without one). Never requests or persists location. */
export function savedHemisphere(): Hemisphere {
  try {
    const raw = localStorage.getItem('ce:user-latitude');
    const latitude = raw?.trim() ? Number(raw) : null;
    return getHemisphereFromLatitude(latitude !== null && Number.isFinite(latitude) && Math.abs(latitude) <= 90 ? latitude : null);
  } catch { return getHemisphereFromLatitude(null); }
}

/** View preference only: starts from the saved hemisphere and is never stored. */
export function useHemisphereView() {
  return useState<Hemisphere>(savedHemisphere);
}
