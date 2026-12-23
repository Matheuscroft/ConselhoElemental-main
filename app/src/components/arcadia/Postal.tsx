import { useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { lugarDaSubarea, retratoDoLugar, seloDoLugar } from '@/lib/arcadia/lugares';
import { horas } from '@/lib/arcadia/regras';
import { nomeDaSubarea, type MomentoDeLazer } from '@/lib/arcadia/tipos';

const data = (dia: string, partes: Intl.DateTimeFormatOptions) => new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', partes).replace('.', '');

/**
 * Um momento como postal: na frente, o lugar; no verso, a nota, o selo e o carimbo do dia. Com nota, ele se vira sozinho uma vez, depois
 * de mostrar a frente. Com movimento reduzido, frente e verso ficam um embaixo do outro. O texto dos dois lados é sempre lido.
 */
export function Postal({ momento }: { momento: MomentoDeLazer }) {
  const canto = lugarDaSubarea(momento.subarea), { nota, dia } = momento, [virado, setVirado] = useState(false);
  useEffect(() => { if (!nota) return; const espera = setTimeout(() => setVirado(true), 1500); return () => clearTimeout(espera); }, [nota]);
  const virar = () => setVirado(antes => !antes);
  return <div className="arc-postal" data-virado={virado || undefined}>
    <div className="arc-cartao" onClick={virar}>
      <figure className="arc-frente"><img src={retratoDoLugar(canto.id)} alt="" width={480} height={480} />
        <figcaption>{[momento.titulo && nomeDaSubarea(momento.subarea), momento.minutos && horas(momento.minutos)].filter(Boolean).join(' · ') || canto.cena}</figcaption></figure>
      <div className="arc-verso">
        <p className="arc-recado" data-vazio={!nota || undefined}>{nota ?? 'O verso está em branco. Toque em Editar para escrever.'}</p>
        <div className="arc-remessa">
          <span className="arc-selo" aria-hidden="true"><img src={seloDoLugar(canto.id)} alt="" width={240} height={240} /></span>
          <svg className="arc-carimbo" viewBox="0 0 96 60" aria-hidden="true"><circle cx="30" cy="30" r="27" /><circle cx="30" cy="30" r="22" /><path d="M58 18q5-5 10 0t10 0 10 0M58 27q5-5 10 0t10 0 10 0M58 36q5-5 10 0t10 0 10 0M58 45q5-5 10 0t10 0 10 0" /><text x="30" y="31">{data(dia, { day: '2-digit' })}</text><text x="30" y="42" data-mes="">{data(dia, { month: 'short' })}</text></svg>
          <p className="arc-quando">{data(dia, { weekday: 'long' })}<br />{data(dia, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
      </div>
    </div>
    <button type="button" className="ds-elo arc-virar" onClick={virar}><RotateCw size={16} aria-hidden="true" />{virado ? 'Ver a frente' : 'Ver o verso'}</button>
  </div>;
}
