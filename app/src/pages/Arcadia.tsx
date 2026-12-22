import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, TreePalm } from 'lucide-react';
import { toast } from 'sonner';
import { Fila, FormDaFila } from '@/components/arcadia/Fila';
import { ICONES, Registrar } from '@/components/arcadia/Registrar';
import { SemanaDeLazer } from '@/components/arcadia/Semana';
import type { Abrir, PedidoDeJanela } from '@/components/arcadia/janela';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { Abas } from '@/components/ui/Abas';
import { dataCurta } from '@/components/ui/CampoDeData';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { horas, porMaisNovo } from '@/lib/arcadia/regras';
import { AREA_LAZER, nomeDaSubarea, type ItemDaFila, type MomentoDeLazer } from '@/lib/arcadia/tipos';
import { arcadiaNosCiclos } from '@/stores/app/arcadia';
import { useAppStore } from '@/stores/appStore';
import './arcadia.css';

const ABAS = [{ id: 'inicio', rotulo: 'Início' }, { id: 'fila', rotulo: 'Fila' }, { id: 'momentos', rotulo: 'Momentos' }] as const;
const POR_VEZ = 30;

/** Desfazer apaga o momento e devolve o item da fila à situação de antes. */
function avisar(momento: MomentoDeLazer, itemAntes?: ItemDaFila) {
  toast(`${momento.titulo ?? nomeDaSubarea(momento.subarea)}: registrado.`, { action: { label: 'Desfazer', onClick: () => {
    const loja = useAppStore.getState();
    loja.apagarLazer(momento.id);
    if (itemAntes && loja.arcadiaItens.some(item => item.id === itemAntes.id)) loja.guardarNaFila(itemAntes);
  } } });
}

/** Só por ação da pessoa: baixa tudo do módulo num arquivo. */
function exportar() {
  const { arcadiaItens, arcadiaRegistros } = useAppStore.getState();
  const url = URL.createObjectURL(new Blob([JSON.stringify({ itens: arcadiaItens, momentos: arcadiaRegistros }, null, 2)], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: 'arcadia.json' }).click();
  URL.revokeObjectURL(url);
}

/** Opcional, e o único caminho dos pontos do módulo. */
function CicloSemanal() {
  const noCiclo = useAppStore(state => Boolean(arcadiaNosCiclos(state.habits)));
  return <section className="ds-moldura arcadia-secao">
    <h2 className="ds-titulo-ornado">Tirar um tempo pra mim</h2>
    <p className="arcadia-nota">{noCiclo ? 'Está nos seus Ciclos. O primeiro momento registrado na semana o conclui.'
      : 'Um ciclo semanal em Água, opcional: o primeiro momento de lazer da semana o conclui. Outros na mesma semana não somam, e a duração não muda nada.'}</p>
    <button type="button" className="ds-botao arcadia-principal" data-tipo="secundario" onClick={() => {
      const loja = useAppStore.getState();
      if (noCiclo) loja.tirarArcadiaDosCiclos(); else loja.colocarArcadiaNosCiclos();
    }}>{noCiclo ? 'Tirar dos Ciclos' : 'Colocar nos Ciclos'}</button>
  </section>;
}

function Inicio() {
  // Depois de guardar, o formulário volta limpo.
  const [vez, setVez] = useState(0);
  return <>
    <section className="ds-moldura arcadia-secao" aria-labelledby="arcadia-registrar">
      <h2 id="arcadia-registrar" className="ds-titulo-ornado">Tirei um tempo</h2>
      <Registrar key={vez} aoSalvar={(momento, itemAntes) => { avisar(momento, itemAntes); setVez(vez + 1); }} />
      <p className="arcadia-nota arcadia-centro">Foi com alguém? <Link to="/lacos">Registre no Laços</Link>.</p>
    </section>
    <SemanaDeLazer />
    <CicloSemanal />
  </>;
}

