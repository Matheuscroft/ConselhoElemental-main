import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ESTADOS_DO_TOPICO, TRILHAS, contar, estadoDe, mapaDe, niveisDe, topicosDe, type EstadoDoTopico, type Idioma, type Marca } from '@/lib/idiomas/idiomas';
import type { Trilha } from '@/lib/idiomas/mapa';
import { rotuloDoNivel } from '@/lib/idiomas/nivelamento';
import { useAppStore } from '@/stores/appStore';

/** O nível que se abre sozinho: o primeiro com tópico em estudo; sem nenhum, o primeiro que ainda não está todo dominado. */
function nivelInicial(idioma: Idioma): string {
  const topicos = topicosDe(idioma), niveis = niveisDe(idioma);
  const de = (nivel: string) => contar(idioma, topicos.filter(item => item.nivel === nivel));
  return niveis.find(nivel => de(nivel).estudando > 0) ?? niveis.find(nivel => { const c = de(nivel); return c.total > c.domino; }) ?? niveis[0];
}

export function MapaDoIdioma({ idioma }: { idioma: Idioma }) {
  const id = useId();
  const [trilha, setTrilha] = useState<Trilha | ''>('');
  const [estado, setEstado] = useState<EstadoDoTopico | ''>('');
  const [organizar, setOrganizar] = useState(false);
  const [abertos, setAbertos] = useState<readonly string[]>(() => [nivelInicial(idioma)]);
  const [desfazer, setDesfazer] = useState<{ texto: string; marcas: Record<string, Marca> } | null>(null);
  const [novo, setNovo] = useState<{ nome: string; trilha: Trilha; nivel: string } | null>(null);
  const [erro, setErro] = useState('');
  const { marcarTopicos, restaurarMarcas, addTopico, removeTopico, ocultarTopico, moverTopico } = useAppStore.getState();

  const mapa = mapaDe(idioma);
  const topicos = topicosDe(idioma);
  const daTrilha = topicos.filter(item => !trilha || item.trilha === trilha);
  const trilhasDoIdioma = TRILHAS.filter(item => topicos.some(topico => topico.trilha === item.id));
  const nomeDaTrilha = (valor: Trilha) => TRILHAS.find(item => item.id === valor)!.nome;

  const marcarNivel = (nivel: string, como: EstadoDoTopico) => {
    const ids = daTrilha.filter(item => item.nivel === nivel && !item.oculto).map(item => item.id);
    setDesfazer({ texto: `${ids.length} ${ids.length === 1 ? 'tópico' : 'tópicos'} de ${nivel} como "${ESTADOS_DO_TOPICO.find(item => item.id === como)!.nome}".`, marcas: idioma.marcas });
    marcarTopicos(idioma.id, ids, como);
  };

  return <section aria-labelledby={`${id}-mapa`}>
    <div className="ds-secao"><h2 id={`${id}-mapa`}>Mapa de {idioma.nome}</h2>
      <button type="button" className="ds-elo" onClick={() => { setErro(''); setNovo({ nome: '', trilha: trilha || 'gramatica', nivel: abertos[0] ?? niveisDe(idioma)[0] }); }}><Plus size={16} aria-hidden="true" />Acrescentar tópico</button></div>
    {mapa?.situacao === 'rascunho' && <p className="idiomas-nota"><span className="idiomas-selo">Em revisão</span> Os níveis são aproximados e o mapa ainda não foi conferido por quem domina o idioma.</p>}
    {!topicos.length ? <p className="idiomas-nota">Este idioma ainda não tem mapa pronto. Acrescente os tópicos, por exemplo pelo índice do livro que você usa.</p> : <>
      <div className="idiomas-filtros">
        <label>Trilha<select value={trilha} onChange={event => setTrilha(event.target.value as Trilha | '')}>
          <option value="">Todas</option>
          {trilhasDoIdioma.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
        </select></label>
        <label>Estado<select value={estado} onChange={event => setEstado(event.target.value as EstadoDoTopico | '')}>
          <option value="">Todos</option>
          {ESTADOS_DO_TOPICO.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
        </select></label>
        <button type="button" className="ds-elo" aria-pressed={organizar} onClick={() => setOrganizar(valor => !valor)}>{organizar ? 'Fechar organização' : 'Organizar'}</button>
      </div>
      <p className="idiomas-mensagem" role="status">{desfazer && <>{desfazer.texto} <button type="button" className="ds-elo" onClick={() => { restaurarMarcas(idioma.id, desfazer.marcas); setDesfazer(null); }}>Desfazer</button></>}</p>

      {niveisDe(idioma).map(nivel => {
        const doNivel = daTrilha.filter(item => item.nivel === nivel);
        if (!doNivel.length) return null;
        const conta = contar(idioma, doNivel);
        const aberto = abertos.includes(nivel);
        const visiveis = doNivel.filter(item => (organizar || !item.oculto) && (!estado || estadoDe(idioma, item.id) === estado));
        return <div key={nivel} className="idiomas-nivel">
          <h3><button type="button" aria-expanded={aberto} onClick={() => setAbertos(atual => aberto ? atual.filter(item => item !== nivel) : [...atual, nivel])}>
            {aberto ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
            <span>{rotuloDoNivel(idioma.escala, nivel)}{idioma.nivelDesejado === nivel ? ' · sua meta' : ''}</span>
            <small>domina {conta.domino} de {conta.total}{conta.estudando ? ` · ${conta.estudando} em estudo` : ''}{conta.revisar ? ` · ${conta.revisar} para revisar` : ''}</small>
          </button></h3>
          {aberto && <>
            {conta.total > 0 && <label className="idiomas-lote">{trilha ? `Marcar ${nomeDaTrilha(trilha).toLowerCase()} de ${rotuloDoNivel(idioma.escala, nivel)} como` : `Marcar todo o ${rotuloDoNivel(idioma.escala, nivel)} como`}
              <select value="" onChange={event => marcarNivel(nivel, event.target.value as EstadoDoTopico)}>
                <option value="" disabled>Escolha</option>
                {ESTADOS_DO_TOPICO.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
              </select></label>}
            {!visiveis.length ? <p className="idiomas-nota">Nenhum tópico neste filtro.</p> : <ul className="idiomas-topicos">
              {visiveis.map(topico => <li key={topico.id} data-estado={estadoDe(idioma, topico.id)} data-oculto={topico.oculto ? '' : undefined}>
                <div className="idiomas-dados">
                  <strong>{topico.nome}</strong>
                  <small>{[trilha ? null : nomeDaTrilha(topico.trilha), topico.resumo, topico.proprio ? 'seu' : null, topico.oculto ? 'escondido' : null].filter(Boolean).join(' · ')}</small>
                  {topico.exemplo && <small className="idiomas-exemplo" lang={idioma.codigo ?? undefined}>{topico.exemplo}</small>}
                </div>
                <select aria-label={`Estado de ${topico.nome}`} value={estadoDe(idioma, topico.id)} onChange={event => { setDesfazer(null); marcarTopicos(idioma.id, [topico.id], event.target.value as EstadoDoTopico); }}>
                  {ESTADOS_DO_TOPICO.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
                </select>
                {organizar && <div className="idiomas-acoes idiomas-organizar">
                  <button type="button" className="ds-elo" aria-label={`Subir ${topico.nome}`} onClick={() => moverTopico(idioma.id, topico.id, -1)}><ArrowUp size={16} aria-hidden="true" /></button>
                  <button type="button" className="ds-elo" aria-label={`Descer ${topico.nome}`} onClick={() => moverTopico(idioma.id, topico.id, 1)}><ArrowDown size={16} aria-hidden="true" /></button>
                  <button type="button" className="ds-elo" aria-label={`${topico.oculto ? 'Mostrar' : 'Esconder'} ${topico.nome}`} onClick={() => ocultarTopico(idioma.id, topico.id, !topico.oculto)}>
                    {topico.oculto ? <Eye size={16} aria-hidden="true" /> : <EyeOff size={16} aria-hidden="true" />}{topico.oculto ? 'Mostrar' : 'Esconder'}</button>
                  {topico.proprio && <button type="button" className="ds-elo" aria-label={`Remover ${topico.nome}`} onClick={() => { setDesfazer(null); removeTopico(idioma.id, topico.id); }}><Trash2 size={16} aria-hidden="true" />Remover</button>}
                </div>}
              </li>)}
            </ul>}
          </>}
        </div>;
      })}
    </>}

    <Dialog open={!!novo} onOpenChange={aberto => { if (!aberto) setNovo(null); }}>
      <DialogContent className="elemental-system idiomas idiomas-janela">
        <DialogHeader><DialogTitle>Novo tópico</DialogTitle><DialogDescription>Entra no seu mapa de {idioma.nome}.</DialogDescription></DialogHeader>
        {novo && <form className="idiomas-form" onSubmit={event => {
          event.preventDefault();
          try {
            addTopico(idioma.id, novo);
            setAbertos(atual => atual.includes(novo.nivel) ? atual : [...atual, novo.nivel]);
            setNovo(null);
          } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
        }}>
          <label>Nome<input required maxLength={120} value={novo.nome} onChange={event => setNovo({ ...novo, nome: event.target.value })} /></label>
          <div className="idiomas-duas">
            <label>Trilha<select value={novo.trilha} onChange={event => setNovo({ ...novo, trilha: event.target.value as Trilha })}>
              {TRILHAS.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
            </select></label>
            <label>Nível<select value={novo.nivel} onChange={event => setNovo({ ...novo, nivel: event.target.value })}>
              {niveisDe(idioma).map(item => <option key={item} value={item}>{rotuloDoNivel(idioma.escala, item)}</option>)}
            </select></label>
          </div>
          {erro && <p className="idiomas-erro" role="alert">{erro}</p>}
          <div className="idiomas-acoes">
            <button type="submit" className="ds-botao" data-tipo="primario">Acrescentar</button>
            <button type="button" className="ds-elo" onClick={() => setNovo(null)}>Cancelar</button>
          </div>
        </form>}
      </DialogContent>
    </Dialog>
  </section>;
}
