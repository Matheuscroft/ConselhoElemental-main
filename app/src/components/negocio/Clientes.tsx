import { useState } from 'react';
import { ChevronRight, Handshake, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/listas/pecas';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Seletor } from '@/components/ui/Seletor';
import { pessoasDe } from '@/lib/lacos/tipos';
import { LIMITES } from '@/lib/listas/tipos';
import { clientesDe, nomeDaEtapa, nomeDoCliente, rotaDoTrabalho, trabalhosDoNegocio, type Cliente } from '@/lib/negocio/regras';
import { useAppStore } from '@/stores/appStore';

const PEDE_BUSCA = 8;
const simples = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Para quem a pessoa trabalha. Só o nome é pedido: nada de documento nem endereço de outra pessoa. */
export function Clientes() {
  const registros = useAppStore(state => state.listasItens), lacos = useAppStore(state => state.lacosItens), [janela, setJanela] = useState<{ cliente?: Cliente } | null>(null), [busca, setBusca] = useState(''), [pedir, confirmacao] = useConfirmar(), trabalhos = trabalhosDoNegocio(registros);
  const todos = clientesDe(registros).map(cliente => ({ cliente, nome: nomeDoCliente(cliente, lacos), quantos: trabalhos.filter(item => item.negocio.clienteId === cliente.id).length })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const procura = todos.length >= PEDE_BUSCA ? simples(busca.trim()) : '', achados = todos.filter(({ cliente, nome }) => !procura || simples([nome, cliente.negocio.falar, cliente.nota].join(' ')).includes(procura));
  const apagar = (cliente: Cliente) => pedir({ titulo: `Apagar ${nomeDoCliente(cliente, lacos)}?`, acao: 'Apagar', texto: `Sai dos clientes${cliente.negocio.pessoaId ? '; no Laços, continua' : ''}. Os trabalhos ficam, só com o nome. Não dá para desfazer.`, aoConfirmar: () => { useAppStore.getState().removerDoNegocio(cliente.id); setJanela(null); } });
  const novo = <button type="button" className="ds-botao" data-tipo={todos.length ? 'secundario' : 'primario'} onClick={() => setJanela({})}><Plus size={18} aria-hidden="true" />Novo cliente</button>;
  return <>
    {todos.length >= PEDE_BUSCA && <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} autoComplete="off" onChange={evento => setBusca(evento.target.value)} /></label>}
    <section className="ds-moldura" aria-label="Clientes">
      {!todos.length ? <div className="ds-convite"><i className="ds-convite-medalhao" aria-hidden="true"><Handshake size={28} /></i><h2>Para quem você trabalha</h2><p>Quem já comprou, quem pediu preço. Com o jeito de chamar e os trabalhos de cada um.</p>{novo}</div>
        : !achados.length ? <p className="liceu-nota">Ninguém com essa busca.</p>
          : <ul className="liceu-lista liceu-fios">{achados.map(({ cliente, nome, quantos }) => <li key={cliente.id}><button type="button" className="carr-linha" aria-haspopup="dialog" onClick={() => setJanela({ cliente })}><span><strong>{nome}</strong>
            {cliente.negocio.falar && <small>{cliente.negocio.falar}</small>}{cliente.nota && <small>{cliente.nota}</small>}{quantos > 0 && <small>{quantos} {quantos === 1 ? 'trabalho' : 'trabalhos'}</small>}</span><ChevronRight size={18} aria-hidden="true" /></button></li>)}</ul>}
    </section>
    {todos.length > 0 && <div className="liceu-acoes liceu-acoes-centro">{novo}</div>}
    {janela && <FolhaDoCliente cliente={janela.cliente} aoFechar={() => setJanela(null)} aoApagar={apagar} />}
    {confirmacao}
  </>;
}

function FolhaDoCliente({ cliente, aoFechar, aoApagar }: { cliente?: Cliente; aoFechar: () => void; aoApagar: (cliente: Cliente) => void }) {
  const lacos = useAppStore(state => state.lacosItens), registros = useAppStore(state => state.listasItens), de = cliente?.negocio, trabalhos = cliente ? trabalhosDoNegocio(registros).filter(item => item.negocio.clienteId === cliente.id) : [];
  // Quem está guardado no Laços só aparece se já estava escolhido.
  const pessoas = pessoasDe(lacos).filter(pessoa => pessoa.circulo !== 'bichos' && (!pessoa.guardada || pessoa.id === de?.pessoaId));
  const [pessoaId, setPessoaId] = useState(pessoas.some(pessoa => pessoa.id === de?.pessoaId) ? de!.pessoaId! : ''), [nome, setNome] = useState(cliente?.nome ?? ''), [falar, setFalar] = useState(de?.falar ?? ''), [nota, setNota] = useState(cliente?.nota ?? ''), [erro, setErro] = useState('');
  const pessoa = pessoas.find(item => item.id === pessoaId);
  const salvar = () => { const falha = tentar(() => useAppStore.getState().guardarCliente({ nome: pessoa?.apelido ?? nome, pessoaId: pessoa?.id, falar, nota }, cliente?.id)); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={cliente ? 'Ajustar cliente' : 'Novo cliente'} descricao="Só o nome é obrigatório." aoFechar={aoFechar}>
    {trabalhos.length > 0 && <ul className="liceu-lista liceu-fios" aria-label="Trabalhos deste cliente">{trabalhos.map(item => <li key={item.id}><Link className="carr-linha" to={rotaDoTrabalho(item.id)}><span><strong>{item.nome}</strong><small>{nomeDaEtapa(item.negocio.etapa)}</small></span><ChevronRight size={18} aria-hidden="true" /></Link></li>)}</ul>}
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      {pessoas.length > 0 && <label className="ds-campo"><span>Está no Laços?</span><Seletor rotulo="Está no Laços?" value={pessoaId} onChange={valor => { setPessoaId(valor); setErro(''); }} opcoes={[{ valor: '', rotulo: 'Não, escrever o nome' }, ...pessoas.map(item => ({ valor: item.id, rotulo: item.apelido }))]} /></label>}
      {!pessoa && <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" placeholder="Pessoa ou empresa" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>}
      <label className="ds-campo"><span>Como chamar (opcional)</span><input value={falar} maxLength={120} autoComplete="off" autoCapitalize="none" placeholder="Telefone, e-mail ou perfil" onChange={evento => setFalar(evento.target.value)} /></label>
      <label className="ds-campo"><span>Anotação (opcional)</span><input value={nota} maxLength={LIMITES.nota} autoComplete="off" placeholder="Prefere mensagem, indicou a Bia" onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {cliente && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoApagar(cliente)}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
    </form>
  </Folha>;
}
