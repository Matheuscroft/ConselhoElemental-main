/**
 * Os serviços de aviso dos navegadores (Chrome e Android, Firefox, Safari, Edge). O endereço vem do aparelho da pessoa e poderia
 * ser escrito à mão: fora desta lista o servidor não faz pedido nenhum.
 */
const SERVICOS = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com'];

export function destinoConhecido(endpoint: string): boolean {
  try {
    const { protocol, hostname, port } = new URL(endpoint);
    return protocol === 'https:' && !port && SERVICOS.some(servico => hostname === servico || hostname.endsWith(`.${servico}`));
  } catch { return false; }
}
