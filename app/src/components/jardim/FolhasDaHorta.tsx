/** As folhas da Horta (ADR-029): o plantio e a colheita. Nenhuma paga pontos. */
import { useState } from 'react';
import { toast } from 'sonner';
import { PrazoOuData } from '@/components/caldeirao/EmCasa';
import { numero, tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { NOTA_DO_DIARIO_MAX } from '@/lib/jardim/diario';
import { rendimentoDoAno } from '@/lib/jardim/horta';
import type { Planta } from '@/lib/jardim/tipos';
import { useAppStore } from '@/stores/appStore';

const loja = useAppStore.getState;
export type ModoDoPlantio = 'novo' | 'plantar' | 'ajustar';
const TITULO: Record<ModoDoPlantio, string> = { novo: 'Novo canteiro', plantar: 'Plantar no canteiro', ajustar: 'Ajustar o plantio' };

/** Um canteiro novo, um plantio novo num canteiro que já existe, ou a correção do plantio de agora. */
export function FolhaDoPlantio({ modo, planta, aoFechar }: { modo: ModoDoPlantio; planta: Planta | null; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), atual = modo === 'ajustar' ? planta?.plantio : undefined;
  const [nome, setNome] = useState(''), [lugar, setLugar] = useState(''), [dias, setDias] = useState('1');
  const [cultura, setCultura] = useState(atual?.cultura ?? ''), [pes, setPes] = useState(atual?.pes ? String(atual.pes) : ''), [plantadoEm, setPlantadoEm] = useState(atual?.plantadoEm ?? hoje), [colherEm, setColherEm] = useState(atual?.colherEm ?? ''), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => {
      if (!cultura.trim()) throw new Error('Diga o que está plantado.');
      const plantio = { cultura, pes: numero(pes), plantadoEm, colherEm: colherEm || undefined };
      if (modo === 'novo') loja().addPlanta({ nome: nome.trim() || (cultura.trim() && `Canteiro de ${cultura.trim().toLocaleLowerCase('pt-BR')}`), tipo: 'horta', lugar, rega: { cadaDias: numero(dias) ?? 0 }, plantio });
      else if (modo === 'plantar') loja().plantarNoCanteiro(planta!.id, plantio);
      else loja().ajustarPlantio(planta!.id, plantio);
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu jardim ds-folha jardim-folha">
      <SheetHeader><SheetTitle>{TITULO[modo]}</SheetTitle><SheetDescription>{modo === 'plantar' && planta?.plantio ? `O plantio de ${planta.plantio.cultura.toLocaleLowerCase('pt-BR')} acaba hoje e fica no histórico.` : 'Basta dizer o que plantou e quando. A previsão de colheita é sua: a embalagem da semente costuma trazer.'}</SheetDescription></SheetHeader>
      <form className="liceu-form jardim-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <div className="liceu-duas">
          <label className="ds-campo"><span>O que plantou</span><input value={cultura} maxLength={60} placeholder="Alface" onChange={e => setCultura(e.target.value)} /></label>
          <label className="ds-campo"><span>Quantos pés (opcional)</span><input inputMode="numeric" value={pes} placeholder="20" onChange={e => setPes(e.target.value)} /></label>
        </div>
        <div className="liceu-duas">
          <label className="ds-campo"><span>Plantado em</span><CampoDeData rotulo="Plantado em" required max={hoje} value={plantadoEm} onChange={setPlantadoEm} /></label>
          <label className="ds-campo"><span>Colher em (opcional)</span><CampoDeData rotulo="Colher em" min={plantadoEm} value={colherEm} vazio="Não sei" onChange={setColherEm} /></label>
        </div>
        {modo === 'novo' && <>
          <div className="liceu-duas">
            <label className="ds-campo"><span>Nome do canteiro (opcional)</span><input value={nome} maxLength={120} placeholder="Canteiro da cerca" onChange={e => setNome(e.target.value)} /></label>
            <label className="ds-campo"><span>Regar a cada (dias)</span><input inputMode="numeric" value={dias} onChange={e => setDias(e.target.value)} /></label>
          </div>
          <label className="ds-campo"><span>Lugar (opcional)</span><input value={lugar} maxLength={60} placeholder="Quintal, varanda…" onChange={e => setLugar(e.target.value)} /></label>
        </>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">{modo === 'ajustar' ? 'Salvar' : 'Plantar'}</button></div>
      </form>
    </SheetContent>
  </Sheet>;
}

/** Quanto colheu. Com um prazo, a mesma colheita já vai para "Em casa", no Caldeirão. */
export function FolhaDaColheita({ planta, aoFechar }: { planta: Planta; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), cultura = planta.plantio?.cultura ?? planta.nome;
  // A unidade que a pessoa já usa para esta cultura neste ano, para não digitar de novo.
  const [unidade, setUnidade] = useState(() => rendimentoDoAno(loja().jardimRegistros, hoje.slice(0, 4)).find(item => item.cultura === cultura)?.totais[0]?.unidade ?? '');
  const [quantidade, setQuantidade] = useState(''), [dia, setDia] = useState(hoje), [nota, setNota] = useState(''), [validade, setValidade] = useState(''), [erro, setErro] = useState('');
  const salvar = () => {
    let registro = '';
    const falha = tentar(() => { registro = loja().colher(planta.id, { dia, quantidade: numero(quantidade), unidade, nota }).id; });
    setErro(falha);
    if (falha) return;
    // A colheita já está guardada: se o Caldeirão recusar, só este passo fica para o Diário.
    const semCasa = validade ? tentar(() => loja().guardarColheita(registro, { nome: cultura, validade, quantidade: numero(quantidade), unidade })) : '';
    if (semCasa) toast.error(`A colheita foi anotada, mas não entrou no Caldeirão: ${semCasa}`);
    else toast(validade ? `${cultura}: colheita anotada e guardada em casa.` : `${cultura}: colheita anotada.`);
    aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu jardim ds-folha jardim-folha">
      <SheetHeader><SheetTitle>Colher {cultura.toLocaleLowerCase('pt-BR')}</SheetTitle><SheetDescription>Pode colher várias vezes do mesmo canteiro. Sem quantidade, conta só a vez.</SheetDescription></SheetHeader>
      <form className="liceu-form jardim-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <div className="liceu-duas">
          <label className="ds-campo"><span>Quanto (opcional)</span><input inputMode="decimal" value={quantidade} placeholder="3" onChange={e => setQuantidade(e.target.value)} /></label>
          <label className="ds-campo"><span>Unidade (opcional)</span><input value={unidade} maxLength={20} placeholder="maços" onChange={e => setUnidade(e.target.value)} /></label>
        </div>
        <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" required min={planta.plantio?.plantadoEm} max={hoje} value={dia} onChange={setDia} /></label>
        <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={2} value={nota} maxLength={NOTA_DO_DIARIO_MAX} placeholder="As folhas de fora primeiro" onChange={e => setNota(e.target.value)} /></label>
        <div className="ds-campo"><span>Guardar no Caldeirão, para usar em até (opcional)</span><PrazoOuData rotulo="Usar em até" valor={validade} aoEscolher={novo => setValidade(novo === validade ? '' : novo)} /></div>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Anotar a colheita</button></div>
      </form>
    </SheetContent>
  </Sheet>;
}
