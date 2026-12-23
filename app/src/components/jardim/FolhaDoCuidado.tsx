import { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { dataCurta, numero, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { FAIXAS } from '@/lib/jardim/pontos';
import { fraseDoRelogio, relogioDoCuidado } from '@/lib/jardim/rega';
import { cuidadosDe, CUIDADOS, idDoFeito, NIVEIS, type CuidadoDaPlanta, type Nivel, type Planta, type RegistroDeFeito, type TipoDeCuidado } from '@/lib/jardim/tipos';
import { useAppStore } from '@/stores/appStore';

const paga = (nivel: Nivel) => { const { plantas, pontos } = FAIXAS[nivel]; return plantas === 1 ? `${pontos} pontos por planta` : `${pontos} pontos no dia para até ${plantas} plantas, e mais ${pontos} a cada outras ${plantas}`; };

const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Um cuidado além da rega: do catálogo (com o nível de trabalho dele) ou criado pela pessoa, que escolhe o nível. */
export function FolhaDoCuidado({ planta, cuidado, aoFechar }: { planta: Planta; cuidado: CuidadoDaPlanta | null; aoFechar: () => void }) {
  const itens = useAppStore(state => state.jardimItens), registros = useAppStore(state => state.jardimRegistros), hoje = dailyDateKey(new Date());
  const [pedir, confirmacao] = useConfirmar(), feitos = registros.filter((item): item is RegistroDeFeito => item.kind === 'feito' && item.paiId === cuidado?.id).sort((a, b) => a.dia < b.dia ? 1 : -1);
  const usados = new Set(cuidadosDe(itens, planta.id).map(item => item.tipo)), livres = CUIDADOS.filter(item => !usados.has(item.id));
  const [tipo, setTipo] = useState<TipoDeCuidado>(cuidado?.tipo ?? livres[0]?.id ?? 'proprio'), [titulo, setTitulo] = useState(cuidado?.tipo === 'proprio' ? cuidado.titulo : ''), [nivelProprio, setNivelProprio] = useState<Nivel>(cuidado?.nivel ?? 'leve');
  const [dias, setDias] = useState(String(cuidado?.cadaDias ?? livres[0]?.cadaDias ?? 30)), [ultima, setUltima] = useState(cuidado?.ultimaVez ?? ''), [erro, setErro] = useState('');
  const doCatalogo = CUIDADOS.find(item => item.id === tipo), nivel = doCatalogo?.nivel ?? nivelProprio, feitoHoje = !!cuidado && registros.some(item => item.id === idDoFeito(cuidado.id, hoje));

  const mudarTipo = (proximo: TipoDeCuidado) => { setTipo(proximo); setDias(String(CUIDADOS.find(item => item.id === proximo)?.cadaDias ?? 30)); };
  const concluir = (acao: () => unknown) => { const falha = tentar(acao); setErro(falha); if (!falha) aoFechar(); };
  const salvar = () => concluir(() => {
    const entrada = { titulo, nivel, cadaDias: numero(dias) ?? 0, ultimaVez: ultima || undefined };
    if (cuidado) useAppStore.getState().updateCuidadoDaPlanta(cuidado.id, entrada); else useAppStore.getState().addCuidadoDaPlanta(planta.id, { ...entrada, tipo });
  });
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu jardim ds-folha jardim-folha">
      <SheetHeader><SheetTitle>{cuidado ? `${cuidado.titulo}, ${planta.nome}` : `Novo cuidado, ${planta.nome}`}</SheetTitle>
        <SheetDescription>{cuidado ? fraseDoRelogio(relogioDoCuidado(cuidado, registros, hoje), hoje, 'Feito') : 'O prazo conta da última vez que você fez.'}</SheetDescription></SheetHeader>
      <form className="liceu-form jardim-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        {!cuidado && <label className="ds-campo"><span>Cuidado</span><Seletor rotulo="Cuidado" value={tipo} onChange={valor => mudarTipo(valor as TipoDeCuidado)} opcoes={[...livres.map(item => ({ valor: item.id, rotulo: item.titulo })), { valor: 'proprio', rotulo: 'Outro' }]} /></label>}
        {tipo === 'proprio' && <label className="ds-campo"><span>Nome do cuidado</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={120} placeholder="Trocar a água do vaso" /></label>}
        {tipo === 'proprio' && <fieldset className="ds-campo"><legend>Quanto trabalho dá</legend>
          <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Quanto trabalho dá">{NIVEIS.map(item => <button key={item.id} type="button" role="radio" aria-checked={nivelProprio === item.id} onClick={() => setNivelProprio(item.id)}>{item.nome}</button>)}</div></fieldset>}
        <p className="liceu-nota">Rende {paga(nivel)}.{doCatalogo?.soNoPrazo ? ' Antes do prazo não soma, porque o excesso faz mal à planta.' : ''}</p>
        <div className="liceu-duas">
          <label className="ds-campo"><span>A cada (dias)</span><input inputMode="numeric" value={dias} onChange={e => setDias(e.target.value)} /></label>
          <label className="ds-campo"><span>Última vez (opcional)</span><CampoDeData rotulo="Última vez" value={ultima} max={hoje} onChange={setUltima} vazio="Não lembro" /></label>
        </div>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {cuidado && !feitoHoje && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => concluir(() => useAppStore.getState().fazerCuidadoDaPlanta(cuidado.id))}><Check size={16} aria-hidden="true" />Fiz hoje</button>}
          {cuidado && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => concluir(() => useAppStore.getState().removerCuidadoDaPlanta(cuidado.id))}><Trash2 size={16} aria-hidden="true" />Tirar</button>}
        </div>
      </form>
      {feitos.length > 0 && <section className="jardim-historico" aria-label="Vezes feitas"><h3>Vezes feitas</h3>
        <ul className="liceu-lista liceu-fios">{feitos.slice(0, 12).map(item => <li key={item.id} className="jardim-linha">
          <div><span>{dataCurta(item.dia)}</span><small>{[item.antes && 'Antes do prazo', item.onde, item.valor && reais(item.valor), item.nota].filter(Boolean).join(' · ')}</small></div>
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Desfazer o de ${dataCurta(item.dia)}`} onClick={() => pedir({
            titulo: 'Desfazer este cuidado?', texto: `${dataCurta(item.dia)} deixa de contar e os pontos daquele dia são refeitos.`, acao: 'Desfazer', aoConfirmar: () => useAppStore.getState().desfazerCuidadoDaPlanta(item.id),
          })}>Desfazer</button>
        </li>)}</ul></section>}
      {confirmacao}
    </SheetContent>
  </Sheet>;
}
