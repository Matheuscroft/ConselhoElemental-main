import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import type { HabitCompletion } from '@/types';
import { Folha } from './Folha';
import { EscolhaDoEstado, Fichas, Janela } from './pecas';
import { tempoDeEstudo } from './tempo';
import { topicoDaVez } from './estudar';
import { tocarSelo } from '@/lib/audio';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { FONTES, HABILIDADES, estadoDe, topicosDe, type EstadoDoTopico, type EstudoDaSessao, type Fonte, type Habilidade, type Idioma } from '@/lib/idiomas/idiomas';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';
import { useMapas } from '@/lib/idiomas/useMapas';
import { useAppStore } from '@/stores/appStore';

const SUGESTOES = 3, ACHADOS = 12;
const semAcento = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Tópico, habilidades e fonte numa linha; vazio quando a pessoa não contou nada. */
export const resumoDoEstudo = (idioma: Idioma, estudo: EstudoDaSessao | undefined) => !estudo ? '' : [topicosDe(idioma).find(item => item.id === estudo.topicoId)?.nome,
  HABILIDADES.filter(item => estudo.habilidades?.includes(item.id)).map(item => item.nome).join(', '), FONTES.find(item => item.id === estudo.fonte)?.nome].filter(Boolean).join(' · ');

/** "O que você estudou?": tópico, habilidades e fonte da sessão feita, por toque e tudo opcional. Nada aqui muda os pontos. */
export function ContarEstudo({ aberta, aoFechar, ...resto }: { aberta: boolean; aoFechar: () => void; sessao: HabitCompletion; idioma: Idioma; date: Date }) {
  return <Folha aberta={aberta} aoFechar={aoFechar} titulo="O que você estudou?" descricao={`${resto.idioma.nome}, ${tempoDeEstudo(resto.sessao.timeSpentMinutes)}. Tudo opcional.`} mostrarDescricao>
    <Formulario {...resto} aoFechar={aoFechar} />
  </Folha>;
}

function Formulario({ sessao, idioma, date, aoFechar }: { sessao: HabitCompletion; idioma: Idioma; date: Date; aoFechar: () => void }) {
  useMapas([idioma.codigo]);
  const salvo = sessao.estudo!, topicos = topicosDe(idioma), aVista = topicos.filter(item => !item.oculto || item.id === salvo.topicoId);
  const existe = (id: string | null | undefined) => id && topicos.some(item => item.id === id) ? id : '';
  const [topicoId, setTopicoId] = useState(() => existe(salvo.topicoId) || existe(topicoDaVez(idioma.id, dailyDateKey(date))));
  const [estado, setEstado] = useState<EstadoDoTopico>(() => estadoDe(idioma, topicoId));
  const [habilidades, setHabilidades] = useState<readonly Habilidade[]>(salvo.habilidades ?? []), [fonte, setFonte] = useState<Fonte | ''>(salvo.fonte ?? '');
  const [procurando, setProcurando] = useState(false), [busca, setBusca] = useState(''), [erro, setErro] = useState('');
  // As sugestões não mudam de lugar enquanto a folha está aberta: o escolhido, depois o que está em estudo e o que pede revisão.
  const [primeiro] = useState(topicoId);
  const sugeridos = useMemo(() => {
    const peso = (id: string) => id === primeiro ? 0 : estadoDe(idioma, id) === 'estudando' ? 1 : 2;
    return aVista.filter(item => item.id === primeiro || ['estudando', 'revisar'].includes(estadoDe(idioma, item.id))).sort((a, b) => peso(a.id) - peso(b.id)).slice(0, SUGESTOES);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primeiro, idioma.id, topicos.length]);
  const escolhido = aVista.find(item => item.id === topicoId), fichas = escolhido && !sugeridos.includes(escolhido) && !sugeridos.some(item => item.id === escolhido.id) ? [escolhido, ...sugeridos] : sugeridos;
  const achados = procurando ? aVista.filter(item => !busca.trim() || semAcento(`${item.nome} ${item.resumo}`).includes(semAcento(busca.trim()))).slice(0, ACHADOS) : [];
  const escolher = (id: string) => { const novo = id === topicoId ? '' : id; setTopicoId(novo); setEstado(estadoDe(idioma, novo)); };
  const vazio = !topicoId && !habilidades.length && !fonte, tinha = !!(salvo.topicoId || salvo.habilidades?.length || salvo.fonte);

  return <form className="idi-form" onSubmit={evento => {
    evento.preventDefault();
    try {
      const loja = useAppStore.getState();
      loja.registrarEstudo(date, { topicoId: topicoId || undefined, habilidades, fonte: fonte || undefined });
      if (topicoId && estado !== estadoDe(idioma, topicoId)) loja.marcarTopicos(idioma.id, [topicoId], estado);
      tocarSelo(); toast('Estudo guardado.'); aoFechar();
    } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
  }}>
    {aVista.length > 0 && <section><h3>Tópico</h3>
      <Fichas rotulo="Tópico" unica itens={fichas.map(item => ({ id: item.id, nome: item.nome }))} ligadas={topicoId ? [topicoId] : []} aoTocar={escolher}>
        <button type="button" aria-expanded={procurando} onClick={() => setProcurando(v => !v)}>{fichas.length ? 'Outro…' : 'Escolher…'}</button></Fichas>
      {procurando && <div className="idi-procura">
        <label className="idi-busca"><Search size={18} aria-hidden="true" /><input type="search" placeholder="Procurar um tópico" aria-label="Procurar um tópico" value={busca} onChange={evento => setBusca(evento.target.value)} /></label>
        <ul className="idi-lista">{achados.map(item => <li key={item.id}><button type="button" onClick={() => { if (item.id !== topicoId) escolher(item.id); setProcurando(false); setBusca(''); }}>
          <Janela estado={estadoDe(idioma, item.id)} /><span><strong lang={idioma.codigo ?? undefined}>{item.nome}</strong><small>{rotuloDoNivel(idioma.escala, item.nivel)}</small></span></button></li>)}</ul>
        {!achados.length && <p className="idi-nota">Nenhum tópico com esse nome.</p>}
      </div>}
      {escolhido && !procurando && <EscolhaDoEstado rotulo={`Como está ${escolhido.nome}`} estado={estado} aoMudar={setEstado} />}
    </section>}
    <section><h3>Praticou</h3><Fichas rotulo="Habilidades praticadas" itens={HABILIDADES} ligadas={habilidades} aoTocar={id => setHabilidades(atual => atual.includes(id) ? atual.filter(item => item !== id) : [...atual, id])} /></section>
    <section><h3>Com o quê</h3><Fichas rotulo="Fonte" unica itens={FONTES} ligadas={fonte ? [fonte] : []} aoTocar={id => setFonte(atual => atual === id ? '' : id)} /></section>
    {erro && <p className="idi-erro" role="alert">{erro}</p>}
    <div className="idi-salvar"><button type="submit" className="ds-botao" data-tipo="primario" disabled={vazio && !tinha}>Guardar</button></div>
  </form>;
}
