import { useState } from 'react';
import { Bell, Download, Orbit, Trash2 } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { AvisosDePush } from '@/components/botica/AvisosDePush';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';
import { baixar, paraCsv, paraJson } from '@/lib/mare/exportar';
import { IA_DISPONIVEL, MENSAGEM_IA_INDISPONIVEL } from '@/lib/mare/reflexao';
import type { RegistroMare } from '@/lib/mare/registros';
import type { AvisoDePush } from '@/lib/push/avisos';
import { HORA_SUGERIDA } from '@/lib/push/mare';

/** Os ajustes da Maré numa folha: o lembrete, os Ciclos, levar os dados, a reflexão e apagar tudo, um cartão para cada assunto. */
export function AjustesDaMare({ aberta, aoFechar, registros, hoje, lembrete, aoMudarLembrete, avisos, aoAvisar, noCiclo, aoMudarCiclo, aoApagarTudo }: {
  aberta: boolean; aoFechar: () => void; registros: readonly RegistroMare[]; hoje: string;
  lembrete: string; aoMudarLembrete: (hora: string) => void; avisos: readonly AvisoDePush[]; aoAvisar: (texto: string) => void; noCiclo: boolean; aoMudarCiclo: () => void; aoApagarTudo: () => void;
}) {
  const [incluirNota, setIncluirNota] = useState(false), [aviso, setAviso] = useState('');
  const exportar = (formato: 'csv' | 'json') => {
    const opcoes = { incluirNota }, base = `mare-${hoje}`;
    if (formato === 'csv') baixar(`${base}.csv`, paraCsv(registros, opcoes), 'text/csv'); else baixar(`${base}.json`, paraJson(registros, opcoes), 'application/json');
    setAviso(`Arquivo ${formato.toUpperCase()} baixado no seu aparelho${incluirNota ? ', com as notas' : ', sem as notas'}. Guarde-o com cuidado.`);
  };
  return <Sheet open={aberta} onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system mare repouso-folha">
      <SheetHeader><SheetTitle>Ajustes da Maré</SheetTitle><SheetDescription className="sr-only">Lembrete, Ciclos, exportar, reflexão e seus dados.</SheetDescription></SheetHeader>
      <section className="ajuste" aria-labelledby="mare-lembrete">
        <div className="ajuste-linha">
          <Bell size={20} aria-hidden="true" />
          <div><h3 id="mare-lembrete">Lembrete diário</h3><p>{lembrete ? `Às ${lembrete}, se você ainda não registrou` : 'Desligado'}</p></div>
          <button type="button" role="switch" className="ajuste-chave" aria-checked={!!lembrete} aria-labelledby="mare-lembrete" onClick={() => aoMudarLembrete(lembrete ? '' : HORA_SUGERIDA)}><span /></button>
        </div>
        {lembrete && <>
          <CarrosselDeHora rotulo="Hora do lembrete" value={lembrete} onChange={aoMudarLembrete} />
          <AvisosDePush sincronizar={false} avisos={avisos} aoAvisar={aoAvisar} explicacao="Ligue as notificações para o aviso chegar com o app fechado. O texto é genérico: seu humor nunca aparece nele."
            semSuporte={<p className="ajuste-nota">A hora fica guardada, mas este aparelho ou versão do app ainda não recebe avisos com o app fechado.</p>} />
        </>}
      </section>
      <section className="ajuste" aria-labelledby="mare-ciclos"><div className="ajuste-linha">
        <Orbit size={20} aria-hidden="true" />
        <div><h3 id="mare-ciclos">Contar nos Ciclos</h3><p>{noCiclo ? 'Entra na rotina e na Harmonia do dia' : 'Registrar soma pontos, mas não conta na Harmonia'}</p></div>
        <button type="button" role="switch" className="ajuste-chave" aria-checked={noCiclo} aria-labelledby="mare-ciclos" onClick={aoMudarCiclo}><span /></button>
      </div></section>
      {registros.length > 0 && <section className="ajuste" aria-labelledby="mare-exportar">
        <div className="ajuste-linha"><Download size={20} aria-hidden="true" />
          <div><h3 id="mare-exportar">Levar meus registros</h3><p>Nada sai do aparelho sem você pedir</p></div></div>
        <div className="ajuste-linha" data-sem-icone=""><span /><p id="mare-notas">Incluir as notas</p>
          <button type="button" role="switch" className="ajuste-chave" aria-checked={incluirNota} aria-labelledby="mare-notas" onClick={() => setIncluirNota(v => !v)}><span /></button></div>
        <div className="mare-par"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => exportar('csv')}>Planilha (CSV)</button>
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => exportar('json')}>JSON</button></div>
        {aviso && <p className="ajuste-nota" role="status">{aviso}</p>}
      </section>}
      {!IA_DISPONIVEL && <section className="ajuste" aria-labelledby="mare-ia"><div className="ajuste-linha">
        <ArcaneIcon name="espelho" size={22} /><div><h3 id="mare-ia">Refletir com IA</h3><p>{MENSAGEM_IA_INDISPONIVEL}</p></div></div></section>}
      {registros.length > 0 && <footer className="ajuste-dados"><p>Os registros são seus, e as notas nunca aparecem em aviso.</p>
        <button type="button" className="ds-elo" onClick={aoApagarTudo}><Trash2 size={16} aria-hidden="true" />Apagar todos os registros</button></footer>}
    </SheetContent>
  </Sheet>;
}
