import { useState } from 'react';
import { BookOpen } from 'lucide-react';

export function Capa({ capa }: { capa: string | null }) {
  const [falhou, setFalhou] = useState('');
  return <div className="biblioteca-capa">
    {capa && falhou !== capa ? <img src={capa} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFalhou(capa)} /> : <BookOpen size={28} aria-hidden="true" />}
  </div>;
}
