import { useState } from 'react';
import { ExternalLink, Images, Pencil, Plus, Trash2 } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/listas/pecas';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { sugestoesDoPortfolio, trabalhosDe, type Sugestao, type Trabalho } from '@/lib/carreira/curriculo';
import { TEXTO_MAX, quandoFalado } from '@/lib/carreira/regras';
import { LIMITES } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { QuandoFoi } from './QuandoFoi';

const ONDE = { obra: 'Das Grandes Obras', atelie: 'Do Ateliê' } as const;

/** Os trabalhos para mostrar: escritos na hora ou trazidos do que já está pronto nas Grandes Obras e no Ateliê. */
export function Portfolio() {
  const registros = useAppStore(state => state.listasItens), projetos = useAppStore(state => state.projects), atelie = useAppStore(state => state.atelieItens), loja = useAppStore.getState;
  const [janela, setJanela] = useState<{ trabalho?: Trabalho; sugestao?: Sugestao } | null>(null), [pedir, confirmacao] = useConfirmar(), trabalhos = trabalhosDe(registros), sugestoes = sugestoesDoPortfolio(registros, projetos, atelie);
  const apagar = (trabalho: Trabalho) => pedir({ titulo: `Apagar "${trabalho.nome}"?`, acao: 'Apagar', texto: `Sai do portfólio e do currículo${trabalho.carreira.de ? '. O original continua no lugar dele' : ''}. Não dá para desfazer.`, aoConfirmar: () => { loja().removerDaCarreira(trabalho.id); setJanela(null); } });
  const novo = <button type="button" className="ds-botao" data-tipo={trabalhos.length ? 'secundario' : 'primario'} onClick={() => setJanela({})}><Plus size={18} aria-hidden="true" />Novo trabalho</button>;
  return <>
    <header className="ds-topo-guia"><h1>Portfólio</h1><p>Os trabalhos que você quer mostrar.</p></header>
    <section className="ds-moldura" aria-label="Trabalhos">
      {trabalhos.length ? <ul className="liceu-lista liceu-fios">{trabalhos.map(trabalho => { const { texto, link, quando, de } = trabalho.carreira; return <li key={trabalho.id} className="carr-encontro">
        <span><strong>{trabalho.nome}</strong>{(quando || de) && <small>{[quando && quandoFalado(quando), de && ONDE[de.modulo]].filter(Boolean).join(' · ')}</small>}</span>
        {texto && <p className="carr-texto">{texto}</p>}
        <div className="liceu-acoes">{link && <a className="ds-elo" href={link} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} aria-hidden="true" />Abrir</a>}
          <button type="button" className="ds-elo" aria-label={`Ajustar ${trabalho.nome}`} onClick={() => setJanela({ trabalho })}><Pencil size={16} aria-hidden="true" />Ajustar</button></div></li>; })}</ul>
        : <div className="ds-convite"><i className="ds-convite-medalhao" aria-hidden="true"><Images size={26} /></i><h2>O que você já fez</h2><p>Um projeto, um site, uma peça, um texto. Com o link, dá para abrir daqui.</p>{novo}</div>}
    </section>
    {trabalhos.length > 0 && <div className="liceu-acoes liceu-acoes-centro">{novo}</div>}
    {sugestoes.length > 0 && <section className="ds-moldura" aria-labelledby="carr-prontos"><h2 id="carr-prontos" className="ds-titulo-ornado">Já prontos no app</h2>
      <ul className="liceu-lista liceu-fios">{sugestoes.map(sugestao => <li key={`${sugestao.de.modulo}:${sugestao.de.id}`} className="carr-fechada"><span><strong>{sugestao.nome}</strong><small>{sugestao.onde}</small></span>
        <button type="button" className="ds-elo" aria-label={`Trazer ${sugestao.nome} para o portfólio`} onClick={() => setJanela({ sugestao })}>Trazer</button></li>)}</ul></section>}
    {janela && <FolhaDoTrabalho {...janela} aoFechar={() => setJanela(null)} aoApagar={apagar} />}
    {confirmacao}
  </>;
}

function FolhaDoTrabalho({ trabalho, sugestao, aoFechar, aoApagar }: { trabalho?: Trabalho; sugestao?: Sugestao; aoFechar: () => void; aoApagar: (trabalho: Trabalho) => void }) {
  const de = trabalho?.carreira ?? sugestao, [nome, setNome] = useState(trabalho?.nome ?? sugestao?.nome ?? ''), [texto, setTexto] = useState(de?.texto ?? ''), [link, setLink] = useState(de?.link ?? ''), [quando, setQuando] = useState(de?.quando ?? ''), [erro, setErro] = useState('');
  const salvar = () => { const falha = tentar(() => useAppStore.getState().guardarTrabalho({ nome, texto, link, quando }, { id: trabalho?.id, de: sugestao?.de })); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={trabalho ? 'Ajustar trabalho' : 'Novo trabalho'} descricao={sugestao ? 'Ajuste como quiser: o original não muda.' : 'Só o nome é obrigatório.'} aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      <label className="ds-campo"><span>O que é e o que você fez (opcional)</span><textarea value={texto} maxLength={TEXTO_MAX} rows={3} onChange={evento => setTexto(evento.target.value)} /></label>
      <label className="ds-campo"><span>Link (opcional)</span><input type="url" inputMode="url" value={link} maxLength={600} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={evento => { setLink(evento.target.value); setErro(''); }} /></label>
      <QuandoFoi rotulo="Quando (opcional)" value={quando} onChange={valor => { setQuando(valor); setErro(''); }} />
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {trabalho && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoApagar(trabalho)}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
    </form>
  </Folha>;
}
