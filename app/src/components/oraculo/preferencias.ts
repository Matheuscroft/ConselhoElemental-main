/** Se a pessoa lê cartas invertidas. Só neste aparelho; sem escolha guardada, elas podem sair. */
const CHAVE = 'oraculo:invertidas';
export const lerInvertidas = (): boolean => { try { return localStorage.getItem(CHAVE) !== 'nao'; } catch { return true; } };
export const guardarInvertidas = (valor: boolean): void => { try { localStorage.setItem(CHAVE, valor ? 'sim' : 'nao'); } catch { /* sem armazenamento: vale só nesta visita */ } };
