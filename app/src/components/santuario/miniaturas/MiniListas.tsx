import { Mini } from './Mini';

/** A cesta do Mercado, fotografada do 3D do módulo: cheia quando há o que comprar. A figura é sempre a mesma, para o cartão não contar o que está na lista. */
export function MiniListas({ cheia }: { cheia: boolean }) {
  return <Mini nome="listas" className="mi-listas"><img src={`/painel/${cheia ? 'listas' : 'listas-vazia'}.webp`} alt="" width={440} height={440} loading="lazy" decoding="async" /></Mini>;
}
