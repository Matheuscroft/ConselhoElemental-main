import type { CSSProperties } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import type { CapituloDerivado, CartaDerivada, ProvaDerivada, VozId } from '@/lib/diario';
import { useDiario } from './useDiario';
import './diario.css';

const NOME_DA_VOZ: Record<VozId, string> = { terra: 'Terra', fogo: 'Fogo', agua: 'Água', ar: 'Ar', conselho: 'Conselho' };
const COR_DA_VOZ = (voz: VozId) => (voz === 'conselho' ? 'rgb(var(--el-text) / .8)' : `var(--element-${voz})`);

function Losango({ cheio }: { cheio: boolean }) {
  return <svg className="diario-losango" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">
    <path d="M10 1.6 18.4 10 10 18.4 1.6 10Z" />
    {cheio && <path className="diario-visto" d="M6.4 10.2 9 12.8 13.8 7.4" />}
  </svg>;
}

function Hexagono({ capitulo }: { capitulo: CapituloDerivado }) {
  return <span className="diario-selo" aria-hidden="true">
    <svg viewBox="0 0 48 48" width="48" height="48" focusable="false"><path d="M24 2.5 42.6 13.2v21.6L24 45.5 5.4 34.8V13.2Z" /></svg>
    <span className="diario-selo-glifo">
      {capitulo.voz === 'conselho' ? <ArcaneIcon name="grimorio" size={20} /> : <SeloElemental element={capitulo.voz} diametro={28} decorativo />}
    </span>
  </span>;
}

function Prova({ prova, ativa }: { prova: ProvaDerivada; ativa: boolean }) {
  const nota = prova.feita ? 'Cumprida' : prova.guardada ? 'Já cumprida' : prova.andamento ? `${prova.andamento.atual} de ${prova.andamento.total} dias` : null;
  return <li className="diario-prova" data-feita={prova.feita} data-guardada={prova.guardada} data-ativa={ativa}>
    <Losango cheio={prova.feita || prova.guardada} />
    <span className="diario-prova-texto"><strong>{prova.titulo}</strong><span>{prova.objetivo}</span></span>
    {nota && <small className="diario-prova-nota">{nota}</small>}
  </li>;
}

function Carta({ carta }: { carta: CartaDerivada }) {
  return <details className="diario-carta">
    <summary><span>Carta do Conselho · {NOME_DA_VOZ[carta.voz]}</span><ArcaneIcon name="chevron" size={16} /></summary>
    <div className="diario-pergaminho">
      {carta.linhas.map((linha) => <p key={linha}>{linha}</p>)}
      <p className="diario-assinatura">{carta.assinatura}</p>
    </div>
  </details>;
}

function Capitulo({ capitulo, numero, atual, carta }: { capitulo: CapituloDerivado; numero: number; atual: boolean; carta?: CartaDerivada }) {
  const primeiraAberta = capitulo.estado === 'aberto' ? capitulo.provas.find((p) => !p.feita)?.id : undefined;
  const status = capitulo.estado === 'selado' ? 'Selado' : capitulo.estado === 'aberto' ? `${capitulo.feitas} de ${capitulo.total} provas` : 'Adormecido';
  return <li>
    <details className="ds-pane diario-cap" data-estado={capitulo.estado} open={atual} style={{ '--diario-cor': COR_DA_VOZ(capitulo.voz) } as CSSProperties}>
      <summary>
        <Hexagono capitulo={capitulo} />
        <span className="diario-cap-titulo">
          <small>Capítulo {numero}</small>
          <strong>{capitulo.titulo}</strong>
          <span>{capitulo.subtitulo}</span>
        </span>
        <span className="diario-cap-estado">{status}</span>
        <ArcaneIcon name="chevron" size={16} className="diario-chevron" />
      </summary>
      <div className="diario-cap-corpo">
        <ul className="diario-provas">{capitulo.provas.map((p) => <Prova key={p.id} prova={p} ativa={p.id === primeiraAberta} />)}</ul>
        {carta?.recebida && <Carta carta={carta} />}
      </div>
    </details>
  </li>;
}

/** Aba "Diário" do Grimório: os cinco capítulos e suas provas, lidos do estado da conta. Só leitura. */
export function DiarioDoAprendiz() {
  const diario = useDiario();
  const resumo = diario.atual === null
    ? 'Os cinco capítulos estão selados. O Diário fica com você.'
    : `Capítulo ${diario.numeroAtual} de 5 · ${diario.feitas} de ${diario.total} provas`;
  return <section id="grimoire-diario" tabIndex={-1} className="diario" aria-labelledby="diario-titulo">
    <div className="ds-secao"><h2 id="diario-titulo">Diário do Aprendiz</h2></div>
    <p className="ds-nota">Aprenda o app em cinco capítulos.</p>
    <div className="diario-progresso" role="img" aria-label={`${diario.feitas} de ${diario.total} provas cumpridas`}>
      <div className="diario-losangos" aria-hidden="true">
        {diario.capitulos.map((c) => <span key={c.id} className="diario-grupo" style={{ '--diario-cor': COR_DA_VOZ(c.voz) } as CSSProperties}>
          {c.provas.map((p) => <span key={p.id} className="diario-pip" data-on={p.feita} />)}
        </span>)}
      </div>
      <p>{resumo}</p>
    </div>
    <ol className="diario-lista">
      {diario.capitulos.map((c, i) => <Capitulo key={c.id} capitulo={c} numero={i + 1} atual={c.id === diario.atual} carta={diario.cartas.find((x) => x.capitulo === c.id)} />)}
    </ol>
  </section>;
}
