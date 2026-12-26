import { useState } from 'react';
import { ChevronRight, Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/listas/pecas';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { TEXTO_MAX } from '@/lib/carreira/regras';
import { paraCampo } from '@/lib/cofre/dinheiro';
import { LIMITES } from '@/lib/listas/tipos';
import { dadosDoNegocio, precoFalado, servicosDe, type Dados, type Servico } from '@/lib/negocio/regras';
import { useAppStore } from '@/stores/appStore';
import { lerPreco } from './Trabalhos';

/** O que a pessoa vende, com o preço, e os dados que saem no alto da proposta. */
export function Servicos() {
  const registros = useAppStore(state => state.listasItens), loja = useAppStore.getState, dados = dadosDoNegocio(registros), todos = servicosDe(registros), ativos = todos.filter(item => !item.negocio.parado), parados = todos.filter(item => item.negocio.parado);
  const [janela, setJanela] = useState<{ servico?: Servico } | 'dados' | null>(null), [pedir, confirmacao] = useConfirmar(), fechar = () => setJanela(null);
  const apagar = (servico: Servico) => pedir({ titulo: `Apagar "${servico.nome}"?`, acao: 'Apagar', texto: 'Sai da lista. Os trabalhos que já o usaram ficam como estão. Não dá para desfazer.', aoConfirmar: () => { loja().removerDoNegocio(servico.id); fechar(); } });
  const novo = <button type="button" className="ds-botao" data-tipo={ativos.length ? 'secundario' : 'primario'} onClick={() => setJanela({})}><Plus size={18} aria-hidden="true" />Novo serviço ou produto</button>;
  return <>
    <section className="ds-moldura" aria-label="Serviços e produtos">
      {ativos.length ? <ul className="liceu-lista liceu-fios">{ativos.map(servico => <li key={servico.id}><button type="button" className="carr-linha" aria-haspopup="dialog" onClick={() => setJanela({ servico })}>
        <span><strong>{servico.nome}</strong><small>{precoFalado(servico)}</small>{servico.negocio.sobre && <small>{servico.negocio.sobre}</small>}</span><ChevronRight size={18} aria-hidden="true" /></button></li>)}</ul>
        : <div className="ds-convite"><i className="ds-convite-medalhao" aria-hidden="true"><Tag size={26} /></i><h2>{parados.length ? 'Nada à venda agora' : 'O que você oferece'}</h2><p>Serviços ou produtos, com o preço. Na hora da proposta, é só escolher.</p>{novo}</div>}
    </section>
    {ativos.length > 0 && <div className="liceu-acoes liceu-acoes-centro">{novo}</div>}
    {parados.length > 0 && <details className="ds-moldura carr-guardadas"><summary>Fora de oferta ({parados.length})</summary><ul className="liceu-lista liceu-fios">{parados.map(servico => <li key={servico.id} className="carr-fechada"><span><strong>{servico.nome}</strong><small>{precoFalado(servico)}</small></span>
      <span className="liceu-acoes"><button type="button" className="ds-elo" onClick={() => loja().pararServico(servico.id, false)}>Voltar a oferecer</button><button type="button" className="ds-elo" aria-label={`Apagar ${servico.nome}`} onClick={() => apagar(servico)}>Apagar</button></span></li>)}</ul></details>}
    <section className="ds-moldura" aria-labelledby="neg-dados"><h2 id="neg-dados" className="ds-titulo-ornado">Dados do negócio</h2>
      {dados ? <div className="neg-dados"><strong>{dados.nome}</strong>{dados.negocio.faz && <span>{dados.negocio.faz}</span>}{dados.negocio.contato && <span>{dados.negocio.contato}</span>}</div> : <p className="liceu-nota">O nome e o contato que aparecem no alto da proposta. Pode ser o seu nome mesmo.</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setJanela('dados')}><Pencil size={16} aria-hidden="true" />{dados ? 'Ajustar' : 'Preencher'}</button></div></section>
    {janela === 'dados' ? <FolhaDosDados dados={dados} aoFechar={fechar} /> : janela && <FolhaDoServico servico={janela.servico} aoFechar={fechar} aoApagar={apagar} />}
    {confirmacao}
  </>;
}

function FolhaDosDados({ dados, aoFechar }: { dados?: Dados; aoFechar: () => void }) {
  const [nome, setNome] = useState(dados?.nome ?? ''), [faz, setFaz] = useState(dados?.negocio.faz ?? ''), [contato, setContato] = useState(dados?.negocio.contato ?? ''), [erro, setErro] = useState('');
  const salvar = () => { const falha = tentar(() => useAppStore.getState().guardarDadosDoNegocio({ nome, faz, contato })); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo="Dados do negócio" descricao="Isto aparece na proposta, para o cliente ver." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Nome do negócio ou seu nome</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      <label className="ds-campo"><span>O que faz (opcional)</span><input value={faz} maxLength={LIMITES.nome} autoComplete="off" placeholder="Bolos e doces por encomenda" onChange={evento => setFaz(evento.target.value)} /></label>
      <label className="ds-campo"><span>Contato (opcional)</span><input value={contato} maxLength={200} autoComplete="off" autoCapitalize="none" placeholder="Telefone, e-mail ou perfil" onChange={evento => setContato(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    </form>
  </Folha>;
}

function FolhaDoServico({ servico, aoFechar, aoApagar }: { servico?: Servico; aoFechar: () => void; aoApagar: (servico: Servico) => void }) {
  const de = servico?.negocio, loja = useAppStore.getState, [nome, setNome] = useState(servico?.nome ?? ''), [preco, setPreco] = useState(de?.preco === undefined ? '' : paraCampo(de.preco)), [por, setPor] = useState(de?.por ?? ''), [sobre, setSobre] = useState(de?.sobre ?? ''), [erro, setErro] = useState('');
  const salvar = () => { const falha = tentar(() => loja().guardarServico({ nome, preco: lerPreco(preco), por, sobre }, servico?.id)); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={servico ? 'Ajustar serviço ou produto' : 'Novo serviço ou produto'} descricao={servico ? 'O preço novo vale para as próximas propostas.' : 'Só o nome é obrigatório.'} aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" placeholder="Aula de violão" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      <div className="neg-par"><label className="ds-campo"><span>Preço (R$)</span><input value={preco} inputMode="decimal" autoComplete="off" maxLength={16} placeholder="A combinar" onChange={evento => { setPreco(evento.target.value); setErro(''); }} /></label>
        <label className="ds-campo"><span>Por</span><input value={por} maxLength={40} autoComplete="off" placeholder="hora, peça, mês" onChange={evento => setPor(evento.target.value)} /></label></div>
      <label className="ds-campo"><span>O que inclui (opcional)</span><textarea value={sobre} maxLength={TEXTO_MAX} rows={3} onChange={evento => setSobre(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {servico && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().pararServico(servico.id, true); aoFechar(); }}>Parar de oferecer</button>}
        {servico && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoApagar(servico)}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
    </form>
  </Folha>;
}
