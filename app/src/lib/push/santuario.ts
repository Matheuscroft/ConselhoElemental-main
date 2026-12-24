/**
 * Aviso do Santuário (ADR-023, fase 3): uma vez por dia, na hora escolhida, só se houver um recado de atenção. A hora fica neste
 * aparelho e vira instantes; o que o recado diz nunca sai daqui, e a notificação segue genérica.
 */
import { recadosDe, type EstadoDosRecados, type OpcoesDosRecados } from '@/lib/recados/fontes';
import { estaDispensado } from '@/lib/recados/dispensas';
import type { Recado, RecadosGravados } from '@/lib/recados/tipos';
import type { AvisoDePush } from './avisos';
import { avisosDeDormir, horaGuardada } from './dormir';

export const HORA_SUGERIDA_DO_SANTUARIO = '09:00';
export const { ler: lerHoraDoSantuario, gravar: gravarHoraDoSantuario } = horaGuardada('ce:santuario:lembrar');

/**
 * Recados que falam do próprio dia e só seriam verdade se a pessoa não fizesse nada até lá: prever para amanhã daria um aviso
 * todo dia. As doses e a água já têm o aviso delas.
 */
const SO_NA_HORA = /^(botica:(doses|ontem)|nucleo:ofensiva|hidratacao):/;

const pedeAtencao = (recado: Recado, gravado: RecadosGravados, quando: Date) =>
  recado.tipo === 'atencao' && !SO_NA_HORA.test(recado.id) && !gravado.desligados.includes(recado.modulo) && !estaDispensado(gravado, recado.id, quando);

/** Os recados são calculados para o dia de cada aviso: a conta que vence na quinta avisa na quinta, sem o app aberto. */
export const avisosDoSantuario = (hora: string, agora: Date, estado: EstadoDosRecados, opcoes: OpcoesDosRecados, gravado: RecadosGravados): AvisoDePush[] =>
  avisosDeDormir(hora, agora).filter(({ disparaEm }) => {
    const quando = new Date(disparaEm);
    return recadosDe(estado, quando, opcoes).some(recado => pedeAtencao(recado, gravado, quando));
  });