function Momentos({ abrir }: { abrir: Abrir }) {
  const registros = useAppStore(state => state.arcadiaRegistros), itens = useAppStore(state => state.arcadiaItens);
  const [quantos, setQuantos] = useState(POR_VEZ);
  const lista = porMaisNovo(registros);
  const apagarTudo = () => abrir({
    tipo: 'confirmar', titulo: 'Apagar tudo da Arcádia?', rotulo: 'Apagar tudo', texto: 'A fila e os momentos saem de todos os seus aparelhos. Não dá para desfazer.',
    aoConfirmar: () => useAppStore.getState().apagarTudoDaArcadia(),
  });
  return <>
    {lista.length === 0 ? <div className="ds-convite">
      <span className="ds-convite-medalhao" aria-hidden="true"><TreePalm /></span>
      <p>Os seus momentos de lazer aparecem aqui. Registre o primeiro no Início.</p>
      <Link className="ds-botao" data-tipo="primario" to="/arcadia">Registrar um momento</Link>
    </div> : <section className="ds-moldura arcadia-secao">
      <h2 className="ds-titulo-ornado">Momentos</h2>
      <ol className="arcadia-lista">{lista.slice(0, quantos).map(momento => {
        const Icone = ICONES[momento.subarea] ?? TreePalm, nome = momento.titulo ?? nomeDaSubarea(momento.subarea);
        return <li key={momento.id} className="arcadia-item">
          <p className="arcadia-momento"><Icone size={20} aria-hidden="true" /><span><strong>{nome}</strong>
            <small>{[dataCurta(momento.dia), momento.titulo && nomeDaSubarea(momento.subarea), momento.minutos && horas(momento.minutos)].filter(Boolean).join(' · ')}</small>
            {momento.nota && <small className="arcadia-texto">{momento.nota}</small>}</span></p>
          <div className="arcadia-acoes">
            <button type="button" className="ds-elo" aria-label={`Editar: ${nome}, ${dataCurta(momento.dia)}`} onClick={() => abrir({ tipo: 'momento', momento })}>Editar</button>
            <button type="button" className="ds-elo" aria-label={`Apagar: ${nome}, ${dataCurta(momento.dia)}`} onClick={() => abrir({
              tipo: 'confirmar', titulo: `Apagar “${nome}”?`, rotulo: 'Apagar', texto: 'Se era o único momento da semana, o ciclo dela volta a ficar em aberto.',
              aoConfirmar: () => useAppStore.getState().apagarLazer(momento.id),
            })}>Apagar</button>
          </div>
        </li>;
      })}</ol>
      {lista.length > quantos && <button type="button" className="ds-botao arcadia-principal" data-tipo="secundario" onClick={() => setQuantos(quantos + POR_VEZ)}>Ver mais</button>}
    </section>}
    {(registros.length > 0 || itens.length > 0) && <div className="arcadia-rodape">
      <button type="button" className="ds-elo" onClick={exportar}>Exportar em JSON</button>
      <button type="button" className="ds-elo" onClick={apagarTudo}>Apagar tudo da Arcádia</button>
    </div>}
  </>;
}

function tituloDa(pedido: PedidoDeJanela): string {
  if (pedido.tipo === 'confirmar') return pedido.titulo;
  if (pedido.tipo === 'registrar') return 'Registrar momento';
  return pedido.tipo === 'momento' ? 'Editar momento' : pedido.item ? 'Editar item da fila' : 'Guardar na fila';
}

/** O lazer sem objetivo (ADR-025): registrar em dois toques, a fila do que se quer fazer e a semana ao lado do trabalho. */
export function Arcadia() {
  const [busca] = useSearchParams(), navigate = useNavigate();
  const [pedido, setPedido] = useState<PedidoDeJanela | null>(null), fechar = () => setPedido(null);
  const aba = ABAS.find(item => item.id === busca.get('aba'))?.id ?? 'inicio';
  return <AppLayout>
    <div className="elemental-system arcadia">
      <nav className="ds-trilha" aria-label="Navegação da Arcádia"><Link className="ds-elo" to={areaHref('agua', AREA_LAZER)}><ArrowLeft size={16} aria-hidden="true" />Lazer</Link></nav>
      <header className="ds-topo-guia"><h1>Arcádia</h1><p>Lazer, descanso e hobbies, sem meta e sem pressa.</p></header>
      <Abas rotulo="Partes da Arcádia" base="arcadia" ativa={aba} abas={ABAS} aoMudar={id => navigate(id === 'inicio' ? '/arcadia' : `/arcadia?aba=${id}`, { replace: true })} />
      <div role="tabpanel" aria-labelledby={`arcadia-aba-${aba}`} className="arcadia-painel">
        {aba === 'fila' ? <Fila abrir={setPedido} /> : aba === 'momentos' ? <Momentos abrir={setPedido} /> : <Inicio />}
      </div>
    </div>
    <Dialog open={pedido !== null} onOpenChange={aberta => { if (!aberta) fechar(); }}>
      {pedido && <DialogContent className="elemental-system arcadia arcadia-janela ds-folha">
        <DialogHeader><DialogTitle>{tituloDa(pedido)}</DialogTitle>
          <DialogDescription className={pedido.tipo === 'confirmar' ? undefined : 'sr-only'}>{pedido.tipo === 'confirmar' ? pedido.texto : tituloDa(pedido)}</DialogDescription></DialogHeader>
        {pedido.tipo === 'registrar' ? <Registrar daFila={pedido.item} aoSalvar={(momento, itemAntes) => { avisar(momento, itemAntes); fechar(); }} />
          : pedido.tipo === 'momento' ? <Registrar momento={pedido.momento} aoSalvar={fechar} />
          : pedido.tipo === 'fila' ? <FormDaFila item={pedido.item} aoSalvar={fechar} />
          : <div className="arcadia-duas">
            <button type="button" className="ds-botao" data-tipo="secundario" onClick={fechar}>Manter</button>
            <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { fechar(); pedido.aoConfirmar(); }}>{pedido.rotulo}</button>
          </div>}
      </DialogContent>}
    </Dialog>
  </AppLayout>;
}

export default Arcadia;
