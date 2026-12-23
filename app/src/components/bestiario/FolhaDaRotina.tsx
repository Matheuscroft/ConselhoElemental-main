import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { numero, tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { TIPOS_DA_ROTINA, type Bicho, type ItemDaRotina, type TipoDaRotina } from '@/lib/bestiario/tipos';
import { useAppStore } from '@/stores/appStore';

const DIAS = [['Dom', 'domingo'], ['Seg', 'segunda'], ['Ter', 'terça'], ['Qua', 'quarta'], ['Qui', 'quinta'], ['Sex', 'sexta'], ['Sáb', 'sábado']] as const;
export const nomeDosDias = (dias: readonly number[] | undefined) => dias ? dias.map(dia => DIAS[dia][0].toLowerCase()).join(', ') : 'todos os dias';

/** Um item da rotina: o que, quantas vezes por dia e em que dias. O remédio pode ter começo e fim. */
export function FolhaDaRotina({ bicho, item, aoFechar }: { bicho: Bicho; item: ItemDaRotina | null; aoFechar: () => void }) {
  const [tipo, setTipo] = useState<TipoDaRotina>(item?.tipo ?? 'comida'), [titulo, setTitulo] = useState(item && item.titulo !== TIPOS_DA_ROTINA.find(outro => outro.id === item.tipo)?.titulo ? item.titulo : '');
  const [vezes, setVezes] = useState(String(item?.vezes ?? 1)), [dias, setDias] = useState<number[]>(item?.dias ?? []), [comeco, setComeco] = useState(item?.comeco ?? ''), [fim, setFim] = useState(item?.fim ?? ''), [erro, setErro] = useState('');
  const concluir = (acao: () => unknown) => { const falha = tentar(acao); setErro(falha); if (!falha) aoFechar(); };
  const comPrazo = tipo === 'remedio' || !!comeco || !!fim;
  const salvar = () => concluir(() => {
    const entrada = { tipo, titulo, vezes: numero(vezes) ?? 0, dias: dias.length ? dias : undefined, comeco: comeco || undefined, fim: fim || undefined };
    if (item) useAppStore.getState().updateRotinaDoBicho(item.id, entrada); else useAppStore.getState().addRotinaDoBicho(bicho.id, entrada);
  });
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu bestiario ds-folha bestiario-folha">
      <SheetHeader><SheetTitle>{item ? `${item.titulo}, ${bicho.apelido}` : `Novo item, ${bicho.apelido}`}</SheetTitle><SheetDescription>{item ? 'A mudança vale de hoje em diante.' : 'Um cuidado que se repete na rotina do dia.'}</SheetDescription></SheetHeader>
      <form className="liceu-form bestiario-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>O que fazer</span><Seletor rotulo="O que fazer" value={tipo} onChange={valor => setTipo(valor as TipoDaRotina)} opcoes={[...TIPOS_DA_ROTINA.map(outro => ({ valor: outro.id, rotulo: outro.titulo })), { valor: 'proprio', rotulo: 'Outro' }]} /></label>
        <label className="ds-campo"><span>{tipo === 'proprio' ? 'Nome' : 'Nome (opcional)'}</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={120} placeholder={tipo === 'remedio' ? 'O nome do remédio' : tipo === 'proprio' ? 'O que fazer' : TIPOS_DA_ROTINA.find(outro => outro.id === tipo)?.titulo} /></label>
        <label className="ds-campo"><span>Vezes por dia</span><input inputMode="numeric" value={vezes} onChange={e => setVezes(e.target.value)} /></label>
        <fieldset className="ds-campo"><legend>Dias (sem escolher, são todos)</legend>
          <div className="ds-fichas bestiario-dias" role="group" aria-label="Dias da semana">{DIAS.map(([curto, nome], dia) => <button key={nome} type="button" aria-label={nome} aria-pressed={dias.includes(dia)} onClick={() => setDias(dias.includes(dia) ? dias.filter(outro => outro !== dia) : [...dias, dia].sort())}>{curto}</button>)}</div></fieldset>
        {comPrazo && <div className="liceu-duas">
          <label className="ds-campo"><span>Começo (opcional)</span><CampoDeData rotulo="Começo" value={comeco} onChange={setComeco} vazio="Já vale" /></label>
          <label className="ds-campo"><span>Fim (opcional)</span><CampoDeData rotulo="Fim" value={fim} onChange={setFim} vazio="Sem fim" /></label>
        </div>}
        {tipo === 'remedio' && <p className="liceu-nota">Siga a dose e o prazo que o veterinário passou.</p>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {item && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => concluir(() => useAppStore.getState().removerRotinaDoBicho(item.id))}><Trash2 size={16} aria-hidden="true" />Tirar da rotina</button>}
        </div>
      </form>
    </SheetContent>
  </Sheet>;
}
