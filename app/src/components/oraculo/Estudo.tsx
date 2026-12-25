import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { astrologiaDaCarta, FONTE_DAS_CORRESPONDENCIAS } from '@/lib/oraculo/astrologia';
import type { Carta } from '@/lib/oraculo/cartas';
import { GRUPOS_DO_ESTUDO, resumoDoEstudo, rodadaDeEstudo, type EstudoDaCarta, type GrupoDoEstudo, type ResumoDoEstudo } from '@/lib/oraculo/estudo';
import { FrenteDaCarta } from './Carta';
import { diaPorExtenso } from './datas';

const cartas = (quantas: number) => quantas === 1 ? '1 carta' : `${quantas} cartas`;

/** O estado do grupo numa frase: quanto já foi estudado e o que tem para hoje. */
export function textoDoResumo(resumo: ResumoDoEstudo, hoje: string): string {
  const base = `${resumo.estudadas} de ${resumo.total} já estudadas${resumo.firmes ? `, ${resumo.firmes} firmes` : ''}.`;
  if (resumo.paraRevisar || resumo.novas) return `${base}${resumo.paraRevisar ? ` Para revisar hoje: ${cartas(resumo.paraRevisar)}.` : ''}${resumo.novas ? ` Ainda não vistas: ${resumo.novas}.` : ''}`;
  return `${base} Nada para hoje${resumo.proxima ? `; a próxima volta ${diaPorExtenso(resumo.proxima, hoje).toLowerCase()}` : ''}.`;
}

/**
 * O modo estudo (ADR-014, fase 4): a imagem primeiro, o nome e as palavras depois, e a pessoa diz se lembrou.
 * Rodadas de dez cartas, com revisão espaçada. Não dá pontos.
 */
export function Estudo({ estudo, hoje, grupoInicial, aoResponder, aoFechar }: {
  estudo: readonly EstudoDaCarta[]; hoje: string; grupoInicial: GrupoDoEstudo;
  aoResponder: (carta: Carta, lembrou: boolean) => void; aoFechar: () => void;
}) {
  const [grupo, setGrupo] = useState(grupoInicial);
  const [rodada, setRodada] = useState<Carta[] | null>(null);
  const [indice, setIndice] = useState(0), [mostrando, setMostrando] = useState(false), [lembradas, setLembradas] = useState(0);
  const resumo = resumoDoEstudo(estudo, grupo, hoje);
  const comecar = () => { setRodada(rodadaDeEstudo(estudo, grupo, hoje)); setIndice(0); setMostrando(false); setLembradas(0); window.scrollTo({ top: 0 }); };
  const voltar = <button type="button" className="ds-elo orac-voltar" onClick={rodada ? () => setRodada(null) : aoFechar}><ArrowLeft size={16} aria-hidden="true" /> {rodada ? 'Encerrar a rodada' : 'Voltar às cartas'}</button>;

  if (!rodada) return <section className="orac-estudo" aria-labelledby="orac-estudo-titulo">
    {voltar}
    <header className="orac-titulo">
      <h1 id="orac-estudo-titulo">Estudar as cartas</h1>
      <p>Olhe a imagem, lembre o nome e do que a carta fala, e só então vire. A carta que você não lembrou volta amanhã; a que você lembrou volta cada vez mais espaçada.</p>
    </header>
    <div className="orac-filtros" role="group" data-curto="" aria-label="Cartas para estudar">
      {GRUPOS_DO_ESTUDO.map(item => <button key={item.id} type="button" className="ds-botao" data-tipo="secundario" aria-pressed={grupo === item.id} onClick={() => setGrupo(item.id)}>{item.nome}</button>)}
    </div>
    <p role="status">{textoDoResumo(resumo, hoje)}</p>
    {resumo.paraRevisar + resumo.novas > 0 && <button type="button" className="ds-botao orac-cta" data-tipo="primario" onClick={comecar}>Começar uma rodada</button>}
    <p className="orac-nota">Nos arcanos maiores e nas figuras, a imagem de 1909 traz o nome em inglês: aí, o exercício é lembrar do que a carta fala. Estudar não dá pontos.</p>
  </section>;

  const carta = rodada[indice];
  if (!carta) return <section className="orac-estudo" aria-labelledby="orac-estudo-fim">
    <header className="orac-titulo">
      <h1 id="orac-estudo-fim">Rodada encerrada</h1>
      <p>Você lembrou de {lembradas} de {cartas(rodada.length)}.</p>
    </header>
    <p role="status">{textoDoResumo(resumo, hoje)}</p>
    <div className="orac-acoes">
      {resumo.paraRevisar + resumo.novas > 0 && <button type="button" className="ds-botao" data-tipo="secundario" onClick={comecar}>Outra rodada</button>}
      <button type="button" className="ds-botao" data-tipo={resumo.paraRevisar + resumo.novas > 0 ? 'fantasma' : 'secundario'} onClick={aoFechar}>Voltar às cartas</button>
    </div>
  </section>;

  const astrologia = astrologiaDaCarta(carta);
  const responder = (lembrou: boolean) => {
    aoResponder(carta, lembrou);
    if (lembrou) setLembradas(atual => atual + 1);
    setMostrando(false); setIndice(atual => atual + 1); window.scrollTo({ top: 0 });
  };
  return <section className="orac-estudo" aria-labelledby="orac-estudo-carta">
    {voltar}
    <p className="orac-posicao" id="orac-estudo-carta">Carta {indice + 1} de {rodada.length}</p>
    <div className="orac-estudo-carta"><FrenteDaCarta carta={carta} grande /></div>
    {!mostrando ? <>
      <p className="orac-estudo-pergunta">Que carta é esta, e do que ela costuma falar?</p>
      <button type="button" className="ds-botao orac-cta" data-tipo="primario" onClick={() => setMostrando(true)}>Mostrar</button>
    </> : <>
      <div className="orac-estudo-resposta" role="status">
        <h2>{carta.nome}</h2>
        <p className="orac-palavras">{carta.palavras.join(', ')}</p>
        {astrologia && <p className="orac-nota">Na astrologia da {FONTE_DAS_CORRESPONDENCIAS}: {astrologia}.</p>}
      </div>
      <div className="orac-estudo-respostas">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => responder(false)}>Não lembrei</button>
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => responder(true)}>Lembrei</button>
      </div>
    </>}
  </section>;
}
