/** Se a pessoa lê cartas invertidas. Só neste aparelho; sem escolha guardada, elas podem sair. */
const CHAVE = 'oraculo:invertidas';
export const lerInvertidas = (): boolean => { try { return localStorage.getItem(CHAVE) !== 'nao'; } catch { return true; } };
export const guardarInvertidas = (valor: boolean): void => { try { localStorage.setItem(CHAVE, valor ? 'sim' : 'nao'); } catch { /* sem armazenamento: vale só nesta visita */ } };

/** Se a pessoa quer o ritual guiado nas leituras novas. Só neste aparelho; sem escolha guardada, fica desligado. */
const CHAVE_DO_RITUAL = 'oraculo:ritual';
export const lerRitual = (): boolean => { try { return localStorage.getItem(CHAVE_DO_RITUAL) === 'sim'; } catch { return false; } };
export const guardarRitual = (valor: boolean): void => { try { localStorage.setItem(CHAVE_DO_RITUAL, valor ? 'sim' : 'nao'); } catch { /* sem armazenamento: vale só nesta visita */ } };
