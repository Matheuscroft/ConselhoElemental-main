import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ArrowUpRight, TriangleAlert } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { findBoticaHabit } from '@/stores/app/botica';
import { readBoticaSettings, unidadeDe, verboDe, type DoseDoDia, type EntradaDose } from '@/lib/botica/itens';
import { resumoDaBotica } from '@/lib/botica/resumo';
import type { TamanhoCartao } from '@/lib/santuario/painel';
import { SigiloBotica } from '@/components/botica/SigiloBotica';
import { PilulaIcone } from '@/components/botica/PilulaIcone';
import { NOME_DA_BOTICA } from '@/lib/botica/nome';

const num = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
const rotulo = (dose: DoseDoDia) => `${num(dose.horario.dose)} ${unidadeDe(dose.item.forma, dose.horario.dose)}`;

/** Anel de progresso: o arco acompanha as doses de hoje. O número dentro diz o mesmo; a cor nunca fala sozinha. */
export function Anel({ feitas, total }: { feitas: number; total: number }) {
  const fracao = total ? feitas / total : 0, raio = 26, perimetro = 2 * Math.PI * raio;
  return <span className="sp-anel" aria-hidden="true">
    <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r={raio} className="sp-anel-fundo" />
      <circle cx="32" cy="32" r={raio} className="sp-anel-arco" strokeDasharray={`${perimetro * fracao} ${perimetro}`} transform="rotate(-90 32 32)" /></svg>
    <b>{total ? `${feitas}/${total}` : '–'}</b>
  </span>;
}

