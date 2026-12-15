import { useMemo, useState } from 'react';
import { ceuEm } from '@/lib/astrologia/ceu';
import { nomeDoRetorno, proximaRevolucao, retornosDe, type Retorno } from '@/lib/astrologia/ciclos';
import type { Mapa } from '@/lib/astrologia/mapa';
import { pontosExtrasEm } from '@/lib/astrologia/pontos';
import { TEXTO_DAS_PASSAGENS_DO_RETORNO, TEXTO_DA_REVOLUCAO, TEXTO_DO_RETORNO, TEXTO_SEM_HORA_DA_REVOLUCAO } from '@/lib/astrologia/textos';
import { grauNoSigno } from '@/lib/astrologia/zodiaco';
import { GlifoAstro, GlifoCorpo } from './Glifos';
import { diaCurto, itemDoAstroNoCeu, type Item } from './itens';
import { Leitura } from './Leitura';
import { ListaDeAstros, Secao } from './Listas';

const POUCOS = 3;
const quando = (data: Date) => data.toLocaleString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const periodo = (r: Retorno, agora: Date): string => {
  const primeira = r.passagens[0];
  const ultima = r.passagens[r.passagens.length - 1];
  return r.passagens.length > 1 ? `de ${diaCurto(primeira, agora)} a ${diaCurto(ultima, agora)}` : `em ${diaCurto(primeira, agora)}`;
};
const tituloDoRetorno = (r: Retorno): string => `${r.numero}º retorno de ${nomeDoRetorno(r.astro)}`;

/** A revolução solar e os retornos de Júpiter e de Saturno. Calculado no aparelho, só com o mapa. */
export function Ciclos({ mapa, nascimento, agora }: { mapa: Mapa; nascimento: string; agora: Date }) {
  const revolucao = useMemo(() => proximaRevolucao(mapa, nascimento, agora), [mapa, nascimento, agora]);
  const retornos = useMemo(() => retornosDe(mapa, nascimento, agora), [mapa, nascimento, agora]);
  const ceuDaRevolucao = useMemo(() => revolucao ? ceuEm(revolucao.quando) : null, [revolucao]);
  const [aberto, setAberto] = useState<Item | null>(null);
  const [ceuAberto, setCeuAberto] = useState(false);
  const [todos, setTodos] = useState(false);

  const emDiante = retornos.filter(r => r.situacao !== 'passou');
  const lista = todos ? retornos : emDiante.slice(0, POUCOS);
  const luaDaRevolucao = ceuDaRevolucao ? grauNoSigno(ceuDaRevolucao.posicoes.find(p => p.id === 'lua')!.longitude) : null;

  const abrirRetorno = (r: Retorno) => setAberto({
    titulo: tituloDoRetorno(r),
    resumo: `${periodo(r, agora)}; por volta dos ${r.idade} anos`,
    textos: [...TEXTO_DO_RETORNO[r.astro], ...(r.passagens.length > 1 ? [TEXTO_DAS_PASSAGENS_DO_RETORNO] : [])],
  });

  return <>
    {revolucao && ceuDaRevolucao && luaDaRevolucao && <Secao titulo="Sua revolução solar">
      <button type="button" className="astro-ciclo" onClick={() => setAberto({
        titulo: `Revolução solar dos ${revolucao.idade} anos`,
        resumo: quando(revolucao.quando),
        textos: [...TEXTO_DA_REVOLUCAO, ...(revolucao.aproximada ? [TEXTO_SEM_HORA_DA_REVOLUCAO] : [])],
      })}>
        <GlifoAstro astro="sol" />
        <span><strong>{quando(revolucao.quando)}</strong><small>Aniversário de {revolucao.idade} anos · Lua em {luaDaRevolucao.nome}</small></span>
      </button>
      {revolucao.aproximada && <p className="astro-nota">{TEXTO_SEM_HORA_DA_REVOLUCAO}</p>}
      <button type="button" className="astro-link" aria-expanded={ceuAberto} onClick={() => setCeuAberto(!ceuAberto)}>{ceuAberto ? 'Esconder o céu desse instante' : 'Ver o céu desse instante'}</button>
      {ceuAberto && <ListaDeAstros astros={ceuDaRevolucao.posicoes} pontos={pontosExtrasEm(revolucao.quando, ceuDaRevolucao.posicoes[0].longitude, ceuDaRevolucao.posicoes[1].longitude, null)} itemDe={itemDoAstroNoCeu} onAbrir={setAberto} />}
      <p className="astro-nota">Horário do relógio deste aparelho. O céu do instante é o mesmo em qualquer lugar; o Ascendente da revolução depende de onde você estiver, e fica de fora.</p>
    </Secao>}

    <Secao titulo="Retornos de Saturno, Júpiter e Quíron">
      <ul className="astro-transitos">{lista.map(r => <li key={`${r.astro}-${r.numero}`}><button type="button" onClick={() => abrirRetorno(r)}>
        <span className="astro-par"><GlifoCorpo corpo={r.astro} /></span>
        <span>{tituloDoRetorno(r)}</span>
        <span aria-hidden="true" />
        <small>{[periodo(r, agora), `por volta dos ${r.idade} anos`, r.situacao === 'agora' ? 'em curso' : r.situacao === 'passou' ? 'já passou' : ''].filter(Boolean).join(' · ')}</small>
      </button></li>)}</ul>
      {retornos.length > POUCOS && <button type="button" className="astro-link" onClick={() => setTodos(!todos)}>{todos ? 'Mostrar menos' : `Ver todos (${retornos.length})`}</button>}
      <p className="astro-nota">O ponto é o lugar de Saturno, de Júpiter e de Quíron no seu nascimento; o retorno é quando o astro passa de novo por ele.</p>
    </Secao>

    <Leitura item={aberto} doCeu onClose={() => setAberto(null)} />
  </>;
}
