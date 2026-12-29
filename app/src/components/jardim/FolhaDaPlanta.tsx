import { useMemo, useState } from 'react';
import { Archive, Trash2 } from 'lucide-react';
import { numero, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { plantasDe, TIPOS_DE_PLANTA, type Luz, type Planta, type TipoDePlanta } from '@/lib/jardim/tipos';
import { FORA_DA_LISTA, sugestoesPeloNome, toxicaPorId, TOXICAS } from '@/lib/jardim/toxicas';
import { fotoDaPlanta } from '@/lib/jardim/retratos';
import { useAppStore } from '@/stores/appStore';
import { AvisoDaPlanta } from './AvisoDaPlanta';
import { useDescartarDoJardim } from './Fotos';
import { useEspeciesDaCasa } from './useEspeciesDaCasa';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const LUZES: readonly { id: Luz; nome: string }[] = [{ id: 'sol', nome: 'Sol direto' }, { id: 'meia-sombra', nome: 'Meia-sombra' }, { id: 'sombra', nome: 'Sombra' }];

const DA_LISTA = [...[...TOXICAS].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')).map(item => ({ valor: item.id, rotulo: item.nome, detalhe: item.cientifico })), { valor: FORA_DA_LISTA, rotulo: 'Nenhuma destas, ou não sei' }];

/** Cadastrar ou ajustar uma planta. Só o nome e o ritmo da rega são obrigatórios; o tipo sugere o ritmo. */
export function FolhaDaPlanta({ planta, aoFechar }: { planta: Planta | null; aoFechar: () => void }) {
  const [pedir, confirmacao] = useConfirmar(), descartar = useDescartarDoJardim(), hoje = dailyDateKey(new Date());
  const jardim = useAppStore(state => state.jardimItens), morada = useAppStore(state => state.moradaItens);
  const [nome, setNome] = useState(planta?.nome ?? ''), [tipo, setTipo] = useState<TipoDePlanta | ''>(planta?.tipo ?? ''), [lugar, setLugar] = useState(planta?.lugar ?? ''), [luz, setLuz] = useState<Luz | undefined>(planta?.luz);
  const [dias, setDias] = useState(String(planta?.rega.cadaDias ?? 7)), [mexeu, setMexeu] = useState(!!planta), [ultima, setUltima] = useState(planta?.ultimaRega ?? '');
  const [meses, setMeses] = useState<number[]>(planta?.rega.frio?.meses ?? []), [diasFrio, setDiasFrio] = useState(String(planta?.rega.frio?.cadaDias ?? 14));
  const [lembrar, setLembrar] = useState((planta?.lembrar ?? []).join('\n')), [erro, setErro] = useState('');
  const bichos = useEspeciesDaCasa(), [especie, setEspecie] = useState(planta?.especie ?? ''), toxica = toxicaPorId(especie), sugestoes = especie ? [] : sugestoesPeloNome(nome);
  // Trocar o nome desfaz o "nenhuma destas": a resposta era para o nome antigo.
  const mudarNome = (proximo: string) => { setNome(proximo); if (especie === FORA_DA_LISTA) setEspecie(''); };
  // Os lugares que a pessoa já usa, aqui e na Morada, para não digitar de novo.
  const lugares = useMemo(() => [...new Set([...plantasDe(jardim).map(item => item.lugar), ...morada.map(item => item.kind === 'bem' || item.kind === 'lista' ? item.comodo : undefined)].flatMap(item => item?.trim() || []))].slice(0, 8), [jardim, morada]);

  const mudarTipo = (proximo: TipoDePlanta) => { setTipo(proximo); if (!mexeu) setDias(String(TIPOS_DE_PLANTA.find(item => item.id === proximo)!.regaCadaDias)); };
  const salvar = () => {
    const falha = tentar(() => {
      const entrada = {
        nome, tipo: tipo || undefined, especie: especie || undefined, lugar, luz, lembrar: lembrar.split('\n'), ultimaRega: ultima || undefined,
        rega: { cadaDias: numero(dias) ?? 0, ...(meses.length ? { frio: { cadaDias: numero(diasFrio) ?? 0, meses } } : {}) },
      };
      if (planta) useAppStore.getState().updatePlanta(planta.id, entrada); else useAppStore.getState().addPlanta(entrada);
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu jardim ds-folha jardim-folha">
      <SheetHeader><SheetTitle>{planta ? 'Ajustar a planta' : 'Nova planta'}</SheetTitle><SheetDescription>O nome e o ritmo da rega bastam. O ritmo é um ponto de partida: olhe a terra antes de regar.</SheetDescription></SheetHeader>
      <form className="liceu-form jardim-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} onChange={e => mudarNome(e.target.value)} maxLength={120} placeholder="Jiboia da sala" /></label>
        {bichos.length > 0 && <>
          {sugestoes.length > 0 && <fieldset className="ds-campo"><legend>Pelo nome, pode ser uma que faz mal aos bichos. É esta?</legend>
            <div className="ds-fichas" role="group" aria-label="Qual planta é">{sugestoes.map(item => <button key={item.id} type="button" onClick={() => setEspecie(item.id)}>{item.nome}<small className="jardim-cientifico">{item.cientifico}</small></button>)}
              <button type="button" onClick={() => setEspecie(FORA_DA_LISTA)}>Nenhuma destas</button></div></fieldset>}
          {!sugestoes.length && <label className="ds-campo"><span>Faz mal aos bichos? (opcional)</span><Seletor rotulo="Plantas que fazem mal" value={especie} vazio="Procurar na lista" onChange={setEspecie} opcoes={DA_LISTA} /></label>}
          {toxica && <AvisoDaPlanta toxica={toxica} especies={bichos} />}
          {especie === FORA_DA_LISTA && <p className="liceu-nota">Não temos informação sobre ela. Isso não quer dizer que seja segura.</p>}
        </>}
        <fieldset className="ds-campo"><legend>Com qual ela se parece? (opcional)</legend><div className="est-tipos" role="group" aria-label="Tipo da planta">{TIPOS_DE_PLANTA.map(item => <button key={item.id} type="button" aria-pressed={tipo === item.id} onClick={() => mudarTipo(item.id)}><img src={fotoDaPlanta(item.id)} alt="" width="64" height="64" />{item.nome}</button>)}</div></fieldset>
        <div className="liceu-duas">
          <label className="ds-campo"><span>Regar a cada (dias)</span><input inputMode="numeric" value={dias} onChange={e => { setDias(e.target.value); setMexeu(true); }} /></label>
          <label className="ds-campo"><span>Última rega (opcional)</span><CampoDeData rotulo="Última rega" value={ultima} max={hoje} onChange={setUltima} vazio="Não lembro" /></label>
        </div>
        <fieldset className="ds-campo"><legend>Meses frios (opcional)</legend>
          <div className="ds-fichas ds-fichas--linha jardim-meses" role="group" aria-label="Meses frios">{MESES.map((mes, indice) => <button key={mes} type="button" aria-pressed={meses.includes(indice + 1)}
            onClick={() => setMeses(meses.includes(indice + 1) ? meses.filter(item => item !== indice + 1) : [...meses, indice + 1])}>{mes}</button>)}</div>
          <small>Nos meses escolhidos, a rega segue outro ritmo.</small></fieldset>
        {meses.length > 0 && <label className="ds-campo"><span>No frio, regar a cada (dias)</span><input inputMode="numeric" value={diasFrio} onChange={e => setDiasFrio(e.target.value)} /></label>}
        <label className="ds-campo"><span>Lugar (opcional)</span><input value={lugar} onChange={e => setLugar(e.target.value)} maxLength={60} placeholder="Sala, varanda…" /></label>
        {lugares.length > 0 && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Lugares que você já usa">{lugares.map(item => <button key={item} type="button" aria-pressed={lugar === item} onClick={() => setLugar(lugar === item ? '' : item)}>{item}</button>)}</div>}
        <fieldset className="ds-campo"><legend>Luz (opcional)</legend>
          <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Luz">{LUZES.map(item => <button key={item.id} type="button" aria-pressed={luz === item.id} onClick={() => setLuz(luz === item.id ? undefined : item.id)}>{item.nome}</button>)}</div></fieldset>
        <label className="ds-campo"><span>Para lembrar (opcional)</span><textarea rows={3} value={lembrar} onChange={e => setLembrar(e.target.value)} maxLength={2000} placeholder="Não molhar as folhas" /><small>Uma lembrança por linha.</small></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {planta && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { useAppStore.getState().guardarPlanta(planta.id, true); aoFechar(); }}><Archive size={16} aria-hidden="true" />Guardar</button>}
          {planta && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({
            titulo: `Tirar "${planta.nome}"?`, texto: 'Saem a planta, os cuidados e o diário dela, com as fotos. Não dá para desfazer. Os pontos já ganhos ficam. Para só parar de regar, use Guardar.', acao: 'Tirar a planta',
            aoConfirmar: () => { descartar(useAppStore.getState().removerPlanta(planta.id)); aoFechar(); },
          })}><Trash2 size={16} aria-hidden="true" />Tirar</button>}
        </div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}
