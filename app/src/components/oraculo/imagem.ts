/** O endereço da imagem da carta: `p` nas grades e na mesa, `g` na ficha. O nome do arquivo é o ID da carta. */
export const imagemDaCarta = (id: string, grande = false): string => `/oraculo/${grande ? 'g' : 'p'}/${id}.webp`;
