import { dataDaChave } from '@/lib/mare/registros';

export const dataPorExtenso = (dia: string) => dataDaChave(dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
/** "16 dez", para caber numa janela estreita. */
export const dataCurta = (dia: string) => {
  const data = dataDaChave(dia);
  return { dia: String(data.getDate()), mes: data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') };
};
export const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
