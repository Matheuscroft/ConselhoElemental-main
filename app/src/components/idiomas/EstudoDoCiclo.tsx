import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, ChevronDown, PencilLine } from 'lucide-react';
import type { Habit } from '@/types';
import { Bandeira } from './Bandeira';
import { ContarEstudo, resumoDoEstudo } from './ContarEstudo';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { completionDay } from '@/lib/cycles/completion-day';
import { proximoTopico } from '@/lib/idiomas/torre';
import { useMapas } from '@/lib/idiomas/useMapas';
import { sequenciaDe } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';
import '@/pages/repouso.css';
import '@/pages/idiomas.css';

/** Em Ciclos, o ciclo de estudo mostra o idioma da vez e o próximo tópico, deixa trocar e, depois da sessão, pergunta o que foi estudado. */
export function EstudoDoCiclo({ habit, date }: { habit: Habit; date: Date }) {
  const idiomas = useAppStore(state => state.idiomas), [erro, setErro] = useState(''), [contando, setContando] = useState(false);
  const idioma = idiomas.find(item => item.id === habit.sourceRefId), sessao = habit.completions.find(item => completionDay(item).toDateString() === date.toDateString()), estudado = idiomas.find(item => item.id === sessao?.estudo?.idiomaId);
  const pronto = useMapas([(estudado ?? idioma)?.codigo ?? null]), proximo = pronto && idioma && !sessao ? proximoTopico(idioma) : null, resumo = pronto && estudado ? resumoDoEstudo(estudado, sessao?.estudo) : '';
  const trocar = (id: string) => { try { useAppStore.getState().trocarIdiomaDaVez(id); setErro(''); } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); } };

  return <div className="idiomas idiomas-ciclo">
    {sessao && estudado && <div className="idi-feito"><Bandeira codigo={estudado.codigo} bandeira={estudado.bandeira} nome={estudado.nome} /><span><strong>{estudado.nome}</strong>{resumo && <small>{resumo}</small>}</span>
      <button type="button" className="ds-elo" onClick={() => setContando(true)}>{resumo ? <><PencilLine size={16} aria-hidden="true" />Corrigir</> : 'O que estudou?'}</button></div>}
    <div className="idi-troca"><DropdownMenu>
      <DropdownMenuTrigger className="idi-escolhe" aria-label={`${sessao ? 'Próximo estudo' : 'Idioma'}: ${idioma?.nome ?? 'escolher'}. Trocar`}>
        {idioma && !sessao && <Bandeira codigo={idioma.codigo} bandeira={idioma.bandeira} nome={idioma.nome} />}<span>{sessao && <small>Próximo estudo</small>}<strong>{idioma?.nome ?? 'Escolha um idioma'}</strong>{proximo && <small>{proximo.nome}</small>}</span><ChevronDown size={18} aria-hidden="true" /></DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="idi-menu"><DropdownMenuRadioGroup value={idioma?.id ?? ''} onValueChange={trocar}>
        {[...sequenciaDe(idiomas), ...idiomas.filter(item => item.ciclo == null)].map(item => <DropdownMenuRadioItem key={item.id} value={item.id}><Bandeira codigo={item.codigo} bandeira={item.bandeira} nome={item.nome} /><span>{item.nome}</span>{item.id === idioma?.id && <Check size={16} aria-hidden="true" />}</DropdownMenuRadioItem>)}
      </DropdownMenuRadioGroup></DropdownMenuContent></DropdownMenu>
      <Link className="ds-elo" to={idioma ? `/idiomas/${idioma.id}` : '/idiomas'}>Torre<ArrowUpRight size={16} aria-hidden="true" /></Link></div>
    {erro && <p className="idi-erro" role="alert">{erro}</p>}
    {sessao?.estudo && estudado && <ContarEstudo aberta={contando} aoFechar={() => setContando(false)} sessao={sessao} idioma={estudado} date={date} />}
  </div>;
}
