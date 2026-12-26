import { useId, useState } from 'react';
import { ArrowLeft, ChevronRight, CloudMoon, Minus, Moon, Plus, Sun } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { DIAS_PARA_TRAS, LIMITES, QUALIDADES, chaveDoDia, dataDaChave, diasAntes, duracao, horaLocal, periodo, type RegistroDeSono as Registro, type TipoDeSono } from '@/lib/repouso/noites';
import { RelogioDaNoite } from '@/components/repouso/RelogioDaNoite';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';
import { minutoDoDia, ritmo } from '@/lib/repouso/relogio';
import { useAppStore } from '@/stores/appStore';

const numero = (texto: string): number | null => texto.trim() === '' ? null : Number(texto);
const nomeDoDia = (chave: string, hoje: string) => chave === hoje ? 'Hoje' : dataDaChave(chave).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
/** Na ficha do dia: Hoje, Ontem, depois o dia da semana curto e o número. */
const fichaDoDia = (chave: string, hoje: string, ontem: string) => chave === hoje ? ['Hoje', ''] : chave === ontem ? ['Ontem', '']
  : [dataDaChave(chave).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), String(dataDaChave(chave).getDate())];

/** Um número pequeno com menos e mais. Vazio quer dizer "não informado"; o menos no zero volta a vazio. */
function Passos({ rotulo, valor, passo, maximo, unidade, aoMudar }: { rotulo: string; valor: string; passo: number; maximo: number; unidade: string; aoMudar: (valor: string) => void }) {
  const atual = numero(valor);
  const mudar = (sinal: 1 | -1) => {
    if (atual === null) { if (sinal > 0) aoMudar('0'); return; }
    const proximo = atual + sinal * passo;
    aoMudar(proximo < 0 ? '' : String(Math.min(maximo, proximo)));
  };
  return <div className="repouso-passos" role="group" aria-label={rotulo}>
    <span>{rotulo}</span>
    <div>
      <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label={`Menos ${passo} em ${rotulo.toLowerCase()}`} onClick={() => mudar(-1)} disabled={atual === null}><Minus size={18} aria-hidden="true" /></button>
      <output aria-live="polite">{atual === null ? <><span aria-hidden="true">–</span><span className="sr-only">não informado</span></> : <><b>{atual}</b> <small>{unidade}</small></>}</output>
      <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label={`Mais ${passo} em ${rotulo.toLowerCase()}`} onClick={() => mudar(1)} disabled={atual !== null && atual >= maximo}><Plus size={18} aria-hidden="true" /></button>
    </div>
  </div>;
}

