import { useState } from 'react';
import { toast } from 'sonner';
import { numero, tentar } from '@/components/liceu/comum';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { contarPasseioNoTreino } from '@/lib/bestiario/passeio';
import type { LinhaDaRotina } from '@/lib/bestiario/rotina';
import type { Bicho } from '@/lib/bestiario/tipos';

/** O passeio que conta como caminhada no Treinos: quem foi e por quantos minutos. */
export function FolhaDoPasseio({ linhas, aoFechar }: { linhas: readonly (LinhaDaRotina & { bicho: Bicho })[]; aoFechar: () => void }) {
  const [foram, setForam] = useState<string[]>(() => linhas.map(linha => linha.item.id)), [minutos, setMinutos] = useState('30'), [erro, setErro] = useState('');
  const contar = () => {
    const falha = tentar(() => { const pontos = contarPasseioNoTreino(foram, numero(minutos) ?? 0); toast.success(`Passeio no Treinos: ${pontos} pontos em Terra.`); });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu bestiario ds-folha bestiario-folha">
      <SheetHeader><SheetTitle>Contar no Treinos</SheetTitle><SheetDescription>O passeio entra como caminhada e vale 10 pontos em Terra, com um ou com vários bichos.</SheetDescription></SheetHeader>
      <form className="liceu-form bestiario-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); contar(); }}>
        {linhas.length > 1 && <fieldset className="ds-campo"><legend>Quem passeou</legend>
          <div className="ds-fichas" role="group" aria-label="Quem passeou">{linhas.map(({ item, bicho }) => <button key={item.id} type="button" aria-pressed={foram.includes(item.id)} onClick={() => setForam(foram.includes(item.id) ? foram.filter(id => id !== item.id) : [...foram, item.id])}>{bicho.apelido}</button>)}</div></fieldset>}
        <label className="ds-campo"><span>Quantos minutos</span><input inputMode="numeric" value={minutos} onChange={evento => setMinutos(evento.target.value)} /></label>
        <p className="liceu-nota">Aqui o passeio fica resolvido. A rotina rende à parte, com ao menos outro item marcado em "Fiz".</p>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Contar no Treinos</button></div>
      </form>
    </SheetContent>
  </Sheet>;
}
