/**
 * O passaporte ou o visto que não cobre uma viagem (ADR-033, fase 2). Só olha o que tem validade anotada e só aparece no plano da
 * viagem. O app não sabe se ela é para fora: sem a resposta, o texto diz "se for". Puro.
 */
import type { ItemDoLacos } from '@/lib/lacos/tipos';
import type { PlanoDeViagem, RegistroDasListas } from '@/lib/listas/tipos';
import { somarDias } from '@/lib/temporal/ultima-vez';
import { comValidade, donoDo, tipoDoDocumento, tipoPorId, type DocumentoComValidade } from './regras';

/** Um pouco menos de seis meses, para o texto "menos de 6 meses" nunca exagerar. */
const FOLGA_DO_PASSAPORTE = 180;
export interface AvisoDaViagem { id: string; texto: string; /** Vence antes do fim; senão, só tem pouca folga depois. */ falta: boolean }

export function documentosDaViagem(registros: readonly RegistroDasListas[], lacos: readonly ItemDoLacos[], { ida, volta, exterior }: Pick<PlanoDeViagem, 'ida' | 'volta' | 'exterior'>, hoje: string): AvisoDaViagem[] {
  const fim = volta ?? ida;
  if (!ida || !fim || fim < hoje || exterior === false) return [];
  const data = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}/${dia.slice(0, 4)}`;
  const daViagem = comValidade(registros).filter(item => ['passaporte', 'visto'].includes(tipoDoDocumento(item)));
  const folgado = ({ documento }: DocumentoComValidade) => documento.vence >= somarDias(fim, FOLGA_DO_PASSAPORTE);
  return daViagem.flatMap(item => {
    const { vence } = item.documento, passaporte = tipoDoDocumento(item) === 'passaporte', dono = donoDo(item, lacos), falta = vence < fim;
    // Quem tem outro passaporte que cobre a viagem viaja com ele. Visto não: cada um é de um país.
    if (passaporte && daViagem.some(outro => outro.id !== item.id && tipoDoDocumento(outro) === 'passaporte' && donoDo(outro, lacos) === dono && folgado(outro))) return [];
    if (!falta && !(passaporte && !folgado(item))) return [];
    const curto = tipoPorId(tipoDoDocumento(item)).curto, nome = `${item.nome === curto || !item.nome ? curto : item.nome}${dono && !item.nome.includes(dono) ? ` de ${dono}` : ''}`;
    return [{ id: item.id, falta, texto: vence < hoje ? `${nome}: venceu em ${data(vence)}.` : vence < ida ? `${nome}: vence em ${data(vence)}, antes da ida.` : falta ? `${nome}: vence em ${data(vence)}, antes da volta.`
      : `${nome}: vence em ${data(vence)}, menos de 6 meses depois da volta. Alguns países não aceitam.` }];
  });
}
