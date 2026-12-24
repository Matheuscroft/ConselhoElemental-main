/** O quadro de desenhar um sigilo com linha limpa: dedo, caneta ou mouse (ADR-031, fase 4 e item 8). */
import { useRef, useState, type PointerEvent } from 'react';
import { Undo2 } from 'lucide-react';
import { Seletor } from '@/components/ui/Seletor';
import { LADO_DO_SIGILO } from '@/lib/altar/camada';
import { FERRAMENTAS, GUIAS, REPETICOES, alisar, circulo, curva, encaixar, raioEncaixado, repetir, reta, type Ferramenta, type Ponto, type Repeticao } from '@/lib/altar/desenho';
import { DesenhoDoSigilo } from './DesenhoDoSigilo';

type Tracos = number[][];
const AJUDA: Readonly<Record<Ferramenta, string>> = {
  livre: 'Desenhe à vontade. Ao soltar, a linha fica lisa.', reta: 'Arraste de uma ponta à outra.', curva: 'Arraste fazendo a barriga da curva.', circulo: 'Comece no centro e arraste até a borda.',
};

export function QuadroDoSigilo({ tracos, aoMudar }: { tracos: Tracos; aoMudar: (tracos: Tracos) => void }) {
  const [vivo, setVivo] = useState<number[] | null>(null), [ferramenta, setFerramenta] = useState<Ferramenta>('livre'), [repeticao, setRepeticao] = useState<Repeticao>('nao'), [antes, setAntes] = useState<Tracos[]>([]), quadro = useRef<HTMLDivElement>(null);
  const ponto = (evento: PointerEvent): Ponto => { const caixa = quadro.current!.getBoundingClientRect(), dentro = (valor: number, lado: number) => Math.max(0, Math.min(LADO_DO_SIGILO, Math.round(valor / lado * LADO_DO_SIGILO))); return [dentro(evento.clientX - caixa.left, caixa.width), dentro(evento.clientY - caixa.top, caixa.height)]; };
  /** O que o gesto vira. Enquanto a pessoa arrasta, é a prévia; ao soltar, é o que fica. */
  const pronto = (gesto: readonly number[], soltou: boolean): Tracos => {
    if (ferramenta === 'livre') return repetir(soltou ? alisar(gesto) : gesto, repeticao);
    const de = encaixar([gesto[0], gesto[1]], tracos), fim: Ponto = [gesto.at(-2)!, gesto.at(-1)!];
    if (ferramenta === 'circulo') { const raio = raioEncaixado(de, Math.hypot(fim[0] - de[0], fim[1] - de[1])); return raio < 15 ? [] : repetir(circulo(de, raio), repeticao); }
    const ate = encaixar(fim, tracos);
    return Math.hypot(ate[0] - de[0], ate[1] - de[1]) < 15 ? [] : repetir(ferramenta === 'reta' ? reta(de, ate) : curva(gesto, de, ate), repeticao);
  };
  const seguir = (evento: PointerEvent) => {
    if (!vivo) return;
    const [x, y] = ponto(evento);
    if (Math.hypot(x - vivo.at(-2)!, y - vivo.at(-1)!) >= 8) setVivo([...vivo, x, y]);
  };
  const mudar = (novos: Tracos) => { setAntes([...antes, tracos]); aoMudar(novos); };
  const soltar = () => { if (!vivo) return; const novos = pronto(vivo, true); setVivo(null); if (novos.length) mudar([...tracos, ...novos]); };
  // Num sigilo já salvo não há história nesta tela: desfazer tira a última linha.
  const desfazer = () => { if (antes.length) { aoMudar(antes.at(-1)!); setAntes(antes.slice(0, -1)); } else aoMudar(tracos.slice(0, -1)); };
  return <>
    <div className="ds-campo"><span>Linha</span><Seletor forma="trilho" rotulo="Linha" opcoes={FERRAMENTAS.map(item => ({ valor: item.id, rotulo: item.nome }))} value={ferramenta} onChange={valor => setFerramenta(valor as Ferramenta)} /></div>
    <div className="ds-campo"><span>Repetir em volta do centro</span><Seletor rotulo="Repetir em volta do centro" opcoes={REPETICOES.map(item => ({ valor: item.id, rotulo: item.nome }))} value={repeticao} onChange={valor => setRepeticao(valor as Repeticao)} /></div>
    <div ref={quadro} className="altar-quadro" role="img" aria-label={tracos.length ? `Quadro com ${tracos.length} ${tracos.length === 1 ? 'traço' : 'traços'}` : 'Quadro vazio, para desenhar com o dedo ou o mouse'}
      onPointerDown={evento => { if (evento.button || vivo) return; evento.currentTarget.setPointerCapture?.(evento.pointerId); setVivo([...ponto(evento)]); }} onPointerMove={seguir} onPointerUp={soltar} onPointerCancel={() => setVivo(null)}>
      <svg className="altar-guias" viewBox={`0 0 ${LADO_DO_SIGILO} ${LADO_DO_SIGILO}`} aria-hidden="true">{GUIAS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={5} />)}</svg>
      <DesenhoDoSigilo tracos={vivo ? [...tracos, ...pronto(vivo, false)] : tracos} />
    </div>
    <p className="liceu-nota">{AJUDA[ferramenta]}</p>
    <div className="altar-botoes">
      <button type="button" className="ds-botao" data-tipo="fantasma" disabled={!antes.length && !tracos.length} onClick={desfazer}><Undo2 size={16} aria-hidden="true" />Desfazer</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" disabled={!tracos.length} onClick={() => mudar([])}>Limpar</button>
    </div>
  </>;
}
