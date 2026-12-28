/** Se o aparelho desenha em WebGL 2. Fica fora do motor para a página decidir sem baixar o 3D. */
export const temPlaca = (): boolean => {
  try {
    const g = document.createElement('canvas').getContext('webgl2');
    g?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!g;
  } catch {
    return false;
  }
};
