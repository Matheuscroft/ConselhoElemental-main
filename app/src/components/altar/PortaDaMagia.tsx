import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

/** A entrada da página: no alto da aba Hoje para quem está chegando, e sempre em Para explorar. */
export function PortaDaMagia() {
  return <Link className="magia-porta" to="/altar?magia="><img src="/compendio/magia/cenas/prisma.webp" alt="" width={960} height={960} loading="lazy" decoding="async" /><span><strong>O que é magia</strong><small>Cinco respostas e três perguntas para começar</small></span><ArrowRight size={18} aria-hidden="true" /></Link>;
}
