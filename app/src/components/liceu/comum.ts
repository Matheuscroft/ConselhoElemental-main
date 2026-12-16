/** Pequenas ajudas das telas do Liceu. */
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const dataCurta = (dia: string) => dia.split('-').reverse().join('/');
/** Roda uma ação da loja e devolve a mensagem de erro, ou vazio quando deu certo. */
export function tentar(acao: () => unknown): string {
  try { acao(); return ''; } catch (falha) { return falha instanceof Error ? falha.message : 'Não foi possível salvar.'; }
}
export const tempo = (minutos: number) => minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h${minutos % 60 ? ` ${minutos % 60} min` : ''}`;
