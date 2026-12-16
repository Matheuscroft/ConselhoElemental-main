/** Pequenas ajudas das telas do Liceu. */
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const nota = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 2, useGrouping: false });
/** Aceita vírgula; vazio é `undefined`, e texto que não é número vira `NaN` (a loja recusa). */
export const numero = (texto: string) => texto.trim() ? Number(texto.trim().replace(',', '.')) : undefined;
export const dataCurta = (dia: string) => dia.split('-').reverse().join('/');
/** Roda uma ação da loja e devolve a mensagem de erro, ou vazio quando deu certo. */
export function tentar(acao: () => unknown): string {
  try { acao(); return ''; } catch (falha) { return falha instanceof Error ? falha.message : 'Não foi possível salvar.'; }
}
export const tempo = (minutos: number) => minutos < 60 ? `${minutos} min` : `${Math.floor(minutos / 60)} h${minutos % 60 ? ` ${minutos % 60} min` : ''}`;