/** O cartão da Botica no painel do Santuário. Cada tamanho mostra mais: do número do dia até as doses com botão e os avisos. */
export function CartaoBotica({ tamanho }: { tamanho: TamanhoCartao }) {
  const user = useAppStore(state => state.user), habits = useAppStore(state => state.habits), take = useAppStore(state => state.takeBoticaDose);
  const [erro, setErro] = useState('');
  const resumo = useMemo(() => {
    const settings = readBoticaSettings(user.botica);
    const entradas = new Map<string, readonly EntradaDose[]>(settings.itens.map(item => [item.id, findBoticaHabit(habits, item.id)?.dailyEntries ?? []]));
    return resumoDaBotica(settings, entradas, new Date());
  }, [user.botica, habits]);
  const { doses, tomadas, pendentes, atencao } = resumo;
  const proxima = pendentes[0];
  const situacao = resumo.itens === 0 ? 'Nenhum item' : doses.length === 0 ? 'Nada hoje' : pendentes.length === 0 ? 'Tudo em dia' : `${pendentes.length} ${pendentes.length === 1 ? 'falta' : 'faltam'}`;
  const falado = resumo.itens === 0 ? `${NOME_DA_BOTICA}: nenhum item cadastrado.` : `${NOME_DA_BOTICA}: ${tomadas} de ${doses.length} doses de hoje. ${situacao}.`;
  const marcar = (dose: DoseDoDia) => { try { take(dose.item.id, dose.horario.id, new Date()); setErro(''); } catch { setErro('Não foi possível marcar agora.'); } };

  const cabeca = <header className="sp-cabeca">
    <SigiloBotica size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/botica" aria-label={falado}>{NOME_DA_BOTICA}</Link></h3>
    {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
  </header>;
  const botao = (dose: DoseDoDia) => <button type="button" className="ds-botao sp-marcar" data-tipo="secundario" data-curto="" aria-label={`${verboDe(dose.item.forma).eu}: ${dose.item.nome} das ${dose.horario.hora}`} onClick={() => marcar(dose)}>
    <Check size={16} aria-hidden="true" />{verboDe(dose.item.forma).eu}</button>;
  /** O ícone do próprio item, com a inicial do nome: o mesmo da tela de Elixires. */
  const frasco = (dose: DoseDoDia) => <span className="sp-frasco"><PilulaIcone forma={dose.item.forma} aparencia={dose.item.aparencia} nome={dose.item.nome} tamanho={30} /></span>;
  const linha = (dose: DoseDoDia, comBotao: boolean) => <li key={`${dose.item.id}:${dose.horario.id}`}>
    <time>{dose.horario.hora}</time><span><strong>{dose.item.nome}</strong><small>{rotulo(dose)}</small></span>{comBotao && botao(dose)}</li>;
  const aviso = erro && <p className="sp-erro" role="status">{erro}</p>;

  if (resumo.itens === 0) return <div className="sp-corpo" data-tamanho={tamanho} data-vazio="">{cabeca}
    {tamanho === '1x1' ? <p className="sp-valor" data-texto><strong>Cadastrar</strong><small>o primeiro item</small></p> : <p className="sp-nota">Remédios, suplementos e cuidados, cada um na sua hora. Cadastre o primeiro item.</p>}</div>;

  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}
    <p className="sp-valor"><strong>{doses.length ? `${tomadas}/${doses.length}` : '–'}</strong>
      <small>{proxima ? <><time>{proxima.horario.hora}</time> {proxima.item.nome}</> : situacao}</small></p>{aviso}
    {proxima && <button type="button" className="ds-botao sp-acao" data-tipo="primario" data-icone="" aria-label={`${verboDe(proxima.item.forma).eu}: ${proxima.item.nome} das ${proxima.horario.hora}`} onClick={() => marcar(proxima)}><Check size={22} aria-hidden="true" /></button>}</div>;

  // O anel do dia fica no canto do título; a linha de baixo é toda do texto e do botão.
  if (tamanho === '2x1') return <div className="sp-corpo" data-tamanho={tamanho}>
    <header className="sp-cabeca"><SigiloBotica size={22} className="sp-sigilo" />
      <h3><Link className="sp-esticado" to="/botica" aria-label={falado}>{NOME_DA_BOTICA}</Link></h3><Anel feitas={tomadas} total={doses.length} /></header>
    <div className="sp-linha-larga">
      {/* O horário vai para o rótulo e o nome ganha até duas linhas; o botão fica à direita. */}
      {proxima
        ? <>{frasco(proxima)}<div className="sp-proxima sp-proxima-dose"><small>Próxima dose · <time>{proxima.horario.hora}</time></small>
          <strong>{proxima.item.nome}</strong><small>{rotulo(proxima)}</small></div>{botao(proxima)}</>
        : <div className="sp-proxima"><small>Hoje</small><p className="sp-nota">{situacao}</p></div>}</div>{aviso}</div>;

  // Alto (uma coluna): a próxima dose usa a largura toda, com o nome em até três linhas, e o botão fica no rodapé.
  if (tamanho === '1x2') return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}
    <div className="sp-resumo"><Anel feitas={tomadas} total={doses.length} /><p><strong>{situacao}</strong></p></div>
    {proxima && <div className="sp-proxima sp-proxima-dose"><small>Próxima dose · <time>{proxima.horario.hora}</time></small>
      <strong>{proxima.item.nome}</strong><small>{rotulo(proxima)}</small></div>}
    {pendentes.length > 1 && <p className="sp-nota">+{pendentes.length - 1} mais hoje</p>}
    {atencao.length > 0 && <ul className="sp-avisos" aria-label="Atenção">{atencao.slice(0, 1).map(a =>
      <li key={`${a.itemId}:${a.texto}`}><TriangleAlert size={14} aria-hidden="true" /><span><strong>{a.nome}</strong> · {a.texto}</span></li>)}</ul>}
    {proxima && <span className="sp-botao-rodape">{botao(proxima)}</span>}{aviso}</div>;

  const lista = pendentes.slice(0, 3), grande = tamanho === '2x2';
  return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}
    <div className="sp-resumo"><Anel feitas={tomadas} total={doses.length} />
      <p><strong>{situacao}</strong>{grande && resumo.adesao !== null && <small>{Math.round(resumo.adesao * 100)}% das doses nos últimos 7 dias</small>}</p></div>
    {lista.length > 0 && <ol className="sp-doses">{lista.map(dose => linha(dose, grande))}</ol>}
    {pendentes.length > lista.length && <p className="sp-nota">+{pendentes.length - lista.length} mais hoje</p>}
    {atencao.length > 0 && <ul className="sp-avisos" aria-label="Atenção">{atencao.slice(0, grande ? 2 : 1).map(a =>
      <li key={`${a.itemId}:${a.texto}`}><TriangleAlert size={14} aria-hidden="true" /><span><strong>{a.nome}</strong> · {a.texto}</span></li>)}</ul>}
    {aviso}</div>;
}
