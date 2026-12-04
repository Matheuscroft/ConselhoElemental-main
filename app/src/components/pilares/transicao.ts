/**
 * The name of an area travels between its rune (in the element) and the title of its page: one
 * `view-transition-name` on both, so the browser carries the word across instead of cutting.
 * The id becomes a valid CSS identifier; every area has its own, so no two names meet on a page.
 */
export const transicaoDaArea = (areaId: string) => `pilar-area-${areaId.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
