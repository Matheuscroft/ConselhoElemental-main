import * as T from 'three';

/** As partes do traje que mudam de cor com o elemento. */
export type Papel = 'capa' | 'forro' | 'camisa' | 'saia' | 'pedra' | 'fio' | 'metal';

/** Uma cor que lembra de que parte do traje veio e o quanto foi escurecida, para a roupa trocar de elemento sem ser refeita. */
export class Tinta extends T.Color {
  papel: Papel = 'capa';
  forca = 1;
  clone() {
    const c = new Tinta().copy(this) as Tinta;
    c.papel = this.papel;
    c.forca = this.forca;
    return c as this;
  }
  multiplyScalar(k: number) {
    super.multiplyScalar(k);
    this.forca *= k;
    return this;
  }
}

export function tinta(papel: Papel, hex: string): Tinta {
  const c = new Tinta();
  c.set(hex);
  c.papel = papel;
  return c;
}
