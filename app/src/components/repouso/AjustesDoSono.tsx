import { useState } from 'react';
import { ChevronDown, CloudMoon, Download, Minus, Moon, Orbit, Plus, Trash2 } from 'lucide-react';
import { AvisosDePush } from '@/components/botica/AvisosDePush';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { baixar } from '@/lib/mare/exportar';
import { paraCsv, paraJson } from '@/lib/repouso/exportar';
import { PASSO_DA_META, duracao, type RegistroDeSono } from '@/lib/repouso/noites';

const FONTES = [
  ['AASM/SRS 2015, adultos', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4434546/'],
  ['AASM 2016, crianças e adolescentes', 'https://pubmed.ncbi.nlm.nih.gov/27250809/'],
  ['National Sleep Foundation 2015, faixa máxima', 'https://pubmed.ncbi.nlm.nih.gov/29073412/'],
] as const;

/** Os ajustes do sono numa folha: a meta, o lembrete, os Ciclos e os dados, um cartão para cada assunto. */
export function AjustesDoSono({ aberta, aoFechar, meta, faixa, idade, aoMudarMeta, lembrete, aoMudarLembrete, sugestao, aoAvisar, noCiclo, aoMudarCiclo, noCicloSonhos, aoMudarCicloSonhos, registros, hoje, aoApagarTudo }: {
  aberta: boolean; aoFechar: () => void;
  meta: number; faixa: { minimo: number; maximo: number; rotulo: string }; idade: number | null; aoMudarMeta: (minutos: number) => void;
  lembrete: string; aoMudarLembrete: (hora: string) => void; sugestao: string; aoAvisar: (texto: string) => void;
  noCiclo: boolean; aoMudarCiclo: () => void; noCicloSonhos: boolean; aoMudarCicloSonhos: () => void; registros: readonly RegistroDeSono[]; hoje: string; aoApagarTudo: () => void;
}) {
  const parte = (meta - faixa.minimo) / Math.max(1, faixa.maximo - faixa.minimo) * 100;
  const [incluirNotas, setIncluirNotas] = useState(false), [incluirSonhos, setIncluirSonhos] = useState(false), [aviso, setAviso] = useState('');
  const exportar = (formato: 'csv' | 'json') => {
    const opcoes = { incluirNotas, incluirSonhos }, nome = `repouso-${hoje}.${formato}`;
    if (formato === 'csv') baixar(nome, paraCsv(registros, opcoes), 'text/csv'); else baixar(nome, paraJson(registros, opcoes), 'application/json');
    setAviso(`Arquivo ${formato.toUpperCase()} baixado no seu aparelho. Guarde-o com cuidado.`);
  };
  return <Sheet open={aberta} onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system repouso repouso-folha">
      <SheetHeader><SheetTitle>Ajustes do sono</SheetTitle><SheetDescription className="sr-only">Meta, lembrete de dormir, Ciclos e seus dados.</SheetDescription></SheetHeader>

      <section className="ajuste" aria-labelledby="ajuste-meta">
        <h3 id="ajuste-meta">Meta por noite</h3>
        <div className="repouso-meta">
          <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Diminuir 15 minutos" disabled={meta <= faixa.minimo} onClick={() => aoMudarMeta(meta - PASSO_DA_META)}><Minus size={20} aria-hidden="true" /></button>
          <output aria-live="polite"><b>{duracao(meta)}</b></output>
          <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Aumentar 15 minutos" disabled={meta >= faixa.maximo} onClick={() => aoMudarMeta(meta + PASSO_DA_META)}><Plus size={20} aria-hidden="true" /></button>
        </div>
        <div className="ajuste-faixa" aria-hidden="true"><span className="repouso-trilho"><i style={{ inlineSize: `${parte}%` }} /></span></div>
        <p className="ajuste-limites"><span>{duracao(faixa.minimo)}</span><span>recomendado {idade === null ? 'para adultos' : faixa.rotulo}</span><span>{duracao(faixa.maximo)}</span></p>
        {idade === null && <p className="ajuste-nota">Para a faixa da sua idade, informe o nascimento no menu do topo.</p>}
        <details className="ajuste-fontes">
          <summary>De onde vem essa faixa?<ChevronDown size={16} aria-hidden="true" /></summary>
          <ul>{FONTES.map(([nome, endereco]) => <li key={endereco}><a href={endereco} target="_blank" rel="noreferrer">{nome}</a></li>)}</ul>
          <p className="ajuste-nota">A meta nova vale para as próximas noites.</p>
        </details>
      </section>

      <section className="ajuste" aria-labelledby="ajuste-lembrete">
        <div className="ajuste-linha">
          <Moon size={20} aria-hidden="true" />
          <div><h3 id="ajuste-lembrete">Lembrete de dormir</h3><p>{lembrete ? `Todos os dias às ${lembrete}` : 'Desligado'}</p></div>
          <button type="button" role="switch" className="ajuste-chave" aria-checked={!!lembrete} aria-labelledby="ajuste-lembrete" onClick={() => aoMudarLembrete(lembrete ? '' : sugestao)}><span /></button>
        </div>
        {lembrete && <>
          <CarrosselDeHora rotulo="Hora de dormir" value={lembrete} onChange={aoMudarLembrete} />
          <AvisosDePush aoAvisar={aoAvisar} explicacao="Ligue as notificações para o aviso chegar com o app fechado."
            semSuporte={<p className="ajuste-nota">Este aparelho ou versão do app ainda não recebe avisos com o app fechado.</p>} />
        </>}
      </section>

      <section className="ajuste" aria-labelledby="ajuste-ciclos">
        <div className="ajuste-linha">
          <Orbit size={20} aria-hidden="true" />
          <div><h3 id="ajuste-ciclos">Contar nos Ciclos</h3><p>{noCiclo ? 'Noite na meta soma pontos de Terra' : 'Registrar funciona, mas sem pontos'}</p></div>
          <button type="button" role="switch" className="ajuste-chave" aria-checked={noCiclo} aria-labelledby="ajuste-ciclos" onClick={aoMudarCiclo}><span /></button>
        </div>
      </section>

      <section className="ajuste" aria-labelledby="ajuste-ciclo-sonhos">
        <div className="ajuste-linha">
          <CloudMoon size={20} aria-hidden="true" />
          <div><h3 id="ajuste-ciclo-sonhos">Contar os sonhos nos Ciclos</h3><p>{noCicloSonhos ? 'Um sonho anotado no dia soma pontos de Água' : 'Anotar funciona, mas sem pontos'}</p></div>
          <button type="button" role="switch" className="ajuste-chave" aria-checked={noCicloSonhos} aria-labelledby="ajuste-ciclo-sonhos" onClick={aoMudarCicloSonhos}><span /></button>
        </div>
      </section>

      {registros.length > 0 && <section className="ajuste" aria-labelledby="ajuste-exportar">
        <div className="ajuste-linha"><Download size={20} aria-hidden="true" /><div><h3 id="ajuste-exportar">Levar meus registros</h3><p>Nada sai do aparelho sem você pedir</p></div></div>
        <div className="ajuste-linha"><span /><p id="ajuste-notas">Incluir as notas</p>
          <button type="button" role="switch" className="ajuste-chave" aria-checked={incluirNotas} aria-labelledby="ajuste-notas" onClick={() => setIncluirNotas(!incluirNotas)}><span /></button></div>
        <div className="ajuste-linha"><span /><p id="ajuste-sonhos">Incluir os sonhos</p>
          <button type="button" role="switch" className="ajuste-chave" aria-checked={incluirSonhos} aria-labelledby="ajuste-sonhos" onClick={() => setIncluirSonhos(!incluirSonhos)}><span /></button></div>
        <div className="repouso-par"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => exportar('csv')}>Planilha (CSV)</button>
          <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => exportar('json')}>JSON</button></div>
        {aviso && <p className="ajuste-nota" role="status">{aviso}</p>}
      </section>}

      {registros.length > 0 && <footer className="ajuste-dados">
        <p>Os registros são seus, e as notas e os sonhos nunca aparecem em aviso.</p>
        <button type="button" className="ds-elo" onClick={aoApagarTudo}><Trash2 size={16} aria-hidden="true" />Apagar todos os registros</button>
      </footer>}
    </SheetContent>
  </Sheet>;
}
