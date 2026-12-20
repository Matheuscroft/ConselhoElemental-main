import { Link } from 'react-router-dom';
import { ArrowUpRight, Briefcase } from 'lucide-react';
import { bancoDeHoras, saldoEmHoras } from '@/lib/oficio/banco';
import { chaveDoDia, dataDaChave, minutosDoDia, previstoDoDia, versaoEm, type Oficio } from '@/lib/oficio/jornada';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { useAppStore } from '@/stores/appStore';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { MiniRelogio } from './miniaturas/Miniaturas';

const horas = (minutos: number) => {
  const h = Math.floor(minutos / 60), m = minutos % 60;
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
};

/** Os dias da semana de `hoje`, de segunda a domingo, como chaves de dia. */
function diasDaSemana(hoje: Date): string[] {
  const base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 12);
  base.setDate(base.getDate() - ((base.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => { const dia = new Date(base); dia.setDate(base.getDate() + i); return chaveDoDia(dia); });
}

/**
 * O atalho do Ofício no painel do Santuário (ADR-008). 1×1: as horas de hoje ou "Entrar"; 2×1 e maiores: a semana, feito contra o previsto.
 * Só lê: bater o ponto e todo o resto ficam na tela do Ofício, onde um toque no cartão chega. No regime flexível não há horário previsto: o cartão convida a entrar.
 */
export function CartaoOficio({ tamanho }: { tamanho: TamanhoCartao }) {
  const oficios = useAppStore(state => state.workJobs), excecoes = useAppStore(state => state.workExceptions), turnos = useAppStore(state => state.workShifts);
  useCalendarioLocal();
  const agora = new Date(), hoje = chaveDoDia(agora);
  const oficio: Oficio | undefined = oficios.find(item => !item.encerramento || item.encerramento >= hoje) ?? oficios[0];
  const banco = oficio ? bancoDeHoras(oficio, excecoes, turnos, hoje, 1) : null;
  const destino = oficio ? `/oficio?id=${oficio.id}` : '/oficio';

  const cabeca = (rotulo: string) => <header className="sp-cabeca"><Briefcase size={22} className="sp-sigilo" aria-hidden="true" />
    <h3><Link className="sp-esticado" to={destino} aria-label={`Ofício: ${rotulo}`}>Ofício</Link></h3>
    {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
  </header>;

  if (!oficio) return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca('Cadastrar')}
    <span className="sp-canto-baixo sp-mini-canto"><MiniRelogio aberto={false} fracao={null} /></span>
    <p className="sp-valor" data-texto><strong>Cadastrar</strong><small>{tamanho === '1x1' ? 'Seu trabalho' : 'Seu trabalho, a jornada e os turnos.'}</small></p></div>;

  const aberto = turnos.find(item => item.oficioId === oficio.id && !item.saida);
  const feitoHoje = minutosDoDia(turnos, oficio.id, hoje);
  const previstoHoje = previstoDoDia(oficio, excecoes, hoje).minutos;
  const semana = diasDaSemana(agora);
  const feitoSemana = semana.reduce((soma, dia) => soma + minutosDoDia(turnos, oficio.id, dia), 0);
  const previstoSemana = semana.reduce((soma, dia) => soma + previstoDoDia(oficio, excecoes, dia).minutos, 0);

  const flexivel = versaoEm(oficio, hoje)?.regime === 'flexivel';
  const situacao = aberto ? 'Em turno' : feitoHoje > 0 ? `${horas(feitoHoje)} hoje` : previstoHoje > 0 ? `Previsto: ${horas(previstoHoje)}` : flexivel ? 'Sem horário fixo' : 'Sem turno hoje';
  const rotulo = `${oficio.profissao.texto}. ${situacao}.`;
  const nomeSemana = previstoSemana > 0 ? `Semana: ${horas(feitoSemana)} de ${horas(previstoSemana)}` : `Semana: ${horas(feitoSemana)}`;

  // O número do dia: o que já foi feito, senão o previsto; sem horário, uma palavra.
  const [valor, contexto] = aberto ? ['Em turno', feitoHoje > 0 ? `${horas(feitoHoje)} hoje` : 'agora'] : feitoHoje > 0 ? [horas(feitoHoje), 'feitas hoje']
    : previstoHoje > 0 ? [horas(previstoHoje), 'previstas hoje'] : flexivel ? ['Livre', 'sem horário fixo'] : ['Folga', 'sem turno hoje'];
  const mini = <MiniRelogio aberto={!!aberto} fracao={previstoHoje > 0 ? feitoHoje / previstoHoje : null} />;
  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho} data-estado={aberto ? 'aberto' : undefined}>{cabeca(rotulo)}
    <span className="sp-canto-baixo sp-mini-canto">{mini}</span>
    <p className="sp-valor"><strong>{valor}</strong><small>{contexto}</small></p></div>;

  return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca(rotulo)}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}><span className="sp-selo-mini">{mini}</span>
      <div className="sp-treino-texto"><strong>{oficio.profissao.texto}</strong><small>{situacao}</small></div></div>
    {previstoSemana > 0 && <progress className="sp-leitura-progresso" aria-label={nomeSemana} max={previstoSemana} value={Math.min(feitoSemana, previstoSemana)} />}
    <p className="sp-treino-mais">{nomeSemana}{banco ? ` · Banco ${saldoEmHoras(banco.saldo)}` : ''}</p>
    {tamanho !== '2x1' && <ul className="sp-oficio-dias" aria-label="Horas por dia desta semana">
      {semana.map(dia => <li key={dia}><span>{dataDaChave(dia).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
        <strong>{horas(minutosDoDia(turnos, oficio.id, dia)) }</strong></li>)}
    </ul>}</div>;
}
