import { createElement, useState } from 'react';
import { Link } from 'react-router-dom';
import { gruposDe, pessoasDe, type ItemDoLacos } from '@/lib/lacos/tipos';
import { iconeDo } from './comum';
import { ALTURA, CENTRO, LARGURA, ordenarPorGrupo, posicoes } from './ceu-posicoes';

const TRACOS = ['0', '6 4', '1.5 4'];

/** Você no centro, cada pessoa um ponto de luz na água, os grupos como constelações. */
export function Ceu({ itens }: { itens: readonly ItemDoLacos[] }) {
  const [aceso, setAceso] = useState<string | null>(null);
  const grupos = gruposDe(itens).filter(grupo => !grupo.guardado);
  const pessoas = ordenarPorGrupo(pessoasDe(itens).filter(pessoa => !pessoa.guardada), grupos);
  const pontos = posicoes(pessoas.length);
  const lugar = new Map(pessoas.map((pessoa, i) => [pessoa.id, pontos[i]]));

  return <div className="lacos-ceu">
    <div className="lacos-agua" style={{ height: ALTURA }}>
      <svg aria-hidden="true" viewBox={`0 0 ${LARGURA} ${ALTURA}`} preserveAspectRatio="none">
        {[30, 56, 82].map((r, i) => <ellipse key={r} cx={CENTRO.x} cy={CENTRO.y} rx={r} ry={r * .62} fill="none" stroke="#8BCEE3" strokeOpacity={.16 - i * .04} vectorEffect="non-scaling-stroke" />)}
        {pessoas.map(p => <line key={p.id} x1={CENTRO.x} y1={CENTRO.y} x2={lugar.get(p.id)!.x} y2={lugar.get(p.id)!.y} stroke="#8BCEE3" strokeOpacity={.18} vectorEffect="non-scaling-stroke" />)}
        {grupos.map((grupo, i) => {
          const membros = grupo.membros.flatMap(id => lugar.get(id) ?? []);
          return membros.length < 2 ? null : <polygon key={grupo.id} points={membros.map(m => `${m.x},${m.y}`).join(' ')} fill={grupo.cor}
            fillOpacity={aceso === grupo.id ? .12 : 0} stroke={grupo.cor} strokeOpacity={aceso === grupo.id ? .95 : aceso ? .12 : .45}
            strokeDasharray={TRACOS[i % TRACOS.length]} vectorEffect="non-scaling-stroke" />;
        })}
      </svg>
      <span className="lacos-voce" style={{ top: CENTRO.y }}>Você</span>
      <ul aria-label="Pessoas">{pessoas.map(p => <li key={p.id}>
        <Link className="lacos-estrela" to={`/lacos/pessoa/${p.id}`} aria-label={p.apelido} style={{ left: `${lugar.get(p.id)!.x / LARGURA * 100}%`, top: lugar.get(p.id)!.y }}>
          <i aria-hidden="true" />{pessoas.length <= 14 && <small aria-hidden="true">{p.apelido}</small>}
        </Link>
      </li>)}</ul>
    </div>
    {grupos.length > 0 && <ul className="lacos-fichas" aria-label="Grupos" data-centro="">{grupos.map(grupo => <li key={grupo.id}>
      <Link className="lacos-ficha" to={`/lacos/grupo/${grupo.id}`} onPointerEnter={() => setAceso(grupo.id)} onPointerLeave={() => setAceso(null)} onFocus={() => setAceso(grupo.id)} onBlur={() => setAceso(null)}>
        <span style={{ color: grupo.cor }}>{createElement(iconeDo(grupo.simbolo), { size: 16, 'aria-hidden': true })}</span>{grupo.nome}
      </Link>
    </li>)}</ul>}
  </div>;
}