/** O registro da noite ou do cochilo: dormi e acordei; o resto é opcional. */
export function RegistroDeSono({ tipo, dia: diaInicial, editando, inicial, aoFechar, aoVerSonhos }: { tipo: TipoDeSono; dia: string; editando?: Registro; inicial?: { dormiu: string; acordou: string }; aoFechar: (dia?: string) => void; /** Leva à aba Sonhos: quem vem do Santuário cai aqui, sem ver as abas. */ aoVerSonhos?: () => void }) {
  const id = useId();
  const hoje = chaveDoDia(new Date()), ontem = chaveDoDia(diasAntes(new Date(), 1));
  const dias = Array.from({ length: DIAS_PARA_TRAS + 1 }, (_, i) => chaveDoDia(diasAntes(new Date(), i)));
  const [dia, setDia] = useState(editando?.dia ?? (dias.includes(diaInicial) ? diaInicial : hoje));
  const [dormiu, setDormiu] = useState(inicial?.dormiu ?? (editando ? horaLocal(editando.inicio) : ''));
  const [acordou, setAcordou] = useState(inicial?.acordou ?? (editando ? horaLocal(editando.fim) : ''));
  const [qualidade, setQualidade] = useState<number | null>(editando?.qualidade ?? null);
  const [latencia, setLatencia] = useState(editando?.latenciaMinutos?.toString() ?? '');
  const [despertares, setDespertares] = useState(editando?.despertares?.toString() ?? '');
  const [nota, setNota] = useState(editando?.nota ?? '');
  const [erro, setErro] = useState('');
  // Os horários de costume, para registrar uma noite normal com um toque.
  const [costume] = useState(() => editando || inicial || tipo !== 'noite' ? null
    : ritmo(useAppStore.getState().sleepEntries.filter(item => item.tipo === 'noite').sort((a, b) => b.dia.localeCompare(a.dia)).slice(0, 14)));
  const ehNoite = tipo === 'noite';

  const quando = periodo(dia, dormiu, acordou);
  const total = quando ? Math.round((quando.fim.getTime() - quando.inicio.getTime()) / 60_000) - (numero(latencia) ?? 0) : null;
  const meta = editando ? editando.metaMinutos : useAppStore.getState().metaDoSono(dia);

  const salvar = (evento: React.FormEvent) => {
    evento.preventDefault();
    const entrada = { tipo, dia, dormiu, acordou, qualidade, latenciaMinutos: numero(latencia), despertares: numero(despertares), nota };
    try {
      if (editando) useAppStore.getState().updateSono(editando.id, entrada); else useAppStore.getState().addSono(entrada);
      aoFechar(dia);
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  };

  return <form className="repouso-registro" onSubmit={salvar} noValidate>
    <nav className="ds-trilha" aria-label="Navegação do registro"><button type="button" className="ds-elo" onClick={() => aoFechar()}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>
      {aoVerSonhos && <button type="button" className="ds-elo" onClick={aoVerSonhos}><CloudMoon size={16} aria-hidden="true" />Anotar um sonho</button>}</nav>
    <header className="ds-topo-guia"><h1>{editando ? (ehNoite ? 'Corrigir a noite' : 'Corrigir o cochilo') : (ehNoite ? 'Registrar a noite' : 'Registrar um cochilo')}</h1></header>
    {!ehNoite && <p className="repouso-dica">O cochilo fica guardado à parte e não soma para a meta da noite.</p>}

    {inicial && !ehNoite && <p className="repouso-dica" role="note">A noite de hoje já está registrada, então esta vela fica como cochilo.</p>}
    {costume && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { setDormiu(costume.dorme); setAcordou(costume.acorda); }}><ArcaneIcon name="costumeDaNoite" size={20} />Meu costume: {costume.dorme} às {costume.acorda}</button>}
    <RelogioDaNoite semHoras inicio={quando ? minutoDoDia(quando.inicio) : null} fim={quando ? minutoDoDia(quando.fim) : null} minutos={total !== null && total > 0 ? total : 0} meta={ehNoite ? meta ?? null : null}
      rotulo={ehNoite ? 'Horários da noite' : 'Horários do cochilo'} legenda="" costume={ehNoite ? costume : { dorme: '14:00', acorda: '14:30' }}
      aoAjustar={(dorme, acorda) => { setDormiu(dorme); setAcordou(acorda); setErro(''); }} />
    <p className="repouso-resumo" role="status">{total !== null && total > 0
      // O relógio já mostra a duração e a meta: aqui só o aviso da véspera fica à vista; o resto é para o leitor de tela.
      ? <><span className="sr-only">{duracao(total)} de sono{ehNoite && meta ? `, meta ${duracao(meta)}` : ''}. </span>{quando?.naVespera && 'Começou na véspera'}</>
      : ''}</p>
    <div className="repouso-horas repouso-horas-principais">
      <div className="repouso-hora"><span><Moon size={16} aria-hidden="true" />Dormi às</span>
        <CarrosselDeHora rotulo="Dormi às" value={dormiu} onChange={valor => { setDormiu(valor); setErro(''); }} /></div>
      <div className="repouso-hora"><span><Sun size={16} aria-hidden="true" />Acordei às</span>
        <CarrosselDeHora rotulo="Acordei às" value={acordou} onChange={valor => { setAcordou(valor); setErro(''); }} /></div>
    </div>
    <fieldset className="repouso-dias" disabled={!!editando}><legend>Dia em que acordou</legend>
      <div>{(dias.includes(dia) ? dias : [dia, ...dias]).map(chave => {
        const [nome, numeroDoDia] = fichaDoDia(chave, hoje, ontem);
        return <button key={chave} type="button" aria-pressed={dia === chave} aria-label={nomeDoDia(chave, hoje)} onClick={() => setDia(chave)}>
          <span aria-hidden="true">{nome}</span>{numeroDoDia && <b aria-hidden="true">{numeroDoDia}</b>}</button>;
      })}</div>
    </fieldset>

    <fieldset className="repouso-qualidade"><legend>Como foi? <span>(opcional)</span></legend>
      <div>{QUALIDADES.map((nome, i) => <button key={nome} type="button" aria-pressed={qualidade === i + 1} onClick={() => setQualidade(qualidade === i + 1 ? null : i + 1)}>{nome}</button>)}</div>
    </fieldset>

    <details className="ds-grupo repouso-detalhes" open={!!(editando && (editando.latenciaMinutos !== null || editando.despertares !== null || editando.nota))}>
      <summary>Mais detalhes<small>opcional</small><ChevronRight aria-hidden="true" /></summary>
      <div className="repouso-horas">
        <Passos rotulo="Até pegar no sono" valor={latencia} passo={5} maximo={LIMITES.latencia} unidade="min" aoMudar={setLatencia} />
        <Passos rotulo="Vezes que acordou" valor={despertares} passo={1} maximo={LIMITES.despertares} unidade="" aoMudar={setDespertares} />
      </div>
      <label className="ds-campo" htmlFor={`${id}-nota`}><span>Nota</span><textarea id={`${id}-nota`} rows={3} maxLength={LIMITES.nota} value={nota} onChange={event => setNota(event.target.value)} /></label>
    </details>

    {erro && <p className="repouso-erro" role="alert">{erro}</p>}
    <div className="ds-pe-fixo"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button></div>
  </form>;
}
