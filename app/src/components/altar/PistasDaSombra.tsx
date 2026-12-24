/** As pistas de cada porta (ADR-031, fase 5). Carregado à parte: traz a conta do mapa, os chakras e as cartas. */
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAstrologia } from '@/components/astrologia/useAstrologia';
import { pistasDoMapa, pistasDoOraculo, pistasDosChakras, pistasDosElementos, type Pista } from '@/lib/altar/portas';
import type { PortaDaSombra } from '@/lib/altar/tipos';
import { calcularMapa } from '@/lib/astrologia/mapa';
import { mapaPronto } from '@/lib/astrologia/nascimento';
import { lerLeituras } from '@/lib/oraculo/leitura';
import { useAppStore } from '@/stores/appStore';

const DOS_OUTROS: readonly (Pista & { luz: boolean })[] = [
  { id: 'irrita', pista: 'O que me irrita em alguém', pergunta: 'O que irrita você demais em alguém? Às vezes é algo que você não se permite.', luz: false },
  { id: 'admira', pista: 'O que admiro em alguém', pergunta: 'O que você admira demais em alguém? Às vezes é um talento seu que ficou sem nome.', luz: true },
];

export default function PistasDaSombra({ porta, escolhida, aoEscolher }: { porta: PortaDaSombra; escolhida?: string; aoEscolher: (pista: Pista | null, luz: boolean) => void }) {
  const { dados, nascimento } = useAstrologia(), leituras = useAppStore(state => state.leiturasDoOraculo);
  const mapa = useMemo(() => (porta === 'mapa' || porta === 'elemento') && nascimento && mapaPronto(dados, nascimento) ? calcularMapa(nascimento, dados) : null, [porta, dados, nascimento]);
  const pistas: readonly (Pista & { luz?: boolean })[] = porta === 'elemento' ? pistasDosElementos(mapa?.elementos) : porta === 'mapa' ? mapa ? pistasDoMapa(mapa) : [] : porta === 'chakra' ? pistasDosChakras() : porta === 'oraculo' ? pistasDoOraculo(lerLeituras(leituras)) : porta === 'outros' ? DOS_OUTROS : [];
  if (!pistas.length) return porta === 'mapa' ? <p className="liceu-nota">Seu mapa ainda não está no app. <Link className="ds-elo" to="/astrolabio">Fazer o mapa</Link></p>
    : <p className="liceu-nota">Nenhuma carta invertida nas suas leituras. <Link className="ds-elo" to="/oraculo">Abrir o Oráculo</Link></p>;
  return <>
    <p className="liceu-nota">São perguntas, não respostas. Se nenhuma conversa com você, siga sem escolher.</p>
    <ul className="altar-pistas" aria-label="Pistas">{pistas.map(item => { const marcada = item.pista === escolhida; return <li key={item.id}><button type="button" data-element={item.elemento} aria-pressed={marcada} onClick={() => aoEscolher(marcada ? null : item, !marcada && !!item.luz)}><strong>{item.pista}</strong><small>{item.pergunta}</small></button></li>; })}</ul>
  </>;
}
