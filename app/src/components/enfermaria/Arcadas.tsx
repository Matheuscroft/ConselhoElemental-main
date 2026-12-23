import { memo, useId, type MouseEvent, type ReactNode } from 'react';
import { ALTURA_DA_BOCA, ATE_O_NUMERO, DENTES_DESENHADOS, GENGIVAS, LARGURA_DA_BOCA, TRACOS, denteEm, type DenteDesenhado } from '@/lib/enfermaria/arcadas';
import { denteDoCatalogo, type Arcada, type MarcasDoDente } from '@/lib/enfermaria/dentes';
import type { Aparelho, NoLugarDoDente, PresencaDoDente, TipoDeAparelho, TrabalhoNoDente } from '@/lib/enfermaria/tipos';
import { Padroes, pintura } from './Boneco';
import { COR_DA_SITUACAO } from './comum';

const SEM_MARCAS: MarcasDoDente = { feitos: [], problemas: 0, planos: 0 };

function Tintas({ p }: { p: string }) {
  return <defs>
    <radialGradient id={`${p}-esmalte`} cx=".36" cy=".28" r=".85"><stop offset="0" stopColor="#FFFAEC" /><stop offset=".5" stopColor="#EBE0C8" /><stop offset="1" stopColor="#AE9B77" /></radialGradient>
    <radialGradient id={`${p}-leite`} cx=".36" cy=".28" r=".85"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".6" stopColor="#F1EDE4" /><stop offset="1" stopColor="#BDB6A6" /></radialGradient>
    <linearGradient id={`${p}-metal`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E6ECF2" /><stop offset=".45" stopColor="#8E9BAA" /><stop offset=".6" stopColor="#C3CDD8" /><stop offset="1" stopColor="#5D6977" /></linearGradient>
    <radialGradient id={`${p}-luz`}><stop offset="0" stopColor="#FFF" stopOpacity=".75" /><stop offset="1" stopColor="#FFF" stopOpacity="0" /></radialGradient>
    {(['superior', 'inferior'] as const).map(a => <linearGradient key={a} id={`${p}-fundo-${a}`} x1="0" x2="0" y1={a === 'superior' ? 0 : 1} y2={a === 'superior' ? 1 : 0}><stop offset=".1" stopColor="#4A242B" stopOpacity=".85" /><stop offset=".6" stopColor="#3A1B20" stopOpacity=".5" /><stop offset="1" stopColor="#2B1519" stopOpacity="0" /></linearGradient>)}
    <Padroes prefixo={p} />
  </defs>;
}

/** Os sinais do que já foi feito. Cada um tem cor e forma próprias; a legenda usa os mesmos. */
function SinalDoTrabalho({ tipo, dente: d }: { tipo: TrabalhoNoDente; dente: DenteDesenhado }): ReactNode {
  const r = Math.min(d.meiaLargura, d.meiaProfundidade), [fx, fy] = d.fora;
  switch (tipo) {
    case 'coroa': return <path d={d.d} fill="none" stroke="#D9A93C" strokeWidth="3.4" />;
    case 'selante': return d.sulcos.map(s => <path key={s} d={s} fill="none" stroke="#4E9A63" strokeWidth="2.6" strokeLinecap="round" />);
    case 'faceta': return <path d={d.frente} fill="none" stroke="#3E9CC4" strokeWidth="3.6" strokeLinecap="round" />;
    case 'restauracao': return <path d={`M${d.x - r * .5} ${d.y - r * .22}q${r * .3} ${-r * .4} ${r * .62} ${-r * .12}q${r * .42} ${r * .16} ${r * .2} ${r * .5}q${-r * .42} ${r * .34} ${-r * .7} ${r * .06}q${-r * .3} ${-r * .14} ${-r * .12} ${-r * .44}Z`} fill="#6F86AB" stroke="#40547A" strokeWidth="1" />;
    case 'canal': return <><line x1={d.x - fx * r * .8} y1={d.y - fy * r * .8} x2={d.x + fx * r * .8} y2={d.y + fy * r * .8} stroke="#B8403A" strokeWidth="2.2" strokeLinecap="round" /><circle cx={d.x} cy={d.y} r="2.8" fill="#B8403A" /></>;
    case 'pino': return <rect x={d.x - 3.2 - fx * r * .5} y={d.y - 3.2 - fy * r * .5} width="6.4" height="6.4" fill="#59636F" stroke="#E6ECF2" strokeWidth="1" transform={`rotate(45 ${d.x - fx * r * .5} ${d.y - fy * r * .5})`} />;
  }
}
/** A ordem em que os sinais se sobrepõem: o maior embaixo. */
const CAMADAS: TrabalhoNoDente[] = ['coroa', 'selante', 'faceta', 'restauracao', 'canal', 'pino'];

/** Uma bandeirinha do lado de dentro do dente: há um plano em aberto. */
const Bandeira = ({ x, y }: { x: number; y: number }) => <path d={`M${x - 3.6} ${y + 6.5}V${y - 6.5}L${x + 5.4} ${y - 2.6}L${x - 3.6} ${y + 1.2}`} fill="#37B3A2" stroke="#E9FBF6" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />;

const presente = (m?: MarcasDoDente) => !m || (m.presenca !== 'incluso' && !(m.presenca === 'ausente' && !m.noLugar));
/** O aparelho em uso, discreto, por cima dos dentes. Cada tipo tem um traço próprio. */
function TracoDoAparelho({ tipo, arcada, marcas }: { tipo: TipoDeAparelho; arcada: Arcada; marcas: ReadonlyMap<number, MarcasDoDente> }) {
  const linha = { fill: 'none', strokeLinecap: 'round' as const };
  switch (tipo) {
    case 'fixo': return <g>
      <path d={TRACOS.frente[arcada]} {...linha} stroke="#2B333D" strokeWidth="3.6" /><path d={TRACOS.frente[arcada]} {...linha} stroke="#D5DEE8" strokeWidth="1.8" />
      {DENTES_DESENHADOS.filter(d => { const c = denteDoCatalogo(d.numero)!; return c.arcada === arcada && c.posicao < 8 && presente(marcas.get(d.numero)); }).map(d => {
        const x = d.x + d.fora[0] * d.meiaProfundidade * .62, y = d.y + d.fora[1] * d.meiaProfundidade * .62;
        return <rect key={d.numero} x={x - 3.6} y={y - 3.6} width="7.2" height="7.2" rx="1.4" fill="#AEBBC9" stroke="#2B333D" strokeWidth="1" transform={`rotate(${Math.atan2(d.fora[1], d.fora[0]) * 180 / Math.PI} ${x} ${y})`} />;
      })}
    </g>;
    case 'alinhador': return <path d={TRACOS.meio[arcada]} {...linha} stroke="#A9E3F5" strokeOpacity=".3" strokeWidth="44" />;
    case 'placa': return <><path d={TRACOS.meio[arcada]} {...linha} stroke="#F0D48A" strokeOpacity=".24" strokeWidth="44" /><path d={TRACOS.meio[arcada]} {...linha} stroke="#F0D48A" strokeWidth="2.2" strokeDasharray="9 7" /></>;
    case 'movel': return <><path d={TRACOS.frenteCurta[arcada]} {...linha} stroke="#5B2A33" strokeWidth="5" /><path d={TRACOS.frenteCurta[arcada]} {...linha} stroke="#F09AA6" strokeWidth="2.8" /></>;
    case 'contencao': return <><path d={TRACOS.dentro[arcada]} {...linha} stroke="#2B333D" strokeWidth="4.4" /><path d={TRACOS.dentro[arcada]} {...linha} stroke="#D5DEE8" strokeWidth="2.4" strokeDasharray="4 3.4" /></>;
  }
}

function CorpoDoDente({ d, p, presenca, noLugar }: { d: DenteDesenhado; p: string; presenca?: PresencaDoDente; noLugar?: NoLugarDoDente }) {
  if (presenca === 'incluso') return <path d={d.d} fill="#7A434A" fillOpacity=".55" stroke="#EBE0C8" strokeWidth="1.8" strokeDasharray=".1 4.2" strokeLinecap="round" />;
  if (presenca === 'ausente' && !noLugar) return <path d={d.d} fill="#1B0E11" fillOpacity=".45" stroke="#C9B9A0" strokeOpacity=".75" strokeWidth="1.4" strokeDasharray="5 4" />;
  if (noLugar === 'implante') {
    const r = Math.min(d.meiaLargura, d.meiaProfundidade) * .42;
    return <><path d={d.d} fill={`url(#${p}-metal)`} stroke="#3B444F" strokeWidth="1" /><circle cx={d.x} cy={d.y} r={r} fill="#4A5563" stroke="#E6ECF2" strokeWidth="1.2" /><path d={`M${d.x - r * .6} ${d.y}h${r * 1.2}M${d.x} ${d.y - r * .6}v${r * 1.2}`} stroke="#E6ECF2" strokeWidth="1.5" /></>;
  }
  const [fx, fy] = d.fora, ponte = noLugar === 'ponte', leite = presenca === 'leite';
  return <g transform={leite ? `translate(${d.x} ${d.y}) scale(.74) translate(${-d.x} ${-d.y})` : undefined}>
    <path d={d.d} fill={`url(#${p}-${leite ? 'leite' : 'esmalte'})`} stroke={noLugar === 'removivel' ? '#E48C96' : '#57452F'} strokeWidth={noLugar === 'removivel' ? 3 : .9} />
    {d.cuspides.map((c, i) => <circle key={i} cx={c.x - .8} cy={c.y - 1} r={c.r} fill={`url(#${p}-luz)`} />)}
    {d.sulcos.map(s => <path key={s} d={s} fill="none" stroke="#7B6543" strokeOpacity=".62" strokeWidth="1.15" strokeLinecap="round" />)}
    {ponte && <line x1={d.x + fy * d.meiaLargura * 1.25} y1={d.y - fx * d.meiaLargura * 1.25} x2={d.x - fy * d.meiaLargura * 1.25} y2={d.y + fx * d.meiaLargura * 1.25} stroke="#D9A93C" strokeWidth="3.4" strokeLinecap="round" />}
  </g>;
}

const UmDente = memo(function UmDente({ d, p, marcas: m, escolhido }: { d: DenteDesenhado; p: string; marcas: MarcasDoDente; escolhido: boolean }) {
  const [fx, fy] = d.fora, vazio = m.presenca === 'incluso' || (m.presenca === 'ausente' && !m.noLugar);
  return <g>
    {!vazio && m.presenca !== 'leite' && <path d={d.d} transform="translate(1 2.6)" fill="#12080A" opacity=".5" />}
    <CorpoDoDente d={d} p={p} presenca={m.presenca} noLugar={m.noLugar} />
    {CAMADAS.filter(c => m.feitos.includes(c)).map(c => <SinalDoTrabalho key={c} tipo={c} dente={d} />)}
    {m.situacao && <path d={d.d} {...pintura(p, { situacao: m.situacao, afetada: false, quantos: 1 })} fillOpacity={m.situacao === 'acompanhando' ? 0 : .78} stroke={m.situacao === 'acompanhando' ? COR_DA_SITUACAO.acompanhando : '#2A1417'} strokeWidth={m.situacao === 'acompanhando' ? 3.4 : 1} />}
    {m.planos > 0 && <Bandeira x={d.x - fx * (d.meiaProfundidade + 9)} y={d.y - fy * (d.meiaProfundidade + 9)} />}
    {escolhido && <path d={d.d} className="boca-escolhido" />}
    <text x={d.x + fx * ATE_O_NUMERO} y={d.y + fy * ATE_O_NUMERO} className="boca-numero" data-escolhido={escolhido || undefined}>{d.numero}</text>
  </g>;
});

/**
 * As duas arcadas, vistas por cima. O toque escolhe o dente mais perto. É só desenho para quem usa leitor de tela: a lista de
 * dentes, logo abaixo, faz tudo o que ele faz.
 */
const NENHUM: readonly Aparelho[] = [];
export function Arcadas({ marcas, aparelhos = NENHUM, escolhidos, aoTocar }: { marcas: ReadonlyMap<number, MarcasDoDente>; aparelhos?: readonly Aparelho[]; escolhidos: readonly number[]; aoTocar: (numero: number) => void }) {
  const p = useId().replace(/:/g, '');
  const tocar = (evento: MouseEvent<SVGSVGElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect();
    const numero = denteEm((evento.clientX - caixa.left) / caixa.width * LARGURA_DA_BOCA, (evento.clientY - caixa.top) / caixa.height * ALTURA_DA_BOCA);
    if (numero) aoTocar(numero);
  };
  return <svg className="boca-arcadas" viewBox={`0 0 ${LARGURA_DA_BOCA} ${ALTURA_DA_BOCA}`} aria-hidden="true" onClick={tocar}>
    <Tintas p={p} />
    {(['superior', 'inferior'] as const).map(a => <g key={a}>
      <path d={`${GENGIVAS[a]}Z`} fill={`url(#${p}-fundo-${a})`} />
      <path d={GENGIVAS[a]} fill="none" stroke="#3A1B20" strokeWidth="60" strokeLinecap="round" />
      <path d={GENGIVAS[a]} fill="none" stroke="#74404A" strokeWidth="54" strokeLinecap="round" />
      <path d={GENGIVAS[a]} fill="none" stroke="#8E535C" strokeOpacity=".55" strokeWidth="40" strokeLinecap="round" />
    </g>)}
    <text x={LARGURA_DA_BOCA / 2} y="196" className="boca-arcada-nome">Em cima</text>
    <text x={LARGURA_DA_BOCA / 2} y="386" className="boca-arcada-nome">Embaixo</text>
    <text x="20" y="292" className="boca-lado">Direita</text>
    <text x={LARGURA_DA_BOCA - 20} y="292" className="boca-lado" data-fim="">Esquerda</text>
    {DENTES_DESENHADOS.map(d => <UmDente key={d.numero} d={d} p={p} marcas={marcas.get(d.numero) ?? SEM_MARCAS} escolhido={escolhidos.includes(d.numero)} />)}
    {aparelhos.flatMap(a => (a.arcada === 'ambas' ? ['superior', 'inferior'] as const : [a.arcada]).map(arcada => <TracoDoAparelho key={`${a.id}:${arcada}`} tipo={a.aparelho} arcada={arcada} marcas={marcas} />))}
  </svg>;
}

const MODELO = DENTES_DESENHADOS.find(d => d.numero === 26)!;
/** Um dente pequeno com um sinal só, para a legenda e as fichas. */
export function DenteDeAmostra({ presenca, noLugar, feito, plano, tamanho = 28 }: { presenca?: PresencaDoDente; noLugar?: NoLugarDoDente; feito?: TrabalhoNoDente; plano?: boolean; tamanho?: number }) {
  const p = useId().replace(/:/g, ''), lado = Math.max(MODELO.meiaLargura, MODELO.meiaProfundidade) + 5;
  return <svg viewBox={`${MODELO.x - lado} ${MODELO.y - lado} ${lado * 2} ${lado * 2}`} width={tamanho} height={tamanho} aria-hidden="true" className="enf-amostra">
    <Tintas p={p} /><CorpoDoDente d={MODELO} p={p} presenca={presenca} noLugar={noLugar} />{feito && <SinalDoTrabalho tipo={feito} dente={MODELO} />}
    {plano && <g transform={`translate(${MODELO.x} ${MODELO.y}) scale(1.9)`}><Bandeira x={0} y={0} /></g>}
  </svg>;
}

const VAZIO: ReadonlyMap<number, MarcasDoDente> = new Map();
/** Um pedaço da arcada com o aparelho, para a legenda. */
export function AmostraDoAparelho({ tipo, largura = 38 }: { tipo: TipoDeAparelho; largura?: number }) {
  const p = useId().replace(/:/g, ''), frente = [12, 11, 21, 22].map(numero => DENTES_DESENHADOS.find(d => d.numero === numero)!), y = frente[1].y;
  return <svg viewBox={`${LARGURA_DA_BOCA / 2 - 36} ${y - 26} 72 52`} width={largura} height={Math.round(largura * 28 / 38)} aria-hidden="true" className="enf-amostra">
    <Tintas p={p} />{frente.map(d => <CorpoDoDente key={d.numero} d={d} p={p} />)}<TracoDoAparelho tipo={tipo} arcada="superior" marcas={VAZIO} />
  </svg>;
}
