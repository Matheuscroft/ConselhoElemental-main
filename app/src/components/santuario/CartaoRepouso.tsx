import { Link } from 'react-router-dom';
import { ArrowUpRight, BedDouble } from 'lucide-react';
import { Barras } from '@/components/repouso/Barras';
import { Lua } from '@/components/repouso/Lua';
import { abaixoDaMeta, bateuAMeta, chaveDoDia, duracao, horaLocal, noiteDoDia } from '@/lib/repouso/noites';
import { deitada } from '@/lib/repouso/relogio';
import { useAppStore } from '@/stores/appStore';
import type { TamanhoCartao } from '@/lib/santuario/painel';

/**
 * O atalho do Repouso no painel do Santuário. 1×1: a última noite e um toque para registrar; 2×1: soma a semana;
 * 2×2: soma a meta e as noites abaixo dela. Mostra só a duração: a nota fica dentro do módulo.
 */
export function CartaoRepouso({ tamanho }: { tamanho: TamanhoCartao }) {
  const registros = useAppStore(state => state.sleepEntries);
  const hoje = chaveDoDia(new Date());
  const deHoje = noiteDoDia(registros, hoje);
  const ultima = registros.filter(item => item.tipo === 'noite').sort((a, b) => b.dia.localeCompare(a.dia))[0];
  const nome = ultima ? duracao(ultima.minutos) : 'Como dormiu?';
  const vela = deitada();
  const resumo = vela ? `Vela acesa desde ${horaLocal(vela.toISOString())}` : deHoje ? 'Esta noite' : ultima ? 'Toque para registrar hoje' : 'Toque para registrar';
  const semana = abaixoDaMeta(registros, new Date(), 7);

  const cabeca = <header className="sp-cabeca"><BedDouble size={22} className="sp-sigilo" aria-hidden="true" />
    <h3><Link className="sp-esticado" to={deHoje || vela ? '/repouso' : '/repouso?registrar=1'} aria-label={`Repouso: ${nome}. ${resumo}.`}>Repouso</Link></h3>
    {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
  </header>;
  const texto = <div className="sp-treino-texto"><strong>{nome}</strong><small>{resumo}</small></div>;

  const lua = (px: number) => <Lua fracao={deHoje ? deHoje.minutos / (deHoje.metaMinutos ?? useAppStore.getState().metaDoSono(hoje)) : null} cheia={bateuAMeta(deHoje)} tamanho={px} />;
  if (tamanho === '1x1') return <div className="sp-corpo sp-repouso" data-tamanho={tamanho}>{cabeca}
    <span className="sp-canto-baixo sp-repouso-lua">{lua(84)}</span>
    <p className="sp-valor" data-texto={ultima ? undefined : ''}><strong>{nome}</strong><small>{resumo}</small></p></div>;
  if (tamanho === '1x2') return <div className="sp-corpo sp-repouso repouso" data-tamanho={tamanho}>{cabeca}<div className="sp-repouso-resumo">{lua(34)}{texto}</div>
    <Barras registros={registros} dias={7} />
    <p className="sp-treino-mais">Meta {duracao(useAppStore.getState().metaDoSono(hoje))}</p></div>;

  return <div className="sp-corpo sp-repouso repouso" data-tamanho={tamanho}>{cabeca}
    {texto}
    <Barras registros={registros} dias={7} />
    {tamanho === '2x2' && <p className="sp-treino-mais">Meta {duracao(useAppStore.getState().metaDoSono(hoje))} · {semana.noites.length === 0 ? 'nenhuma noite abaixo na semana' : `${semana.noites.length} abaixo na semana, faltaram ${duracao(semana.faltou)}`}</p>}</div>;
}
