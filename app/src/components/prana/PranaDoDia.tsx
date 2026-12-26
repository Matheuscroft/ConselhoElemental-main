import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArcaneIcon, type ArcaneIconName } from '@/components/elemental/ArcaneIcon';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ACENTO } from '@/lib/design/palette';
import { PRANA_BAIXO, PRANA_MAXIMO, type DiaDoPrana, type FonteQueEnche } from '@/lib/prana/prana';
import { dataDaChave, duracao } from '@/lib/repouso/noites';
import './prana.css';

const FONTES: Record<FonteQueEnche, { nome: string; caminho: string; sigilo: ArcaneIconName }> = {
  sono: { nome: 'Sono', caminho: '/repouso', sigilo: 'repouso' },
  comida: { nome: 'Comida', caminho: '/caldeirao', sigilo: 'caldeirao' },
  agua: { nome: 'Água', caminho: '/hidratacao', sigilo: 'agua' },
  respiracao: { nome: 'Respirar e meditar', caminho: '/sopro', sigilo: 'sopro' },
  lazer: { nome: 'Sol, natureza e lazer', caminho: '/arcadia', sigilo: 'arcadia' },
};
const ATIVIDADES_A_VISTA = 6;
const DIAS_A_VISTA = 7;
const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** Valor inteiro com o sinal; o que é pouco demais para virar 1 aparece como "menos de 1". */
const comSinal = (valor: number, sinal: '+' | '−'): string => (valor > 0 && valor < 0.5 ? 'menos de 1' : Math.round(valor) === 0 ? '0' : `${sinal}${Math.round(valor)}`);

/** Prana de hoje (ADR-040): o valor, o que encheu e o que gastou, linha por linha. Só leitura. */
export function PranaDoDia({ dias, aoFechar }: { dias: readonly DiaDoPrana[]; aoFechar: () => void }) {
  const hoje = dias.at(-1);
  if (!hoje) return null;
  const agora = Math.round(hoje.valor), aVista = hoje.gasta.slice(0, ATIVIDADES_A_VISTA), resto = hoje.gasta.slice(ATIVIDADES_A_VISTA);
  const semana = dias.slice(-DIAS_A_VISTA);
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system ds-folha ds-folha--baixo prana-folha" style={{ '--prana-cor': ACENTO.ar } as CSSProperties}>
      <SheetHeader><SheetTitle>Prana de hoje</SheetTitle><SheetDescription>Como está a sua energia, de 0 a 100.</SheetDescription></SheetHeader>
      <div className="ds-folha-corpo">
        <div className="prana-agora">
          <ArcaneIcon name="prana" size={32} ativo />
          <p><strong>{agora}</strong><span>/100</span></p>
          <span className="prana-barra" aria-hidden="true"><i style={{ inlineSize: `${agora}%` }} /></span>
          <small>Você começou o dia com {Math.round(hoje.antes)}, antes do sono.</small>
        </div>
        {hoje.valor < PRANA_BAIXO && <p className="prana-baixo">Está baixo. Dormir é o que mais enche. <Link className="ds-elo" to="/sopro?momento=pausar" onClick={aoFechar}>Fazer uma pausa no Sopro</Link></p>}

        <section aria-labelledby="prana-encheu">
          <h3 id="prana-encheu">O que encheu</h3>
          <ul className="prana-linhas">
            {hoje.enche.map(({ id, valor, teto, suposto }) => {
              // A barra não passa de 100: o sono mostra o que entrou de verdade.
              const soma = id === 'sono' ? Math.min(valor, PRANA_MAXIMO - hoje.antes) : valor, cheia = soma < valor;
              return <li key={id}>
              <Link to={FONTES[id].caminho} onClick={aoFechar}>
                <ArcaneIcon name={FONTES[id].sigilo} size={22} ativo={soma > 0} />
                <span><b>{FONTES[id].nome}</b><small>{cheia ? (soma < 0.5 ? 'a barra já estava cheia' : 'encheu até o limite') : suposto ? (id === 'sono' ? 'sem registro, vale uma noite normal' : 'sem registro, vale um dia normal') : `até ${teto} por dia`}</small></span>
                <strong data-sinal={soma > 0 ? 'mais' : 'nada'}>{comSinal(soma, '+')}</strong>
              </Link>
            </li>; })}
          </ul>
        </section>

        <section aria-labelledby="prana-gastou">
          <h3 id="prana-gastou">O que gastou</h3>
          <ul className="prana-linhas" data-lado="gasta">
            <li><span><b>Estar acordado</b><small>{duracao(hoje.acordado.minutos)}</small></span><strong>{comSinal(hoje.acordado.valor, '−')}</strong></li>
            {aVista.map(item => <li key={item.id}><span><b>{item.nome}</b><small>{duracao(Math.round(item.minutos))}</small></span><strong>{comSinal(item.valor, '−')}</strong></li>)}
            {resto.length > 0 && <li><span><b>{resto.length === 1 ? 'Mais 1 atividade' : `Mais ${resto.length} atividades`}</b><small>{duracao(Math.round(resto.reduce((soma, item) => soma + item.minutos, 0)))}</small></span><strong>{comSinal(resto.reduce((soma, item) => soma + item.valor, 0), '−')}</strong></li>}
          </ul>
        </section>

        {semana.length > 1 && <section aria-labelledby="prana-semana">
          <h3 id="prana-semana">Últimos dias</h3>
          <ol className="prana-semana">
            {semana.map(item => { const data = dataDaChave(item.dia), fim = Math.round(item.valor), ehHoje = item === hoje;
              return <li key={item.dia} aria-label={`${ehHoje ? 'Hoje' : data.toLocaleDateString('pt-BR', { weekday: 'long' })}: ${fim}`}><b aria-hidden="true">{fim}</b><i aria-hidden="true"><span style={{ blockSize: `${Math.max(2, fim)}%` }} /></i><small aria-hidden="true">{ehHoje ? 'Hoje' : SEMANA[data.getDay()]}</small></li>; })}
          </ol>
        </section>}
        <p className="prana-nota">O Prana não muda os seus pontos e não mede saúde. Os números estão em teste.</p>
      </div>
    </SheetContent>
  </Sheet>;
}

export default PranaDoDia;
