/** Papéis que moram em outros módulos (ADR-033, fase 2): a tela dos Documentos só mostra o caminho e quantos são. Puro. */
import { ROTA_DOS_COMPROVANTES, arquivosDoComprovante, comprovantesDe } from '@/lib/cofre/comprovantes';
import { atendimentosDe, receitasDe, type RegistroDaEnfermaria } from '@/lib/enfermaria/tipos';
import type { RegistroDasListas } from '@/lib/listas/tipos';
import { arquivosDasNotas } from '@/lib/morada/ficha';
import type { ItemDaMorada } from '@/lib/morada/tipos';

export interface LugarDePapeis { id: 'comprovantes' | 'saude' | 'notas' | 'veiculos'; nome: string; onde: string; rota: string; quantos: string }
const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Só os lugares que têm alguma coisa. */
export function guardadosEmOutros({ registros, saude, morada }: { registros: readonly RegistroDasListas[]; saude: readonly RegistroDaEnfermaria[]; morada: readonly ItemDaMorada[] }): LugarDePapeis[] {
  const comprovantes = comprovantesDe(registros).flatMap(arquivosDoComprovante).length;
  // Só o que a aba Papéis mostra: receitas e exames. As fotos da boca e o caderno das sessões não são papéis.
  const papeis = [...receitasDe(saude), ...atendimentosDe(saude).filter(item => item.tipo === 'exame')].filter(item => item.arquivos?.length).length;
  const notas = arquivosDasNotas(morada).length, veiculos = morada.filter(item => item.kind === 'documento' && !item.arquivado).length;
  const todos: Array<LugarDePapeis & { n: number }> = [
    { id: 'comprovantes', nome: 'Faturas e comprovantes', onde: 'Cofre', rota: ROTA_DOS_COMPROVANTES, n: comprovantes, quantos: contar(comprovantes, 'arquivo', 'arquivos') },
    { id: 'saude', nome: 'Receitas e exames', onde: 'Enfermaria', rota: '/enfermaria?aba=papeis', n: papeis, quantos: contar(papeis, 'papel', 'papéis') },
    { id: 'notas', nome: 'Notas fiscais', onde: 'Morada', rota: '/morada?aba=bens', n: notas, quantos: contar(notas, 'arquivo', 'arquivos') },
    { id: 'veiculos', nome: 'IPVA, licenciamento e seguro', onde: 'Morada', rota: '/morada?aba=garagem', n: veiculos, quantos: contar(veiculos, 'encargo', 'encargos') },
  ];
  return todos.filter(lugar => lugar.n > 0);
}
