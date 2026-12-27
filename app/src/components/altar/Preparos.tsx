/** Preparos: banho, óleo, sachê, garrafada (ADR-031, seção 14). A receita é da pessoa: o app não receita, não dá dose nem promete cura. */
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { AVISO_DE_BEBER, TIPOS_DE_PREPARO, ingere, passouDoPrazo, preparosDe } from '@/lib/altar/camada';
import { LIMITES, type Preparo, type TipoDePreparo } from '@/lib/altar/tipos';
import { plantasDe } from '@/lib/jardim/tipos';
import { toxicidadeDaPlanta } from '@/lib/jardim/toxicas';
import { useAppStore } from '@/stores/appStore';
import { EscolhaDasPlantas } from './EscolhaDasPlantas';

const loja = useAppStore.getState;

export function Preparos({ hoje }: { hoje: string }) {
  const todos = preparosDe(useAppStore(state => state.altarItens)), ativos = todos.filter(item => !item.guardado), guardados = todos.filter(item => item.guardado), [folha, setFolha] = useState<{ preparo?: Preparo } | null>(null);
  const linha = (item: Preparo) => <li key={item.id}><button type="button" className="altar-pratica" onClick={() => setFolha({ preparo: item })}><strong>{item.nome}</strong>
    <small>{[TIPOS_DE_PREPARO.find(tipo => tipo.id === item.tipo)?.nome, item.paraQue, passouDoPrazo(item, hoje) ? `Passou do prazo em ${dataCurta(item.guardarAte!)}` : item.guardarAte && `Até ${dataCurta(item.guardarAte)}`].filter(Boolean).join(' · ')}</small></button></li>;
  return <section className="ds-moldura" aria-labelledby="altar-preparos">
    <h2 id="altar-preparos" className="ds-titulo-ornado">Preparos</h2>
    {ativos.length > 0 ? <ul className="liceu-lista liceu-fios">{ativos.map(linha)}</ul> : <p className="liceu-nota altar-quieto">Banhos, óleos, sachês e garrafadas que você faz, com a sua receita.</p>}
    {guardados.length > 0 && <details className="altar-grupo"><summary>Acabaram <small>{guardados.length}</small></summary><ul className="liceu-lista liceu-fios">{guardados.map(linha)}</ul></details>}
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha({})}><Plus size={16} aria-hidden="true" />Novo preparo</button></div>
    <nav className="compendio-ligacoes" aria-label="Para ler"><Link className="ds-elo" to="/altar?pocoes=">A história das poções</Link></nav>
    {folha && <FolhaDoPreparo preparo={folha.preparo} hoje={hoje} aoFechar={() => setFolha(null)} />}
  </section>;
}

function FolhaDoPreparo({ preparo, hoje, aoFechar }: { preparo?: Preparo; hoje: string; aoFechar: () => void }) {
  const [pedir, confirmacao] = useConfirmar(), [nome, setNome] = useState(preparo?.nome ?? ''), [tipo, setTipo] = useState<TipoDePreparo>(preparo?.tipo ?? 'banho'), [paraQue, setParaQue] = useState(preparo?.paraQue ?? ''), [ingredientes, setIngredientes] = useState(preparo?.ingredientes ?? '');
  const [plantaIds, setPlantaIds] = useState<string[]>(preparo?.plantaIds ?? []), [feito, setFeito] = useState(preparo?.feito ?? hoje), [guardarAte, setGuardarAte] = useState(preparo?.guardarAte ?? ''), [beber, setBeber] = useState(!!preparo?.beber), [achou, setAchou] = useState(preparo?.achou ?? ''), [erro, setErro] = useState('');
  // A lista do Jardim fala de bichos. Aqui ela só serve para pedir que a pessoa confira antes de beber.
  const naLista = plantasDe(useAppStore(state => state.jardimItens)).filter(planta => { if (!plantaIds.includes(planta.id)) return false; const { toxica, sugestoes } = toxicidadeDaPlanta(planta); return !!toxica || sugestoes.length > 0; }).map(planta => planta.nome);
  const doTipo = !!TIPOS_DE_PREPARO.find(item => item.id === tipo)?.ingere;
  const salvar = () => { const falha = tentar(() => loja().guardarPreparo({ nome, tipo, paraQue, ingredientes, plantaIds, feito, guardarAte: guardarAte || undefined, beber: beber && !doTipo, achou }, preparo?.id)); setErro(falha); if (!falha) aoFechar(); };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{preparo ? preparo.nome : 'Novo preparo'}</SheetTitle><SheetDescription>O app guarda a sua receita. Ele não receita nem indica dose.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} /></label>
        <div className="ds-campo"><span>O que é</span><Seletor rotulo="Tipo do preparo" opcoes={TIPOS_DE_PREPARO.map(item => ({ valor: item.id, rotulo: item.nome }))} value={tipo} onChange={valor => setTipo(valor as TipoDePreparo)} /></div>
        {!doTipo && <label className="altar-marcar"><input type="checkbox" checked={beber} onChange={e => setBeber(e.target.checked)} /><span>É de beber ou de comer</span></label>}
        {ingere({ tipo, beber }) && <p className="liceu-nota altar-aviso" role="note">{AVISO_DE_BEBER}</p>}
        <label className="ds-campo"><span>Para quê (opcional)</span><input value={paraQue} maxLength={LIMITES.nome} onChange={e => setParaQue(e.target.value)} /></label>
        <label className="ds-campo"><span>Ingredientes e modo (opcional)</span><textarea rows={4} maxLength={LIMITES.nota} value={ingredientes} onChange={e => setIngredientes(e.target.value)} /></label>
        <EscolhaDasPlantas valor={plantaIds} aoMudar={setPlantaIds} />
        {ingere({ tipo, beber }) && naLista.length > 0 && <p className="liceu-nota altar-aviso" role="note">{new Intl.ListFormat('pt-BR').format(naLista)}: no Jardim, pelo nome, pode ser planta que faz mal aos bichos. Não beba nem coma antes de confirmar qual é a planta e se ela serve para gente.</p>}
        <div className="liceu-duas">
          <label className="ds-campo"><span>Feito em</span><CampoDeData rotulo="Feito em" required max={hoje} value={feito} onChange={setFeito} /></label>
          <label className="ds-campo"><span>Guardar até</span><CampoDeData rotulo="Guardar até" min={feito} value={guardarAte} onChange={setGuardarAte} vazio="Sem prazo" /></label>
        </div>
        <label className="ds-campo"><span>O que você achou (opcional)</span><textarea rows={2} maxLength={LIMITES.nota} value={achou} onChange={e => setAchou(e.target.value)} /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {preparo && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().arquivarNoAltar(preparo.id, !preparo.guardado); aoFechar(); }}>{preparo.guardado ? 'Trazer de volta' : 'Acabou'}</button>}
          {preparo && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Apagar "${preparo.nome}"?`, texto: 'A receita sai. Não dá para desfazer.', acao: 'Apagar', aoConfirmar: () => { loja().removerDaCamada(preparo.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}
