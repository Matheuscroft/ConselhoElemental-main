import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Seletor } from '@/components/ui/Seletor';
import { emReais, lerCentavos, paraCampo } from '@/lib/cofre/dinheiro';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { CATEGORIAS_DE_PECA, nomeNaLista } from '@/lib/espelho/guarda-roupa';
import { roupasDesejadas } from '@/lib/listas/origens';
import { ORDENS, ordenarDesejos, tempoNaLista, type OrdemDosDesejos } from '@/lib/listas/regras';
import { LIMITES, QUERERES, SAIDAS, desejosDe, type Desejo, type Querer } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { Folha } from './pecas';

/** A aba Desejos: coisas que a pessoa quer algum dia, com há quanto tempo estão ali. Comprar não paga nada. */
export function Desejos() {
  const registros = useAppStore(state => state.listasItens), [ordem, setOrdem] = useState<OrdemDosDesejos>('querer');
  const desejos = useMemo(() => desejosDe(registros), [registros]), abertos = ordenarDesejos(desejos, ordem);
  const encerrados = desejos.filter(desejo => desejo.saida).sort((a, b) => b.saida!.dia.localeCompare(a.saida!.dia));
  const [editando, setEditando] = useState<Desejo | 'novo' | null>(null), hoje = dailyDateKey(new Date()), loja = useAppStore.getState;
  const [aviso, setAviso] = useState('');
  const [confirmar, janela] = useConfirmar(), espelho = useAppStore(state => state.espelhoItens), roupas = useMemo(() => roupasDesejadas(espelho), [espelho]);
  return <>
    <section className="ds-moldura" aria-labelledby="listas-desejos">
      <h2 id="listas-desejos" className="ds-titulo-ornado">Desejos</h2>
      {abertos.length > 1 && <Seletor forma="trilho" rotulo="Ordem" value={ordem} onChange={valor => setOrdem(valor as OrdemDosDesejos)} opcoes={ORDENS.map(item => ({ valor: item.id, rotulo: item.nome }))} />}
      {abertos.length ? <ul className="liceu-lista liceu-fios">{abertos.map(desejo => <li key={desejo.id} className="listas-desejo">
        <div className="listas-desejo-topo">
          <span className="listas-nome"><strong>{desejo.nome}</strong>
            <small>{[`Quanto quer: ${QUERERES.find(item => item.id === desejo.querer)!.nome.toLowerCase()}`, desejo.preco ? emReais(desejo.preco) : ''].filter(Boolean).join(' · ')}</small>
            <small>{tempoNaLista(desejo.cadastro, hoje)}</small>
            {desejo.nota && <small>{desejo.nota}</small>}
          </span>
          <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Ajustar ${desejo.nome}`} onClick={() => setEditando(desejo)}><Pencil size={16} aria-hidden="true" /></button>
        </div>
        {desejo.link && <a className="ds-elo" href={desejo.link} target="_blank" rel="noopener noreferrer" aria-label={`Abrir o link de ${desejo.nome}`}><ExternalLink size={16} aria-hidden="true" />Abrir o link</a>}
        <div className="listas-saidas">
          {SAIDAS.map(saida => <button key={saida.id} type="button" className="ds-botao" data-tipo="fantasma" aria-label={`${saida.acao}: ${desejo.nome}`} onClick={() => loja().encerrarDesejoDaLista(desejo.id, saida.id)}>{saida.acao}</button>)}
        </div>
      </li>)}</ul>
        : <div className="ds-convite"><span className="ds-convite-medalhao"><Sparkles aria-hidden="true" /></span><p>Nenhum desejo aberto. Guarde aqui o que você quer comprar algum dia.</p></div>}
      <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo={abertos.length ? 'secundario' : 'primario'} onClick={() => setEditando('novo')}><Plus size={16} aria-hidden="true" />Novo desejo</button></div>
      {encerrados.length > 0 && <details><summary>Histórico ({encerrados.length})</summary>
        <ul className="liceu-lista liceu-fios">{encerrados.map(desejo => <li key={desejo.id} className="listas-desejo-topo">
          <span className="listas-nome"><strong>{desejo.nome}</strong><small>{SAIDAS.find(item => item.id === desejo.saida!.como)!.nome} em {dataCurta(desejo.saida!.dia)}</small></span>
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Voltar ${desejo.nome} para a lista`} onClick={() => loja().reabrirDesejoDaLista(desejo.id)}>Voltar</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Apagar ${desejo.nome}`} onClick={() => confirmar({ titulo: `Apagar "${desejo.nome}"?`, texto: 'O desejo sai do histórico de vez.', acao: 'Apagar', aoConfirmar: () => loja().removerDesejoDaLista(desejo.id) })}><Trash2 size={16} aria-hidden="true" /></button>
        </li>)}</ul></details>}
    </section>
    {roupas.length > 0 && <section className="ds-moldura" aria-labelledby="listas-roupas">
      <h2 id="listas-roupas" className="ds-titulo-ornado">Roupas que quero</h2>
      <p className="liceu-nota">Moram no Espelho. O que mudar aqui muda lá.</p>
      <ul className="liceu-lista liceu-fios">{roupas.map(roupa => <li key={roupa.id} className="listas-desejo">
        <span className="listas-nome"><strong>{roupa.nome}</strong>
          <small>{[nomeNaLista(CATEGORIAS_DE_PECA, roupa.categoria), roupa.preco ? emReais(roupa.preco) : ''].filter(Boolean).join(' · ')}</small>
          <small>{tempoNaLista(roupa.cadastro, hoje)}</small>
        </span>
        {roupa.link && <a className="ds-elo" href={roupa.link} target="_blank" rel="noopener noreferrer" aria-label={`Abrir o link de ${roupa.nome}`}><ExternalLink size={16} aria-hidden="true" />Abrir o link</a>}
        <div className="listas-saidas">
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Comprei: ${roupa.nome}. Vai para as peças do guarda-roupa`} onClick={() => { loja().comprarDesejo(roupa.id); setAviso(`${roupa.nome} foi para as peças do guarda-roupa.`); }}>Comprei</button>
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Não quero mais: ${roupa.nome}`} onClick={() => confirmar({ titulo: `Tirar "${roupa.nome}"?`, texto: 'Sai daqui e do guarda-roupa do Espelho, sem histórico.', acao: 'Tirar', aoConfirmar: () => loja().removerDesejo(roupa.id) })}>Não quero mais</button>
        </div>
      </li>)}</ul>
      <Link className="ds-elo" to="/espelho?aba=guarda-roupa">Abrir o guarda-roupa</Link>
    </section>}
    <p className="liceu-nota" role="status">{aviso}</p>
    {editando && <FolhaDoDesejo desejo={editando === 'novo' ? null : editando} aoFechar={() => setEditando(null)} />}
    {janela}
  </>;
}

function FolhaDoDesejo({ desejo, aoFechar }: { desejo: Desejo | null; aoFechar: () => void }) {
  const [nome, setNome] = useState(desejo?.nome ?? ''), [querer, setQuerer] = useState<Querer>(desejo?.querer ?? 'medio'), [link, setLink] = useState(desejo?.link ?? '');
  const [preco, setPreco] = useState(desejo?.preco ? paraCampo(desejo.preco) : ''), [nota, setNota] = useState(desejo?.nota ?? ''), [erro, setErro] = useState('');
  const loja = useAppStore.getState, fazer = (acao: () => unknown) => { const falha = tentar(acao); setErro(falha); if (!falha) aoFechar(); };
  const salvar = () => {
    const centavos = preco.trim() ? lerCentavos(preco) : undefined;
    if (centavos === null) throw new Error('Informe um preço válido.');
    const entrada = { nome, querer, link, preco: centavos, nota };
    if (desejo) loja().updateDesejoDaLista(desejo.id, entrada); else loja().addDesejoDaLista(entrada);
  };
  return <Folha titulo={desejo ? 'Ajustar o desejo' : 'Novo desejo'} descricao="Só o nome é obrigatório." aoFechar={aoFechar}>
    <form className="liceu-form" onSubmit={evento => { evento.preventDefault(); fazer(salvar); }}>
      <label className="ds-campo"><span>O que você quer</span><input value={nome} maxLength={LIMITES.nome} onChange={evento => setNome(evento.target.value)} /></label>
      <div className="ds-campo"><span>O quanto quer</span><Seletor forma="trilho" rotulo="O quanto quer" value={querer} onChange={valor => setQuerer(valor as Querer)} opcoes={QUERERES.map(item => ({ valor: item.id, rotulo: item.nome }))} /></div>
      <label className="ds-campo"><span>Preço (opcional)</span><input value={preco} inputMode="decimal" placeholder="199,90" onChange={evento => setPreco(evento.target.value)} /></label>
      <label className="ds-campo"><span>Link (opcional)</span><input value={link} inputMode="url" maxLength={LIMITES.link} placeholder="loja.com.br/produto" onChange={evento => setLink(evento.target.value)} /></label>
      <label className="ds-campo"><span>Nota (opcional)</span><input value={nota} maxLength={LIMITES.nota} placeholder="Cor, tamanho, por que quer…" onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes">
        <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
        {desejo && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => fazer(() => loja().removerDesejoDaLista(desejo.id))}><Trash2 size={16} aria-hidden="true" />Apagar</button>}
      </div>
    </form>
  </Folha>;
}
