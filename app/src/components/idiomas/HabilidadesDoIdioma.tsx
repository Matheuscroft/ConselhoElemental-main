import { useState } from 'react';
import { toast } from 'sonner';
import { AutoavaliacaoDaHabilidade } from './AutoavaliacaoDaHabilidade';
import { Folha } from './Folha';
import { Fichas } from './pecas';
import { HABILIDADES, niveisDe, type Habilidade, type Idioma } from '@/lib/idiomas/idiomas';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';
import { useAppStore } from '@/stores/appStore';

/** Como a pessoa se avalia em ouvir, ler, conversar, falar e escrever, cada uma com a sua escada de níveis. Só ela vê; não muda pontos. */
export function HabilidadesDoIdioma({ idioma }: { idioma: Idioma }) {
  const niveis = niveisDe(idioma), [aberta, setAberta] = useState<Habilidade | null>(null), [ajuda, setAjuda] = useState(false);
  const atual = aberta ? idioma.nivelPorHabilidade?.[aberta] ?? '' : '', nome = HABILIDADES.find(item => item.id === aberta)?.nome ?? '';
  const meta = idioma.nivelDesejado ? niveis.indexOf(idioma.nivelDesejado) : -1;
  const fechar = () => { setAberta(null); setAjuda(false); };
  const definir = (nivel: string) => { if (!aberta) return; useAppStore.getState().definirNivelHabilidade(idioma.id, aberta, nivel); fechar(); toast(nivel ? `${nome}: ${rotuloDoNivel(idioma.escala, nivel)}.` : `${nome}: sem avaliação.`); };
  return <section className="ds-moldura idi-moldura" aria-labelledby="idi-habilidades">
    <h2 id="idi-habilidades" className="ds-titulo-ornado">Habilidades</h2>{meta >= 0 && <p className="idi-nota idi-centro">meta {rotuloDoNivel(idioma.escala, niveis[meta])}</p>}
    <ul className="idi-habilidades">{HABILIDADES.map(item => { const nivel = idioma.nivelPorHabilidade?.[item.id], onde = nivel ? niveis.indexOf(nivel) : -1;
      return <li key={item.id}><button type="button" onClick={() => setAberta(item.id)}>
        <span>{item.nome}{idioma.foco?.includes(item.id) && <em>foco</em>}</span>
        <span className="idi-degraus" aria-hidden="true">{niveis.map((degrau, i) => <i key={degrau} data-feito={i <= onde ? '' : undefined} data-meta={i === meta ? '' : undefined} />)}</span>
        <b>{nivel ? rotuloDoNivel(idioma.escala, nivel) : <small>avaliar</small>}</b></button></li>; })}</ul>
    <p className="idi-nota">É você quem se avalia. Não muda pontos.</p>
    <Folha aberta={!!aberta} aoFechar={fechar} titulo={nome} descricao={ajuda ? 'Marque só o que você já faz hoje, sem preparar.' : 'Em que nível você está hoje?'} mostrarDescricao>
      {aberta && (ajuda ? <AutoavaliacaoDaHabilidade key={aberta} idioma={idioma} habilidade={aberta} aoUsar={definir} /> : <>
        <Fichas unica rotulo={`Nível de ${nome}`} itens={niveis.map(item => ({ id: item, nome: rotuloDoNivel(idioma.escala, item) }))} ligadas={atual ? [atual] : []} aoTocar={nivel => definir(nivel === atual ? '' : nivel)} />
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAjuda(true)}>Me ajude a descobrir</button></>)}
    </Folha>
  </section>;
}
