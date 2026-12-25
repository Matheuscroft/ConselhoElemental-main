/** O nome dos rituais cerimoniais guiados no diário (ADR-031, seção 31). À parte, para a loja não carregar os passos deles. Puro. */
export const RITUAIS_CERIMONIAIS = ['cruz', 'pentagrama', 'pilar', 'resh', 'vibrar', 'hexagrama', 'rosa-cruz', 'pentagrama-maior', 'hexagrama-maior', 'estrela-rubi'] as const;
export type RitualId = typeof RITUAIS_CERIMONIAIS[number];
export const idCerimonial = (id: RitualId) => `cerimonial:${id}`;
export const ehCerimonial = (ritual: { id: string }) => RITUAIS_CERIMONIAIS.some(id => idCerimonial(id) === ritual.id);
