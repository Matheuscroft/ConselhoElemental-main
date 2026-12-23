import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { AndaJunto } from '@/components/arcadia/AndaJunto';
import { EmAndamento } from '@/components/arcadia/EmAndamento';
import { FichaDoItem, Fila, FormDaFila } from '@/components/arcadia/Fila';
import { FormDoLimite, Limites, aoTirarLimite } from '@/components/arcadia/Limites';
import { FichaDoMomento, Momentos } from '@/components/arcadia/Momentos';
import { Registrar } from '@/components/arcadia/Registrar';
import { SemanaDeLazer } from '@/components/arcadia/Semana';
import { comecarCronometro, largarCronometro, useCronometro } from '@/components/arcadia/cronometro';
import type { Abrir, PedidoDeJanela } from '@/components/arcadia/janela';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { Abas } from '@/components/ui/Abas';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Cronometro } from '@/lib/arcadia/cronometro';
import { AREA_LAZER, nomeDaSubarea, type ItemDaFila, type MomentoDeLazer, type SubareaDoLazer } from '@/lib/arcadia/tipos';
import { arcadiaNosCiclos } from '@/stores/app/arcadia';
import { useAppStore } from '@/stores/appStore';
import './arcadia.css';

const ABAS = [{ id: 'inicio', rotulo: 'Início' }, { id: 'fila', rotulo: 'Fila' }, { id: 'momentos', rotulo: 'Momentos' }] as const;

/** Desfazer apaga o momento e devolve o item da fila à situação de antes. */
function avisar(momento: MomentoDeLazer, itemAntes?: ItemDaFila) {
  toast(`${momento.titulo ?? nomeDaSubarea(momento.subarea)}: registrado.`, { action: { label: 'Desfazer', onClick: () => {
    const loja = useAppStore.getState();
    loja.apagarLazer(momento.id);
    if (itemAntes && loja.arcadiaItens.some(item => item.id === itemAntes.id)) loja.guardarNaFila(itemAntes);
  } } });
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

/** Com o cronômetro correndo, o balão que saiu da ilha ocupa o lugar dela. */
function Inicio({ abrir, cronometro, comecar }: { abrir: Abrir; cronometro: Cronometro | null; comecar?: (subarea: SubareaDoLazer, filaId?: string) => void }) {
  return <>
    {cronometro ? <EmAndamento cronometro={cronometro} abrir={abrir} /> : <section className="ds-moldura arcadia-secao arc-inicio" aria-labelledby="arcadia-registrar">
      <h2 id="arcadia-registrar" className="sr-only">Tirei um tempo</h2>
      <Registrar ilha aoComecar={comecar} aoSalvar={avisar} />
      <p className="arcadia-nota arcadia-centro">Foi com alguém? <Link to="/lacos">Registre no Laços</Link>.</p>
    </section>}
    <SemanaDeLazer />
    <AndaJunto />
    <Limites abrir={abrir} />
    <CicloSemanal />
  </>;
}

function tituloDa(pedido: PedidoDeJanela): string {
  if (pedido.tipo === 'confirmar') return pedido.titulo;
  if (pedido.tipo === 'registrar') return 'Registrar momento';
  if (pedido.tipo === 'verItem') return pedido.item.titulo;
  if (pedido.tipo === 'verMomento') return pedido.momento.titulo ?? nomeDaSubarea(pedido.momento.subarea);
  if (pedido.tipo === 'parar') return 'Quanto durou';
  if (pedido.tipo === 'limite') return pedido.teto ? `Limite de ${nomeDaSubarea(pedido.teto.subarea).toLocaleLowerCase('pt-BR')}` : 'Criar limite';
  return pedido.tipo === 'momento' ? 'Editar momento' : pedido.item ? 'Editar item da fila' : 'Guardar na fila';
}

/** O lazer sem objetivo (ADR-025): registrar em dois toques, a fila do que se quer fazer e a semana ao lado do trabalho. */
export function Arcadia() {
  const [busca] = useSearchParams(), navigate = useNavigate();
  const [pedido, setPedido] = useState<PedidoDeJanela | null>(null), fechar = () => setPedido(null), [rasgado, setRasgado] = useState<{ n: number; item: ItemDaFila }>(), cronometro = useCronometro();
  const aba = ABAS.find(item => item.id === busca.get('aba'))?.id ?? 'inicio', irPara = (id: string) => navigate(id === 'inicio' ? '/arcadia' : `/arcadia?aba=${id}`, { replace: true });
  // Um cronômetro por vez.
  const comecar = cronometro ? undefined : (subarea: SubareaDoLazer, filaId?: string) => { comecarCronometro(subarea, filaId); fechar(); if (aba !== 'inicio') irPara('inicio'); scrollTo({ top: 0 }); };
  const guardou = (momento: MomentoDeLazer, itemAntes?: ItemDaFila) => {
    avisar(momento, itemAntes); fechar();
    const agora = useAppStore.getState().arcadiaItens.find(item => item.id === itemAntes?.id);
    if (itemAntes && agora?.kind === 'fila' && agora.situacao === 'feito') setRasgado({ n: (rasgado?.n ?? 0) + 1, item: itemAntes });
  };
  return <AppLayout>
    <div className="elemental-system arcadia">
      <nav className="ds-trilha" aria-label="Navegação da Arcádia"><Link className="ds-elo" to={areaHref('agua', AREA_LAZER)}><ArrowLeft size={16} aria-hidden="true" />Lazer</Link></nav>
      <header className="ds-topo-guia"><h1>Arcádia</h1><p>Lazer, descanso e hobbies, sem meta e sem pressa.</p></header>
      <Abas rotulo="Partes da Arcádia" base="arcadia" ativa={aba} abas={ABAS} aoMudar={irPara} />
      <div role="tabpanel" aria-labelledby={`arcadia-aba-${aba}`} className="arcadia-painel">
        {aba === 'fila' ? <Fila abrir={setPedido} rasgado={rasgado} /> : aba === 'momentos' ? <Momentos abrir={setPedido} /> : <Inicio abrir={setPedido} cronometro={cronometro} comecar={comecar} />}
      </div>
    </div>
    <Dialog open={pedido !== null} onOpenChange={aberta => { if (!aberta) fechar(); }}>
      {pedido && <DialogContent className="elemental-system arcadia arcadia-janela ds-folha">
        <DialogHeader><DialogTitle>{tituloDa(pedido)}</DialogTitle>
          <DialogDescription className={pedido.tipo === 'confirmar' ? undefined : 'sr-only'}>{pedido.tipo === 'confirmar' ? pedido.texto : tituloDa(pedido)}</DialogDescription></DialogHeader>
        {pedido.tipo === 'registrar' ? <Registrar daFila={pedido.item} aoComecar={comecar} aoSalvar={guardou} />
          : pedido.tipo === 'verItem' ? <FichaDoItem item={pedido.item} abrir={setPedido} fechar={fechar} />
          : pedido.tipo === 'verMomento' ? <FichaDoMomento momento={pedido.momento} abrir={setPedido} />
          : pedido.tipo === 'momento' ? <Registrar momento={pedido.momento} aoSalvar={fechar} />
          : pedido.tipo === 'parar' ? <Registrar cronometro={pedido.cronometro} aoSalvar={(momento, itemAntes) => { largarCronometro(); guardou(momento, itemAntes); }} />
          : pedido.tipo === 'limite' ? <FormDoLimite teto={pedido.teto} aoSalvar={fechar} aoTirar={aoTirarLimite(setPedido)} />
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
