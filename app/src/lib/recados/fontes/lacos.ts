/**
 * Recados do Laços (ADR-023): aniversários da semana, o encontro combinado para hoje, o destaque de "Faz tempo" e o rolê que
 * espera o "Rolou?". Usa as regras do
 * módulo (um destaque por dia, pessoa guardada fora de tudo). Dispensar o recado não mexe no módulo. Puro.
 */
import { comQuem, convite, destaqueDoDia, esperandoResposta, proximasDatas, proximosRoles, type Lacos } from '@/lib/lacos/regras';
import type { Recado } from '../tipos';
import { chaveDoDia, nomesCurtos, quando, somarDias, type FonteDeRecados } from './comum';

const LACOS = { rotulo: 'Ver Laços', rota: '/lacos' };

export const recadosDoLacos: FonteDeRecados = (estado, agora, { nomes, destaqueDoLacos }) => {
  if (!estado.lacosItens.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
  const lacos: Lacos = { itens: estado.lacosItens, momentos: estado.lacosMomentos };

  const aniversarios = proximasDatas(lacos, hoje, 7).filter(data => data.aniversario);
  if (aniversarios.length) {
    const [primeiro] = aniversarios, um = aniversarios.length === 1;
    recados.push({
      id: `lacos:aniversario:${aniversarios.map(data => `${data.pessoa.id}@${data.quando}`).join(',')}`, modulo: 'lacos', tipo: 'convite', peso: 40 - primeiro.emDias,
      titulo: um ? (nomes ? `${primeiro.pessoa.apelido} faz aniversário ${quando(primeiro.emDias)}` : `Um aniversário ${quando(primeiro.emDias)}`)
        : `${aniversarios.length} aniversários esta semana`,
      apoio: !um && nomes ? nomesCurtos(aniversarios.map(data => data.pessoa.apelido)) : undefined,
      acao: LACOS, dispensar: { ate: somarDias(aniversarios[aniversarios.length - 1].quando, 1) }, maisTarde: { dias: 1 },
    });
  }

  const deHoje = proximosRoles(lacos, hoje).filter(momento => momento.dia === hoje);
  if (deHoje.length) {
    const um = deHoje.length === 1, com = um ? comQuem(lacos, deHoje[0]) : '';
    recados.push({
      id: `lacos:hoje:${deHoje.map(momento => momento.id).join(',')}`, modulo: 'lacos', tipo: 'convite', peso: 35,
      titulo: um ? (nomes && com ? `Encontro com ${com} hoje` : 'Um encontro combinado para hoje') : `${deHoje.length} encontros combinados para hoje`,
      acao: LACOS, dispensar: { dias: 1 }, maisTarde: { horas: 3 },
    });
  }

  const { item } = destaqueDoDia(lacos, hoje, destaqueDoLacos);
  if (item) recados.push({
    id: `lacos:faz-tempo:${item.chave}`, modulo: 'lacos', tipo: 'convite', peso: 20,
    titulo: nomes ? convite(item) : item.alvo.tipo === 'grupo' ? 'Faz tempo que uma turma não se reúne' : 'Faz tempo que você não vê alguém',
    acao: LACOS, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
  });

  const esperando = esperandoResposta(lacos, hoje);
  if (esperando.length) {
    const um = esperando.length === 1, com = um ? comQuem(lacos, esperando[0]) : '';
    recados.push({
      id: `lacos:rolou:${esperando.map(momento => momento.id).join(',')}`, modulo: 'lacos', tipo: 'convite', peso: 30,
      titulo: um ? (nomes && com ? `O encontro com ${com} rolou?` : 'Um encontro combinado espera o “Rolou?”') : `${esperando.length} encontros esperam o “Rolou?”`,
      acao: LACOS, dispensar: { dias: 2 }, maisTarde: { dias: 1 },
    });
  }
  return recados;
};
