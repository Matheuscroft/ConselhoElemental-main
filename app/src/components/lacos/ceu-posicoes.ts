import type { Grupo, Pessoa } from '@/lib/lacos/tipos';

export const LARGURA = 360
export const ALTURA = 264
export const CENTRO = { x: LARGURA / 2, y: ALTURA / 2 - 6 }
const RAIO = { x: 142, y: 96 }

/** Members of a group sit side by side, so constellations stay readable. */
export function ordenarPorGrupo(pessoas: Pessoa[], grupos: Grupo[]): Pessoa[] {
  const ids = new Set(grupos.flatMap((g) => g.membros))
  for (const p of pessoas) ids.add(p.id)
  return [...ids].flatMap((id) => pessoas.find((p) => p.id === id) ?? [])
}

/** Points evenly spaced along the ellipse: same ring, same spacing, no one closer by design. */
export function posicoes(total: number) {
  const passos = 360
  const curva = Array.from({ length: passos + 1 }, (_, i) => {
    const t = (i / passos) * Math.PI * 2 - Math.PI / 2
    return { x: CENTRO.x + RAIO.x * Math.cos(t), y: CENTRO.y + RAIO.y * Math.sin(t) }
  })
  const comprimento = curva.reduce<number[]>(
    (acc, p, i) => (i === 0 ? [0] : [...acc, acc[i - 1] + Math.hypot(p.x - curva[i - 1].x, p.y - curva[i - 1].y)]),
    [],
  )
  const volta = comprimento[passos]
  return Array.from({ length: total }, (_, i) => curva[comprimento.findIndex((c) => c >= (volta * i) / total)])
}
