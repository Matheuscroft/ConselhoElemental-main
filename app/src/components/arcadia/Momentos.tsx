import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, TreePalm } from 'lucide-react';
import { lugarDaSubarea, retratoDoLugar } from '@/lib/arcadia/lugares';
import { horas, porMaisNovo } from '@/lib/arcadia/regras';
import { nomeDaSubarea, type MomentoDeLazer, type SubareaDoLazer } from '@/lib/arcadia/tipos';
import { useAppStore } from '@/stores/appStore';
import { Cantos } from './Cantos';
import { Miniatura } from './Miniatura';
import type { Abrir } from './janela';

const POR_VEZ = 30;
const nomeDo = (momento: MomentoDeLazer) => momento.titulo ?? nomeDaSubarea(momento.subarea);
const mesDe = (dia: string) => new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
/** O mês já está no título do grupo. */
const diaCurto = (dia: string) => { const data = new Date(`${dia}T12:00:00`); return `${data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')} ${data.getDate()}`; };
const diaInteiro = (dia: string) => new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Só por ação da pessoa: baixa tudo do módulo num arquivo. */
function exportar() {
  const { arcadiaItens, arcadiaRegistros } = useAppStore.getState();
  const url = URL.createObjectURL(new Blob([JSON.stringify({ itens: arcadiaItens, momentos: arcadiaRegistros }, null, 2)], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: 'arcadia.json' }).click();
  URL.revokeObjectURL(url);
}

/** A ficha de um momento, como um postal do lugar. */
export function FichaDoMomento({ momento, abrir }: { momento: MomentoDeLazer; abrir: Abrir }) {
  const canto = lugarDaSubarea(momento.subarea);
  return <div className="arcadia-form">
    <figure className="arc-postal"><img src={retratoDoLugar(canto.id)} alt="" width={480} height={480} /><figcaption>{[momento.titulo && nomeDaSubarea(momento.subarea), momento.minutos && horas(momento.minutos)].filter(Boolean).join(' · ') || canto.cena}</figcaption></figure>
    <p className="arcadia-centro arc-quando">{diaInteiro(momento.dia)}</p>
    {momento.nota && <p className="arcadia-texto arc-nota">{momento.nota}</p>}
    <div className="arcadia-duas">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({ tipo: 'momento', momento })}>Editar</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => abrir({
        tipo: 'confirmar', titulo: `Apagar “${nomeDo(momento)}”?`, rotulo: 'Apagar', texto: 'Se era o único momento da semana, o ciclo dela volta a ficar em aberto.',
        aoConfirmar: () => useAppStore.getState().apagarLazer(momento.id),
      })}>Apagar</button>
    </div>
  </div>;
}

/** Os momentos, do mais novo ao mais antigo, separados por mês. Um toque abre o postal. */
export function Momentos({ abrir }: { abrir: Abrir }) {
  const registros = useAppStore(state => state.arcadiaRegistros), itens = useAppStore(state => state.arcadiaItens);
  const [quantos, setQuantos] = useState(POR_VEZ), [pedido, setPedido] = useState<SubareaDoLazer>();
  const tidos = new Set(registros.map(momento => momento.subarea)), filtro = pedido && tidos.has(pedido) ? pedido : undefined;
  const lista = porMaisNovo(registros).filter(momento => !filtro || momento.subarea === filtro), meses: { mes: string; dele: MomentoDeLazer[] }[] = [];
  for (const momento of lista.slice(0, quantos)) { const mes = mesDe(momento.dia), ultimo = meses[meses.length - 1]; if (ultimo?.mes === mes) ultimo.dele.push(momento); else meses.push({ mes, dele: [momento] }); }
  const apagarTudo = () => abrir({
    tipo: 'confirmar', titulo: 'Apagar tudo da Arcádia?', rotulo: 'Apagar tudo', texto: 'A fila e os momentos saem de todos os seus aparelhos. Não dá para desfazer.',
    aoConfirmar: () => useAppStore.getState().apagarTudoDaArcadia(),
  });
  return <>
    {registros.length === 0 ? <div className="ds-convite">
      <span className="ds-convite-medalhao" aria-hidden="true"><TreePalm /></span>
      <p>Os seus momentos de lazer aparecem aqui. Registre o primeiro no Início.</p>
      <Link className="ds-botao" data-tipo="primario" to="/arcadia">Registrar um momento</Link>
    </div> : <>
      {tidos.size > 1 && <Cantos rotulo="Ver só um tipo" escolhido={filtro} so={tidos} aoEscolher={subarea => { setPedido(filtro === subarea ? undefined : subarea); setQuantos(POR_VEZ); }} />}
      {meses.map(({ mes, dele }) => <section key={mes} className="ds-moldura arcadia-secao">
        <h2 className="ds-titulo-ornado">{mes}</h2>
        <ol className="arcadia-lista">{dele.map(momento => <li key={momento.id}>
          <button type="button" className="arc-linha" onClick={() => abrir({ tipo: 'verMomento', momento })}><Miniatura subarea={momento.subarea} />
            <span><strong>{nomeDo(momento)}</strong><small>{[diaCurto(momento.dia), momento.titulo && nomeDaSubarea(momento.subarea), momento.minutos && horas(momento.minutos)].filter(Boolean).join(' · ')}</small>
              {momento.nota && <small className="arc-trecho">{momento.nota}</small>}</span><ChevronRight size={18} aria-hidden="true" /></button>
        </li>)}</ol>
      </section>)}
      {lista.length > quantos && <button type="button" className="ds-botao arcadia-principal" data-tipo="secundario" onClick={() => setQuantos(quantos + POR_VEZ)}>Ver mais</button>}
    </>}
    {(registros.length > 0 || itens.length > 0) && <div className="arcadia-rodape">
      <button type="button" className="ds-elo" onClick={exportar}>Exportar em JSON</button>
      <button type="button" className="ds-elo" onClick={apagarTudo}>Apagar tudo da Arcádia</button>
    </div>}
  </>;
}
