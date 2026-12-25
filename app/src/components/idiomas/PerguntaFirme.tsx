import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Folha } from './Folha';
import { Janela } from './pecas';
import { tocarPonto } from '@/lib/audio';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { DIAS_PARA_CONFIRMAR, TRILHAS, paraConfirmar, topicosDe, type Idioma } from '@/lib/idiomas/idiomas';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';
import { useAppStore } from '@/stores/appStore';

const semanasDesde = (desde: string, hoje: string) => Math.max(1, Math.floor((new Date(`${hoje}T12:00:00`).getTime() - new Date(`${desde}T12:00:00`).getTime()) / 604800000));

/** "Continua firme?": tópicos marcados "domino" há um mês ou mais, um por vez e só se a pessoa abrir. Sem cobrança, sem pontos; "Depois" passa ao seguinte. */
export function PerguntaFirme({ idioma }: { idioma: Idioma }) {
  const [aberta, setAberta] = useState(false), [depois, setDepois] = useState<readonly string[]>([]);
  const hoje = dailyDateKey(new Date()), todos = paraConfirmar(idioma, topicosDe(idioma), hoje), lista = todos.filter(item => !depois.includes(item.id)), atual = lista[0];
  const { confirmarFirmeza, marcarTopicos } = useAppStore.getState();
  const fechar = () => { setAberta(false); setDepois([]); };
  if (!todos.length && !aberta) return null;
  return <>
    {todos.length > 0 && <button type="button" className="idi-cartao idi-cartao-elo" onClick={() => setAberta(true)}>
      <span><strong>Continua firme?</strong><small>{todos.length} {todos.length === 1 ? 'tópico dominado' : 'tópicos dominados'} há mais de {DIAS_PARA_CONFIRMAR} dias</small></span><ChevronRight size={20} aria-hidden="true" /></button>}
    <Folha aberta={aberta} aoFechar={fechar} titulo={atual ? 'Continua firme?' : 'Tudo conferido'} descricao={atual ? `${lista.length} para conferir. Não muda pontos.` : 'Você pode fechar.'} mostrarDescricao>
      {atual ? <><div className="idi-firme" key={atual.id}><Janela estado="domino" tamanho={40} /><strong lang={atual.proprio ? undefined : idioma.codigo ?? undefined}>{atual.nome}</strong>
        <small>{rotuloDoNivel(idioma.escala, atual.nivel)} · {TRILHAS.find(item => item.id === atual.trilha)?.nome} · há {semanasDesde(idioma.marcas[atual.id].desde, hoje)} semanas</small>{atual.exemplo && <p className="idi-exemplo" lang={idioma.codigo ?? undefined}>{atual.exemplo}</p>}</div>
        <div className="idi-par"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => marcarTopicos(idioma.id, [atual.id], 'revisar')}>Quero revisar</button>
          <button type="button" className="ds-botao" data-tipo="primario" onClick={() => { tocarPonto('ar', 5); confirmarFirmeza(idioma.id, atual.id); }}>Firme</button></div>
        <button type="button" className="ds-botao idi-centro" data-tipo="fantasma" onClick={() => setDepois(antes => [...antes, atual.id])}>Perguntar depois</button></>
        : <button type="button" className="ds-botao" data-tipo="secundario" onClick={fechar}>Fechar</button>}
    </Folha>
  </>;
}
