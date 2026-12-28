import { lazy, Suspense, useState } from 'react';
import { CriacaoPorImagem } from '@/components/criacao-personagem/CriacaoPorImagem';
import { temPlaca } from '@/lib/personagem3d/placa';
import './criar-personagem.css';

const CriacaoEm3D = lazy(() => import('@/components/criacao-personagem/CriacaoEm3D'));

/**
 * A criação de personagem. Onde há 3D, a pessoa é modelada na hora; onde não há (ou se o desenho falhar no meio),
 * ficam as imagens aprovadas. As duas guardam o mesmo formato no perfil, e nenhuma mexe em XP, Prana ou pontuação.
 */
export default function CriarPersonagem() {
  const [em3D, setEm3D] = useState(temPlaca);
  if (!em3D) return <CriacaoPorImagem />;
  return (
    <Suspense fallback={<main className="cp" aria-busy="true" aria-label="Preparando a criação de personagem" />}>
      <CriacaoEm3D aoFalhar={() => setEm3D(false)} />
    </Suspense>
  );
}
