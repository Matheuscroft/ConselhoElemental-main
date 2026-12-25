import { useContext, useEffect, useState, type ReactNode } from 'react';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { urlDoTrabalho } from '@/lib/atelie/foto';
import { sorteioDe } from '@/lib/atelie/galeria';
import { tipoDe, type GrupoDeArte, type Midia, type Obra } from '@/lib/atelie/tipos';

type Sorteio = () => number;
const entre = (sorteio: Sorteio, de: number, ate: number) => de + (ate - de) * sorteio();
const n = (valor: number) => Math.round(valor * 10) / 10;

/** Uma pauta que ondula, com notas em alturas diferentes. */
function Musica({ sorteio }: { sorteio: Sorteio }) {
  const onda = entre(sorteio, -14, 14), topo = entre(sorteio, 48, 66), y = (x: number) => topo + Math.sin((x / 120) * Math.PI) * onda;
  return <>
    <g className="obra-traco">{[0, 1, 2, 3, 4].map(i => <path key={i} d={`M0 ${n(topo + i * 7)}Q60 ${n(topo + i * 7 + onda * 2)} 120 ${n(topo + i * 7)}`} />)}</g>
    <g className="obra-claro">{[0, 1, 2, 3, 4].map(i => {
      const x = 16 + i * 21, altura = n(y(x) + Math.floor(entre(sorteio, 0, 8)) * 3.5), haste = altura > topo + 14 ? -22 : 22;
      return <g key={i}><ellipse cx={x} cy={altura} rx="4.6" ry="3.4" transform={`rotate(-18 ${x} ${altura})`} /><path className="obra-haste" d={`M${haste < 0 ? x + 4 : x - 4} ${altura}v${haste}`} /></g>;
    })}</g>
  </>;
}
/** O palco entre as cortinas, com o facho de luz. */
function Cenicas({ sorteio }: { sorteio: Sorteio }) {
  const x = n(entre(sorteio, 48, 72)), largo = n(entre(sorteio, 20, 30));
  return <>
    <path className="obra-luz" d={`M${x} 0L${x - largo} 122H${x + largo}Z`} /><ellipse className="obra-claro" cx={x} cy="122" rx={largo} ry="6" opacity=".7" />
    <path className="obra-fundo" d="M0 0H34Q38 70 14 128L0 132ZM120 0H86Q82 70 106 128L120 132Z" />
    <path className="obra-traco" d="M10 2Q14 70 5 126M22 2Q26 66 11 124M110 2Q106 70 115 126M98 2Q94 66 109 124" />
    <path className="obra-fundo" d="M0 0H120V12Q105 24 90 12Q75 24 60 12Q45 24 30 12Q15 24 0 12Z" />
  </>;
}
/** Uma paisagem de manchas: o astro e três colinas. */
function Visuais({ sorteio }: { sorteio: Sorteio }) {
  const colina = (y: number) => { const a = n(y + entre(sorteio, -16, 16)), b = n(y + entre(sorteio, -16, 16)); return `M0 ${a}C40 ${n(a - entre(sorteio, 4, 26))} 78 ${n(b + entre(sorteio, 2, 22))} 120 ${b}V150H0Z`; };
  return <>
    <circle className="obra-claro" cx={n(entre(sorteio, 28, 92))} cy={n(entre(sorteio, 30, 52))} r={n(entre(sorteio, 10, 18))} />
    <path className="obra-luz" d={colina(80)} /><path className="obra-fundo" d={colina(100)} opacity=".75" /><path className="obra-fundo" d={colina(122)} />
  </>;
}
/** O diafragma da câmera. */
function Imagem({ sorteio }: { sorteio: Sorteio }) {
  const giro = n(entre(sorteio, 0, 60)), abertura = n(entre(sorteio, 9, 18));
  return <g transform={`rotate(${giro} 60 72)`}>
    <circle className="obra-fundo" cx="60" cy="72" r="42" /><circle className="obra-traco" cx="60" cy="72" r="42" />
    {[0, 60, 120, 180, 240, 300].map(angulo => <path key={angulo} className="obra-traco" d={`M${60 + abertura} 72L${n(60 + abertura * .5 + 21)} ${n(72 + 36.4)}`} transform={`rotate(${angulo} 60 72)`} />)}
    <circle className="obra-claro" cx="60" cy="72" r={n(abertura * .86)} />
  </g>;
}
/** A página escrita, com a primeira letra do título em destaque. */
function Escrita({ sorteio, titulo }: { sorteio: Sorteio; titulo: string }) {
  return <>
    <path className="obra-luz" d="M20 18H100V134H20Z" />
    <text className="obra-letra" x="28" y="56">{[...titulo.trim()][0]?.toLocaleUpperCase('pt-BR')}</text>
    <path className="obra-traco" d={[34, 42, 50].map(y => `M62 ${y}H${n(entre(sorteio, 78, 92))}`).join('') + [66, 76, 86, 96, 106, 116].map(y => `M28 ${y}H${n(entre(sorteio, 58, 92))}`).join('')} />
  </>;
}
const DESENHO: Record<GrupoDeArte, (props: { sorteio: Sorteio; titulo: string }) => ReactNode> = { musica: Musica, cenicas: Cenicas, visuais: Visuais, imagem: Imagem, escrita: Escrita };

/** A foto do trabalho, por um endereço temporário. Sem conta ou sem internet, fica a capa desenhada. */
function useFoto(foto: Midia | undefined): string | null {
  const conta = useContext(AccountConnectionContext), [aberta, setAberta] = useState<{ ref: string; url: string } | null>(null), ref = foto?.ref;
  useEffect(() => {
    if (!conta || !ref) return;
    let vivo = true;
    conta.account().then(({ client }) => urlDoTrabalho(client as unknown as ClienteDeArquivos, ref)).then(url => { if (vivo && url) setAberta({ ref, url }); }).catch(() => {});
    return () => { vivo = false; };
  }, [conta, ref]);
  return aberta && aberta.ref === ref ? aberta.url : null;
}

/** O quadro da obra: a foto mais nova do trabalho ou uma capa desenhada, sempre a mesma para a mesma obra. Só enfeite: o título fica ao lado. */
export function CapaDaObra({ obra, tipo, foto }: { obra: Obra; tipo: string; foto?: Midia }) {
  const url = useFoto(foto), [falhou, setFalhou] = useState<string | null>(null), sorteio = sorteioDe(obra.id), cor = Math.floor(sorteio() * 6), Desenho = DESENHO[tipoDe(tipo).grupo];
  return <span className="obra-quadro" data-situacao={obra.situacao} aria-hidden="true">
    {url && url !== falhou ? <img src={url} alt="" loading="lazy" draggable={false} onError={() => setFalhou(url)} />
      : <svg viewBox="0 0 120 150" preserveAspectRatio="xMidYMid slice" focusable="false" data-cor={cor}><path className="obra-papel" d="M0 0H120V150H0Z" /><Desenho sorteio={sorteio} titulo={obra.titulo} /></svg>}
  </span>;
}
