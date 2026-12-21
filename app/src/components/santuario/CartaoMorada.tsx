import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { contextoDeUso, diasDoCiclo, proximoCuidado, relogioDoCuidado } from '@/lib/morada/cuidados';
import { usePedaladas } from '@/components/morada/usePedaladas';
import { diasDesdeAFaxina } from '@/lib/morada/registros';
import type { Bem, Cuidado, Lista } from '@/lib/morada/tipos';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { distanciaCurta } from '@/lib/temporal/ultima-vez';
import { useAppStore } from '@/stores/appStore';

/** O atalho da Morada no Santuário: o próximo cuidado que vence e a faxina do dia, se houver (ADR-026). Sem valores nem notas. */
export function CartaoMorada({ tamanho }: { tamanho: TamanhoCartao }) {
  const itens = useAppStore(state => state.moradaItens), registros = useAppStore(state => state.moradaRegistros), habits = useAppStore(state => state.habits);
  const hoje = dailyDateKey(new Date()), pedaladas = usePedaladas(true);
  const bens = new Map(itens.filter((item): item is Bem => item.kind === 'bem').map(bem => [bem.id, bem]));
  const proximo = proximoCuidado(itens.filter((item): item is Cuidado => item.kind === 'cuidado' && bens.has(item.paiId))
    .map(cuidado => ({ cuidado, bem: bens.get(cuidado.paiId)!, relogio: relogioDoCuidado(cuidado, diasDoCiclo(habits, cuidado.id), hoje, contextoDeUso(bens.get(cuidado.paiId)!, itens, registros, pedaladas)) })));
  // A faxina do dia: uma lista com ritmo que ainda não foi feita hoje e já passou da hora, ou a mais parada.
  const listas = itens.filter((item): item is Lista => item.kind === 'lista' && !item.arquivado);
  const faxina = listas.map(lista => ({ lista, dias: diasDesdeAFaxina(registros, lista.id, hoje) })).filter(item => item.dias !== 0).sort((a, b) => (b.dias ?? 9999) - (a.dias ?? 9999))[0];

  const vazio = !itens.length;
  const nome = proximo ? `${proximo.cuidado.titulo} ${distanciaCurta(proximo.relogio.emDias)}` : faxina ? 'Faxina' : vazio ? 'Nada cadastrado ainda' : 'Tudo em ordem';
  const detalhe = [proximo ? proximo.bem.nome : '', faxina && proximo ? `Faxina: ${faxina.lista.titulo}` : faxina ? faxina.lista.titulo : ''].filter(Boolean).join(' · ');

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="morada" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/morada" aria-label={`Morada: ${[nome, detalhe].filter(Boolean).join('. ')}.`}>Morada</Link></h3>
  </header>;
  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <p className="sp-valor" data-texto><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</p></div>;
  return <div className="sp-corpo" data-tamanho={tamanho} data-vazio={vazio ? '' : undefined}>{cabeca}
    <div className="sp-treino-texto"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</div></div>;
}
