import { useMemo, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useChegadaGrimorio } from '@/components/grimorio/useChegadaGrimorio';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { JANELA_DE_DIAS, MINIMO_DE_DIAS, diferencaDoHumor, diferencaDoSono, oQueAndaJunto } from '@/lib/arcadia/cruzamentos';
import { CEU_DO_HUMOR, CEU_DO_SONO, altura, comSinal, diasParaComparar, faltaEmTexto, resumoDoCeu } from '@/lib/arcadia/lanternas';
import { horas } from '@/lib/arcadia/regras';
import type { SubareaDoLazer } from '@/lib/arcadia/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { Cruzamento } from '@/lib/mare/padroes';
import { useAppStore } from '@/stores/appStore';
import { Lanterna } from './Lanterna';
import { Miniatura } from './Miniatura';

interface Medida { nome: string; diferenca: string; item: Cruzamento; faixa: readonly [number, number]; valor: (media: number) => string; contagem: string }
const emHoras = (minutos: number) => horas(Math.round(minutos));

/** Um par de lanternas por medida. O desenho repete a lista logo abaixo, que é quem fala com o leitor de tela. */
function Ceu({ medidas }: { medidas: readonly Medida[] }) {
  const temHumor = medidas.some(item => item.faixa === CEU_DO_HUMOR);
  return <div className="arc-ceu" data-medidas={medidas.length} aria-hidden="true">
    <svg className="arc-morros" viewBox="0 0 300 30" preserveAspectRatio="none"><path d="M0 30V16Q38 2 78 14T160 10T236 14T300 6V30Z" /><path d="M0 30V24Q50 12 104 22T206 20T300 18V30Z" /></svg>
    {medidas.map(({ nome, item, faixa, valor }, n) => <div key={nome} className="arc-medida">
      {temHumor && n === 0 && <span className="arc-escala"><i>+3</i><i>0</i><i>−3</i></span>}
      {faixa === CEU_DO_SONO && <span className="arc-escala" data-fim=""><i>10h</i><i>7h</i><i>4h</i></span>}
      <span className="arc-voa" data-acesa="" style={{ '--altura': altura(item.mediaCom, faixa) } as React.CSSProperties}><b>{valor(item.mediaCom)}</b><Lanterna /></span>
      <span className="arc-voa" data-apagada="" style={{ '--altura': altura(item.mediaSem, faixa) } as React.CSSProperties}><b>{valor(item.mediaSem)}</b><Lanterna /></span>
    </div>)}
  </div>;
}

/** Os dias com lazer ao lado dos outros: humor, energia e a noite seguinte. Só para quem também usa a Maré ou o Repouso. */
export function AndaJunto() {
  const usa = useAppStore(state => state.arcadiaRegistros.length > 0 && (state.mares.length > 0 || state.sleepEntries.length > 0));
  return usa ? <Secao /> : null;
}

// À parte, para a seção já estar na tela quando a chegada dela é observada, mesmo com os dados vindo depois.
function Secao() {
  const registros = useAppStore(state => state.arcadiaRegistros), momentosDoLacos = useAppStore(state => state.lacosMomentos);
  const mares = useAppStore(state => state.mares), noites = useAppStore(state => state.sleepEntries);
  useCalendarioLocal();
  const hoje = dailyDateKey(new Date()), secao = useRef<HTMLElement>(null), vista = useChegadaGrimorio(secao, 'arcadia-junto');
  const junto = useMemo(() => oQueAndaJunto({ registros, momentosDoLacos, mares, noites }, hoje), [registros, momentosDoLacos, mares, noites, hoje]);
  const { humor, energia, sono } = junto, porTipo = [...junto.porTipo].sort((a, b) => b.diferenca - a.diferenca);
  const medidas: Medida[] = [
    ...(humor ? [{ nome: 'Humor', diferenca: diferencaDoHumor(humor), item: humor, faixa: CEU_DO_HUMOR, valor: comSinal, contagem: `em ${humor.diasCom + humor.diasSem} dias` }] : []),
    ...(energia ? [{ nome: 'Energia', diferenca: diferencaDoHumor(energia), item: energia, faixa: CEU_DO_HUMOR, valor: comSinal, contagem: `em ${energia.diasCom + energia.diasSem} dias` }] : []),
    ...(sono ? [{ nome: 'Sono', diferenca: diferencaDoSono(sono), item: sono, faixa: CEU_DO_SONO, valor: emHoras, contagem: `em ${sono.diasCom + sono.diasSem} noites` }] : []),
  ];
  return <section ref={secao} className="ds-moldura arcadia-secao arc-junto" data-vista={vista || undefined} aria-labelledby="arcadia-junto">
    <h2 id="arcadia-junto" className="ds-titulo-ornado">O que anda junto</h2>
    {medidas.length ? <>
      <p className="arc-resumo">{resumoDoCeu(junto)}</p>
      <Ceu medidas={medidas} />
      <ul className="arc-medidas">{medidas.map(({ nome, diferenca, item, valor, contagem }) => <li key={nome}>
        <strong>{nome}</strong><span>{diferenca}</span><small aria-hidden="true">{contagem}</small>
        <span className="sr-only">Média de {valor(item.mediaCom)} {nome === 'Sono' ? 'na noite depois do lazer' : 'com lazer'} e {valor(item.mediaSem)} {nome === 'Sono' ? 'nas outras noites' : 'nos outros dias'}: {item.diasCom} com e {item.diasSem} sem.</span>
      </li>)}</ul>
      <ul className="arc-chave" aria-hidden="true"><li data-acesa=""><Lanterna />Dias com lazer</li><li><Lanterna />Outros dias</li></ul>
      {porTipo.length > 1 && <details className="arc-por-tipo"><summary>Humor por tipo de lazer<ChevronDown size={16} aria-hidden="true" /></summary>
        <ul className="arcadia-lista">{porTipo.map(item => <li key={item.id} className="arc-tipo"><Miniatura subarea={item.id as SubareaDoLazer} /><span><strong>{item.nome}</strong><small>em {item.diasCom} dias</small></span><span>{diferencaDoHumor(item)}</span></li>)}</ul>
      </details>}
      <p className="arcadia-nota arcadia-centro">Últimos {JANELA_DE_DIAS} dias, até ontem. Mostra só o que coincidiu nos seus registros, não o motivo.</p>
    </> : <Faltam {...diasParaComparar({ registros, momentosDoLacos, mares, noites }, hoje)} />}
  </section>;
}

/** Ainda não dá para comparar: três lanternas de cada lado, que acendem a cada dia que já conta. */
function Faltam({ com, sem }: { com: number; sem: number }) {
  const vagas = Array.from({ length: MINIMO_DE_DIAS }, (_, n) => n);
  return <>
    <ul className="arc-faltam" aria-hidden="true">{vagas.map(n => <li key={`com-${n}`} data-acesa={n < com || undefined} data-falta={n >= com || undefined}><Lanterna /></li>)}{vagas.map(n => <li key={`sem-${n}`} data-falta={n >= sem || undefined}><Lanterna /></li>)}</ul>
    <p className="arcadia-centro">{faltaEmTexto({ com, sem })}</p>
    <p className="arcadia-nota arcadia-centro">Aí você vê se o humor da <Link to="/mare">Maré</Link> e o sono do <Link to="/repouso">Repouso</Link> mudam nos dias com lazer. Contam os dias até ontem que também têm um dos dois registros.</p>
  </>;
}
