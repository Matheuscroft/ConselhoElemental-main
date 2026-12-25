/**
 * Entrada de QA, só no servidor de desenvolvimento (`/qa.html?ir=/botica`): abre o app como um perfil
 * local sem conta, para ver as telas. Não passa pelas barreiras de partida de `main.tsx`, que seguem
 * intactas. Exige o aviso explícito `VITE_QA_BYPASS_AUTH=true` em `app/.env.local` (ver `lib/dev/qa-bypass.ts`).
 * O build de produção parte de `index.html`; este arquivo e `qa.html` não entram nele.
 */
import './index.css';
import './styles/elemental-fundacao.css';
import './styles/elemental-blocos.css';
import './styles/botao-ceu.css';
import './styles/coluna-mobile.css';
import { qaBypassAuth } from './lib/dev/qa-bypass';

const root = document.getElementById('root');
if (root && qaBypassAuth()) {
  const alvo = new URLSearchParams(window.location.search).get('ir') ?? '/';
  window.history.replaceState(null, '', alvo.startsWith('/') && !alvo.startsWith('//') ? alvo : '/');
  void import('./bootstrap-app').then(({ mountApp }) => mountApp(root));
} else if (root) {
  root.textContent = 'A entrada de QA está desligada. Use o app normal.';
}
