import { ChevronRight } from 'lucide-react';
import { GlifoCeu } from '@/components/elemental/GlifoCeu';
import { LuaMini } from '@/components/temporal/celestial/LuaMini';
import type { LunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { longitudeDe } from '@/lib/astrologia/astros';
import { proximaMudancaDeSigno } from '@/lib/astrologia/orbitas';
import { SIGNOS, elementoDoSigno, indiceDoSigno } from '@/lib/astrologia/zodiaco';
import { passagemNoCeu } from '@/lib/temporal/horizonte';
import type { SanctuaryCity } from '@/lib/temporal/sanctuary-city';
import { horasEmTexto } from '@/lib/temporal/ciclo-do-ano';
import { HORA_MS, QUARTOS, diaDoCiclo, ehSuperlua, faseSeguinte, horaDe, quandoDito, quantoFalta } from '@/lib/temporal/ciclo-lunar';
import { Body } from 'astronomy-engine';
import { CaminhoNoCeu } from './CaminhoNoCeu';

/** Quando ela nasce e se põe na cidade do Santuário, os números da Lua mostrada, o signo em que ela está e a fase que vem. Tocar na próxima fase leva o instrumento até ela. */
export function LuaLeitura({ lua, sul, agora, viajando, cidade, aoIr }: { readonly lua: LunarSnapshot; readonly sul: boolean; readonly agora: number; readonly viajando: boolean; readonly cidade: SanctuaryCity; readonly aoIr: (quando: number) => void }) {
  const quando = lua.at.getTime(), signo = indiceDoSigno(longitudeDe(Body.Moon, lua.at)), sai = proximaMudancaDeSigno('lua', quando), vem = faseSeguinte(quando + (viajando ? HORA_MS : 0));
  const ceu = (cidade.latitude < 0) === sul ? passagemNoCeu('lua', quando, cidade) : null, noCeu = !!ceu && ceu.nasce <= quando;
  const superlua = lua.name === 'Lua Cheia' && ehSuperlua(quando);
  return <section className="ds-moldura lv-leitura" aria-label={viajando ? 'A Lua no dia escolhido' : 'A Lua agora'}>
    {ceu ? <CaminhoNoCeu passagem={ceu} cidade={cidade} agora={viajando ? null : quando} sinal={<LuaMini volta={lua.longitude} sul={sul} />} titulo={viajando ? horasEmTexto((ceu.poe - ceu.nasce) / HORA_MS) : noCeu ? 'No céu agora' : quantoFalta(quando, ceu.nasce).replace(/^./, letra => letra.toUpperCase())} frase={`${viajando ? 'no céu de' : noCeu ? 'em' : 'nasce em'} ${cidade.name}`} /> : null}
    <ul className="ds-cifras">
      <li className="ds-cifra">{Math.round(lua.illuminated * 100)}%<small>da Lua acesa</small></li>
      <li className="ds-cifra">{diaDoCiclo(lua.longitude)}º dia<small>do ciclo</small></li>
      <li className="ds-cifra">{Math.round(lua.distanceKm / 1000)} mil<small>{superlua ? 'km, superlua' : 'km da Terra'}</small></li>
    </ul>
    <p className="lv-linha" data-element={elementoDoSigno(signo)}>
      <span className="lv-linha-selo"><GlifoCeu signo={SIGNOS[signo]} size={20} /></span>
      <span><strong>Lua em {SIGNOS[signo]}</strong><small>até {quandoDito(sai.quando, agora)}, {horaDe(sai.quando)}, depois {SIGNOS[sai.signo]}</small></span>
    </p>
    <button type="button" className="lv-linha" onClick={() => aoIr(vem.quando)}>
      <LuaMini volta={vem.quarto * 90} sul={sul} />
      <span><strong>{QUARTOS[vem.quarto]}</strong><small>{quandoDito(vem.quando, agora)}, {horaDe(vem.quando)}</small></span>
      <em>{viajando ? 'a seguinte' : quantoFalta(quando, vem.quando)}</em><ChevronRight size={16} aria-hidden="true" />
    </button>
  </section>;
}
