import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Check, Pencil } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { FerramentaId } from '@/lib/espelho/ferramentas';
import { linhaDaLua } from '@/lib/espelho/lua';
import { linhaDoTempo, noEspelho } from '@/lib/espelho/no-espelho';
import { diasDaManutencao, diasDoCiclo, ofertaDeAjuste, relogioDaManutencao } from '@/lib/espelho/relogio';
import { SUBAREAS_DA_ENFERMARIA, nomeDaSubarea, type Manutencao, type Servico } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { Retrato } from './Retrato';
import { ServicosDaManutencao } from './Servicos';
import '@/components/liceu/carteirinha.css';
import './espelho-vivo.css';

/** A ficha de um cuidado: o relógio em números, a linha das vezes, o que deu certo e as visitas. */
export function FichaDoCuidado({ cuidado, ferramenta, lua, aoFechar, aoFazer, aoIr, aoMostrar, aoAjustar }: {
  cuidado: Manutencao; ferramenta: FerramentaId; lua: boolean; aoFechar: () => void; /** Devolve o erro, ou vazio. */ aoFazer: (dia: string) => string;
  aoIr: (servico?: Servico) => void; aoMostrar: (servico: Servico) => void; aoAjustar: () => void;
}) {
  const habits = useAppStore(state => state.habits), hoje = dailyDateKey(new Date()), doCiclo = diasDoCiclo(habits, cuidado.id), relogio = relogioDaManutencao(cuidado, doCiclo, hoje);
  const vidro = noEspelho(relogio, cuidado.cadaDias), oferta = ofertaDeAjuste(cuidado, relogio), dias = diasDaManutencao(cuidado, doCiclo).reverse(), linha = linhaDoTempo(dias, hoje, relogio.proximo);
  const daLua = cuidado.tipo === 'corte-de-cabelo' ? linhaDaLua(lua, new Date()) : null, fui = cuidado.quem === 'profissional';
  const [outroDia, setOutroDia] = useState<string | null>(null), [datas, setDatas] = useState(false), [erro, setErro] = useState('');
  const registrar = (dia: string) => { const falha = aoFazer(dia); setErro(falha); if (!falha) setOutroDia(null); };
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva espelho ds-folha ev-ficha">
      <DialogHeader className="ev-ficha-topo">
        <Retrato ferramenta={ferramenta} fracao={vidro.feitoHoje ? 0 : vidro.fracao} tamanho="grande" />
        <DialogTitle>{cuidado.titulo}</DialogTitle>
        <DialogDescription>{nomeDaSubarea(cuidado.subarea)} · {fui ? 'com profissional' : 'em casa'}</DialogDescription>
      </DialogHeader>
      <dl className="ev-numeros">
        <div><dd>{relogio.haDias ?? '–'}</dd><dt>{relogio.haDias === 1 ? 'dia desde a última' : 'dias desde a última'}</dt></div>
        <div><dd>{cuidado.cadaDias}</dd><dt>dias de intervalo</dt></div>
        <div><dd>{relogio.mediaReal ?? '–'}</dd><dt>dias, na sua média</dt></div>
      </dl>
      {oferta !== null && <p className="ev-oferta">Você costuma fazer a cada {relogio.mediaReal} dias.{' '}
        <button type="button" className="ds-elo" onClick={() => setErro(tentar(() => useAppStore.getState().updateManutencao(cuidado.id, { titulo: cuidado.titulo, cadaDias: oferta, subarea: cuidado.subarea, quem: cuidado.quem, ultimaVez: cuidado.ultimaVez, tipo: cuidado.tipo })))}>Usar {oferta} dias</button></p>}
      {daLua && <p className="liceu-nota espelho-lua">{daLua}</p>}

      <div className="ev-ficha-acoes">
        <button type="button" className="ds-botao" data-tipo="primario" disabled={vidro.feitoHoje} onClick={() => fui ? aoIr() : registrar(hoje)}><Check size={18} aria-hidden="true" />{vidro.feitoHoje ? 'Feito hoje' : fui ? 'Fui' : 'Fiz hoje'}</button>
        {!fui && <button type="button" className="ds-botao" data-tipo="secundario" aria-expanded={outroDia !== null} onClick={() => setOutroDia(outroDia === null ? hoje : null)}><CalendarDays size={16} aria-hidden="true" />Outro dia</button>}
        <button type="button" className="ds-botao" data-tipo={fui ? 'secundario' : 'fantasma'} onClick={aoAjustar}><Pencil size={16} aria-hidden="true" />Ajustar</button>
      </div>
      {outroDia !== null && <div className="ev-outro-dia">
        <label className="ds-campo"><span>Em que dia você fez?</span><CampoDeData rotulo="Em que dia você fez?" value={outroDia} max={hoje} required onChange={setOutroDia} /></label>
        <button type="button" className="ds-botao" data-tipo="primario" onClick={() => registrar(outroDia)}>Registrar</button>
      </div>}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}

      {fui && <ServicosDaManutencao manutencao={cuidado} aoEditar={aoIr} aoMostrar={aoMostrar} />}
      {dias.length > 0 && <section className="ev-vezes" aria-labelledby="ficha-vezes">
        <h3 id="ficha-vezes">As últimas vezes</h3>
        <div className="ev-tempo" aria-hidden="true">
          <i style={{ insetInlineStart: 0, inlineSize: `${linha.hoje * 100}%` }} />
          {linha.feitos.map(ponto => <b key={ponto.dia} style={{ insetInlineStart: `${ponto.em * 100}%` }} />)}
          {linha.proximo !== null && <b data-proximo="" style={{ insetInlineStart: `${linha.proximo * 100}%` }} />}
        </div>
        <p className="ev-pontas" aria-hidden="true"><span>{dataCurta(linha.feitos[0]?.dia ?? hoje)}</span><span>{relogio.proximo && relogio.proximo > hoje ? `próxima ${dataCurta(relogio.proximo)}` : 'hoje'}</span></p>
        <button type="button" className="ds-elo" aria-expanded={datas} onClick={() => setDatas(!datas)}>{datas ? 'Esconder as datas' : dias.length === 1 ? 'Ver a data' : `Ver as ${Math.min(12, dias.length)} datas`}</button>
        {datas && <ul className="ev-datas">{dias.slice(0, 12).map(dia => <li key={dia}><span>{dataCurta(dia)}</span>
          {doCiclo.includes(dia) ? <button type="button" className="ds-elo" aria-label={`Desfazer ${dataCurta(dia)}`} onClick={() => setErro(tentar(() => useAppStore.getState().desfazerManutencao(cuidado.id, dia)))}>Desfazer</button> : <small>Antes do app</small>}</li>)}</ul>}
      </section>}
      {SUBAREAS_DA_ENFERMARIA.includes(cuidado.subarea) && <p className="liceu-nota ev-centro">Notou um problema de saúde? <Link className="ds-elo" to="/enfermaria">Registrar na Enfermaria<ArrowUpRight size={16} aria-hidden="true" /></Link></p>}
    </DialogContent>
  </Dialog>;
}
