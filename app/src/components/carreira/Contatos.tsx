import { useState } from 'react';
import { Handshake, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/listas/pecas';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Seletor } from '@/components/ui/Seletor';
import { contatosDe, nomeDoContato, type Contato } from '@/lib/carreira/regras';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { pessoasDe } from '@/lib/lacos/tipos';
import { LIMITES } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';

const PEDE_BUSCA = 8;
const simples = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Quem a pessoa conhece do trabalho. Só o nome é pedido; nada aqui cobra que se fale com alguém. */
export function Contatos() {
  const registros = useAppStore(state => state.listasItens), lacos = useAppStore(state => state.lacosItens), loja = useAppStore.getState, hoje = dailyDateKey(new Date());
  const [janela, setJanela] = useState<{ contato?: Contato } | null>(null), [busca, setBusca] = useState(''), [pedir, confirmacao] = useConfirmar();
  const todos = contatosDe(registros).map(contato => ({ contato, nome: nomeDoContato(contato, lacos) })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const procura = todos.length >= PEDE_BUSCA ? simples(busca.trim()) : '', achados = todos.filter(({ contato, nome }) => !procura || simples([nome, contato.carreira.empresa, contato.carreira.papel, contato.nota].join(' ')).includes(procura));
  const falei = ({ id, carreira }: Contato) => { loja().faleiComContato(id, hoje); toast('Anotado: vocês se falaram hoje.', { action: { label: 'Desfazer', onClick: () => loja().faleiComContato(id, carreira.ultima ?? null) } }); };
  const apagar = (contato: Contato) => pedir({ titulo: `Apagar ${nomeDoContato(contato, lacos)}?`, acao: 'Apagar', texto: `Sai dos contatos da Carreira${contato.carreira.pessoaId ? '; no Laços, continua' : ''}. Não dá para desfazer.`, aoConfirmar: () => { loja().removerDaCarreira(contato.id); setJanela(null); } });
  const novo = <button type="button" className="ds-botao" data-tipo={todos.length ? 'secundario' : 'primario'} onClick={() => setJanela({})}><Plus size={18} aria-hidden="true" />Novo contato</button>;
  return <>
    {todos.length >= PEDE_BUSCA && <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} autoComplete="off" placeholder="Nome, empresa ou função" onChange={evento => setBusca(evento.target.value)} /></label>}
    <section className="ds-moldura" aria-label="Contatos">
      {!todos.length ? <div className="ds-convite"><i className="ds-convite-medalhao" aria-hidden="true"><Handshake size={28} /></i><h2>Quem você conhece do trabalho</h2><p>Colegas, chefes, clientes, quem indicou uma vaga. Para lembrar de onde se conhecem e como chamar.</p>{novo}</div>
        : !achados.length ? <p className="liceu-nota">Ninguém com essa busca.</p>
          : <ul className="liceu-lista liceu-fios">{achados.map(({ contato, nome }) => <li key={contato.id} className="carr-contato">
            <button type="button" className="carr-linha" aria-haspopup="dialog" onClick={() => setJanela({ contato })}><span><strong>{nome}</strong>
              {(contato.carreira.papel || contato.carreira.empresa) && <small>{[contato.carreira.papel, contato.carreira.empresa].filter(Boolean).join(' · ')}</small>}
              {contato.carreira.falar && <small>{contato.carreira.falar}</small>}{contato.nota && <small>{contato.nota}</small>}
              {contato.carreira.ultima && <small>Última conversa: {contato.carreira.ultima === hoje ? 'hoje' : dataCurta(contato.carreira.ultima)}</small>}</span></button>
            {contato.carreira.ultima !== hoje && <button type="button" className="ds-elo" aria-label={`Falei hoje com ${nome}`} onClick={() => falei(contato)}>Falei hoje</button>}</li>)}</ul>}
    </section>
    {todos.length > 0 && <div className="liceu-acoes liceu-acoes-centro">{novo}</div>}
    {janela && <FolhaDoContato contato={janela.contato} aoFechar={() => setJanela(null)} aoApagar={apagar} />}
    {confirmacao}
  </>;
}

function FolhaDoContato({ contato, aoFechar, aoApagar }: { contato?: Contato; aoFechar: () => void; aoApagar: (contato: Contato) => void }) {
  const lacos = useAppStore(state => state.lacosItens), de = contato?.carreira;
  // Quem está guardado no Laços só aparece se já estava escolhido.
  const pessoas = pessoasDe(lacos).filter(pessoa => pessoa.circulo !== 'bichos' && (!pessoa.guardada || pessoa.id === de?.pessoaId));
  const [pessoaId, setPessoaId] = useState(pessoas.some(pessoa => pessoa.id === de?.pessoaId) ? de!.pessoaId! : ''), [nome, setNome] = useState(contato?.nome ?? ''), [papel, setPapel] = useState(de?.papel ?? ''), [empresa, setEmpresa] = useState(de?.empresa ?? ''), [falar, setFalar] = useState(de?.falar ?? ''), [nota, setNota] = useState(contato?.nota ?? ''), [erro, setErro] = useState('');
  const pessoa = pessoas.find(item => item.id === pessoaId);
  const salvar = () => { const falha = tentar(() => useAppStore.getState().guardarContato({ nome: pessoa?.apelido ?? nome, pessoaId: pessoa?.id, papel, empresa, falar, nota }, contato?.id)); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={contato ? 'Ajustar contato' : 'Novo contato'} descricao="Só o nome é obrigatório." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      {pessoas.length > 0 && <label className="ds-campo"><span>Está no Laços?</span><Seletor rotulo="Está no Laços?" value={pessoaId} onChange={valor => { setPessoaId(valor); setErro(''); }} opcoes={[{ valor: '', rotulo: 'Não, escrever o nome' }, ...pessoas.map(item => ({ valor: item.id, rotulo: item.apelido }))]} /></label>}
      {!pessoa && <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>}
      <label className="ds-campo"><span>O que faz (opcional)</span><input value={papel} maxLength={LIMITES.nome} autoComplete="off" placeholder="Recrutamento, chefia, colega" onChange={evento => setPapel(evento.target.value)} /></label>
      <label className="ds-campo"><span>Empresa (opcional)</span><input value={empresa} maxLength={LIMITES.nome} autoComplete="off" onChange={evento => setEmpresa(evento.target.value)} /></label>
      <label className="ds-campo"><span>Como chamar (opcional)</span><input value={falar} maxLength={120} autoComplete="off" autoCapitalize="none" placeholder="Telefone, e-mail ou perfil" onChange={evento => setFalar(evento.target.value)} /></label>
      <label className="ds-campo"><span>De onde se conhecem (opcional)</span><input value={nota} maxLength={LIMITES.nota} autoComplete="off" onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {contato && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoApagar(contato)}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
    </form>
  </Folha>;
}
