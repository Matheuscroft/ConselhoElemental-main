import { useState } from 'react';
import { CalendarClock, ChevronRight, ExternalLink, Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Folha } from '@/components/listas/pecas';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { CarrosselDeHora } from '@/components/ui/CarrosselDeHora';
import { Seletor } from '@/components/ui/Seletor';
import { ETAPAS, TEXTO_MAX, contatosDe, encontrosDa, etapaPorId, nomeDoContato, proximoEncontro, rotaDaVaga, vagasAbertas, vagasEncerradas, type VagaGuardada } from '@/lib/carreira/regras';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { LIMITES, type EncontroDaVaga } from '@/lib/listas/tipos';
import { diasEntre } from '@/lib/temporal/ultima-vez';
import { useAppStore } from '@/stores/appStore';

const quandoE = (encontro: Pick<EncontroDaVaga, 'dia' | 'hora'>, hoje: string) => {
  const faltam = diasEntre(hoje, encontro.dia);
  return [faltam === 0 ? 'Hoje' : faltam === 1 ? 'Amanhã' : dataCurta(encontro.dia), encontro.hora && `às ${encontro.hora}`].filter(Boolean).join(' ');
};

/** As vagas em andamento, com a próxima conversa no alto. Uma vaga aberta fica no endereço. */
export function Vagas() {
  const registros = useAppStore(state => state.listasItens), navegar = useNavigate(), hoje = dailyDateKey(new Date()), [nova, setNova] = useState(false);
  const abertas = vagasAbertas(registros, hoje), encerradas = vagasEncerradas(registros);
  const linha = (vaga: VagaGuardada) => {
    const proximo = etapaPorId(vaga.carreira.etapa).fim ? undefined : proximoEncontro(vaga, hoje);
    return <li key={vaga.id}><Link className="carr-linha" to={rotaDaVaga(vaga.id)}><span><strong>{vaga.nome}</strong>{vaga.carreira.empresa && <small>{vaga.carreira.empresa}</small>}
      <small>{etapaPorId(vaga.carreira.etapa).nome}{!proximo && ` · ${dataCurta(vaga.carreira.mudou)}`}</small>{proximo && <small className="carr-proximo"><CalendarClock size={14} aria-hidden="true" />{proximo.nome}, {quandoE(proximo, hoje).toLowerCase()}</small>}</span>
      <ChevronRight size={18} aria-hidden="true" /></Link></li>;
  };
  const novaVaga = <button type="button" className="ds-botao" data-tipo={abertas.length ? 'secundario' : 'primario'} onClick={() => setNova(true)}><Plus size={18} aria-hidden="true" />Nova vaga</button>;
  return <>
    <section className="ds-moldura" aria-label="Vagas em andamento">
      {abertas.length ? <ul className="liceu-lista liceu-fios">{abertas.map(linha)}</ul> : <div className="ds-convite">
        <i className="ds-convite-medalhao" aria-hidden="true"><Send size={26} /></i>
        <h2>{encerradas.length ? 'Nada em andamento' : 'Procurando trabalho?'}</h2><p>Guarde cada vaga com o link, a etapa em que está e o que ficou de cada entrevista.</p>{novaVaga}</div>}
    </section>
    {abertas.length > 0 && <div className="liceu-acoes liceu-acoes-centro">{novaVaga}</div>}
    {encerradas.length > 0 && <details className="ds-moldura carr-guardadas"><summary>Encerradas ({encerradas.length})</summary><ul className="liceu-lista liceu-fios">{encerradas.map(linha)}</ul></details>}
    {nova && <FolhaDaVaga aoFechar={() => setNova(false)} aoGuardar={vaga => navegar(rotaDaVaga(vaga.id))} />}
  </>;
}

export function FichaDaVaga({ vaga, aoSair }: { vaga: VagaGuardada; aoSair: () => void }) {
  const registros = useAppStore(state => state.listasItens), lacos = useAppStore(state => state.lacosItens), tarefas = useAppStore(state => state.tasks), loja = useAppStore.getState, hoje = dailyDateKey(new Date());
  const [janela, setJanela] = useState<{ tipo: 'ajustar' } | { tipo: 'encontro'; encontro?: EncontroDaVaga } | null>(null), [pedir, confirmacao] = useConfirmar(), fechar = () => setJanela(null);
  const { empresa, link, salario, sobre, etapa } = vaga.carreira, contato = contatosDe(registros).find(item => item.id === vaga.carreira.contatoId), encontros = encontrosDa(vaga);
  const apagar = () => pedir({ titulo: `Apagar "${vaga.nome}"?`, acao: 'Apagar', texto: 'Saem a vaga e as anotações das conversas. O que já está nos encargos continua lá. Não dá para desfazer.', aoConfirmar: () => { loja().removerDaCarreira(vaga.id); aoSair(); } });
  const apagarEncontro = (encontro: EncontroDaVaga) => pedir({ titulo: `Apagar "${encontro.nome}"?`, acao: 'Apagar', texto: 'Sai a conversa e o que ficou anotado. Não dá para desfazer.', aoConfirmar: () => { loja().tirarEncontro(vaga.id, encontro.id); fechar(); } });
  return <>
    <section className="ds-moldura" aria-labelledby="carr-vaga">
      <h1 id="carr-vaga" className="ds-titulo-ornado">{vaga.nome}</h1>
      {empresa && <p className="carr-onde carr-centro">{empresa}</p>}
      <label className="ds-campo"><span>Etapa</span><Seletor rotulo="Etapa" value={etapa} onChange={valor => loja().mudarEtapaDaVaga(vaga.id, valor as typeof etapa)} opcoes={ETAPAS.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>
      {etapa === 'aceita' && <p className="carr-texto">Boa sorte no trabalho novo. Para contar as horas e entrar na trajetória, <Link to="/oficio">cadastre no Ofício</Link>.</p>}
      {(link || salario || contato || sobre) && <dl className="carr-dados">
        {salario && <div><dt>Salário</dt><dd>{salario}</dd></div>}
        {contato && <div><dt>Contato</dt><dd>{nomeDoContato(contato, lacos)}{contato.carreira.falar && ` · ${contato.carreira.falar}`}</dd></div>}
        {sobre && <div><dt>Anotações</dt><dd className="carr-texto">{sobre}</dd></div>}
      </dl>}
      <div className="liceu-acoes liceu-acoes-centro">
        {link && <a className="ds-botao" data-tipo="secundario" href={link} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} aria-hidden="true" />Abrir a vaga</a>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setJanela({ tipo: 'ajustar' })}><Pencil size={16} aria-hidden="true" />Ajustar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={apagar}><Trash2 size={16} aria-hidden="true" />Apagar</button>
      </div>
    </section>
    <section className="ds-moldura" aria-labelledby="carr-conversas">
      <h2 id="carr-conversas" className="ds-titulo-ornado">Entrevistas e conversas</h2>
      {encontros.length ? <ul className="liceu-lista liceu-fios">{encontros.map(encontro => {
        const noEncargo = tarefas.some(tarefa => tarefa.id === encontro.tarefaId);
        return <li key={encontro.id} className="carr-encontro" data-passou={encontro.dia < hoje || undefined}>
          <span><strong>{encontro.nome}</strong><small>{quandoE(encontro, hoje)}{noEncargo && ' · Está nos encargos'}</small></span>
          {encontro.nota && <p className="carr-texto">{encontro.nota}</p>}
          <div className="liceu-acoes">
            <button type="button" className="ds-elo" onClick={() => setJanela({ tipo: 'encontro', encontro })}><Pencil size={16} aria-hidden="true" />{encontro.dia <= hoje && !encontro.nota ? 'Anotar como foi' : 'Ajustar'}</button>
            {!noEncargo && encontro.dia >= hoje && <button type="button" className="ds-elo" onClick={() => { loja().encontroNosEncargos(vaga.id, encontro.id); toast.success('Está nos seus encargos.'); }}>Pôr nos encargos</button>}
          </div>
        </li>;
      })}</ul> : <p className="liceu-nota">Anote o dia, a hora e o que quer perguntar. Depois, o que ficou.</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setJanela({ tipo: 'encontro' })}><Plus size={18} aria-hidden="true" />Marcar conversa</button></div>
    </section>
    {janela?.tipo === 'ajustar' && <FolhaDaVaga vaga={vaga} aoFechar={fechar} aoGuardar={fechar} />}
    {janela?.tipo === 'encontro' && <FolhaDoEncontro vaga={vaga} encontro={janela.encontro} aoFechar={fechar} aoApagar={apagarEncontro} />}
    {confirmacao}
  </>;
}

function FolhaDaVaga({ vaga, aoFechar, aoGuardar }: { vaga?: VagaGuardada; aoFechar: () => void; aoGuardar: (vaga: VagaGuardada) => void }) {
  const registros = useAppStore(state => state.listasItens), lacos = useAppStore(state => state.lacosItens), contatos = contatosDe(registros), de = vaga?.carreira;
  const [cargo, setCargo] = useState(vaga?.nome ?? ''), [empresa, setEmpresa] = useState(de?.empresa ?? ''), [link, setLink] = useState(de?.link ?? ''), [salario, setSalario] = useState(de?.salario ?? ''), [contatoId, setContatoId] = useState(de?.contatoId ?? ''), [nota, setNota] = useState(de?.sobre ?? ''), [erro, setErro] = useState('');
  const salvar = () => {
    let guardada: VagaGuardada | undefined;
    const falha = tentar(() => { guardada = useAppStore.getState().guardarVaga({ cargo, empresa, link, salario, contatoId, nota }, vaga?.id); });
    if (falha || !guardada) setErro(falha); else aoGuardar(guardada);
  };
  return <Folha titulo={vaga ? 'Ajustar vaga' : 'Nova vaga'} descricao="Só o nome da vaga é obrigatório." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Vaga</span><input value={cargo} maxLength={LIMITES.nome} autoComplete="off" placeholder="Analista de dados" onChange={evento => { setCargo(evento.target.value); setErro(''); }} /></label>
      <label className="ds-campo"><span>Empresa (opcional)</span><input value={empresa} maxLength={LIMITES.nome} autoComplete="off" onChange={evento => setEmpresa(evento.target.value)} /></label>
      <label className="ds-campo"><span>Link (opcional)</span><input type="url" inputMode="url" value={link} maxLength={600} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={evento => { setLink(evento.target.value); setErro(''); }} /></label>
      <label className="ds-campo"><span>Salário (opcional)</span><input value={salario} maxLength={60} autoComplete="off" placeholder="O que oferecem ou o que você vai pedir" onChange={evento => setSalario(evento.target.value)} /></label>
      {contatos.length > 0 && <label className="ds-campo"><span>Contato (opcional)</span><Seletor rotulo="Contato" value={contatoId} onChange={setContatoId} opcoes={[{ valor: '', rotulo: 'Nenhum' }, ...contatos.map(item => ({ valor: item.id, rotulo: nomeDoContato(item, lacos) }))]} /></label>}
      <label className="ds-campo"><span>Anotações (opcional)</span><textarea value={nota} maxLength={TEXTO_MAX} rows={3} onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
    </form>
  </Folha>;
}

function FolhaDoEncontro({ vaga, encontro, aoFechar, aoApagar }: { vaga: VagaGuardada; encontro?: EncontroDaVaga; aoFechar: () => void; aoApagar: (encontro: EncontroDaVaga) => void }) {
  const [nome, setNome] = useState(encontro?.nome ?? 'Entrevista'), [dia, setDia] = useState(encontro?.dia ?? ''), [hora, setHora] = useState(encontro?.hora ?? ''), [nota, setNota] = useState(encontro?.nota ?? ''), [erro, setErro] = useState('');
  const salvar = () => { const falha = tentar(() => useAppStore.getState().guardarEncontro(vaga.id, { nome, dia, hora, nota }, encontro?.id)); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={encontro ? 'Ajustar conversa' : 'Marcar conversa'} descricao={vaga.carreira.empresa ? `${vaga.nome}, ${vaga.carreira.empresa}.` : vaga.nome} aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Que conversa é</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      <div className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia da conversa" value={dia} onChange={valor => { setDia(valor); setErro(''); }} /></div>
      <div className="ds-campo"><span>Hora (opcional)</span><CarrosselDeHora rotulo="Hora da conversa" value={hora} onChange={setHora} opcional /></div>
      <label className="ds-campo"><span>Anotações (opcional)</span><textarea value={nota} maxLength={TEXTO_MAX} rows={4} placeholder="O que perguntar, com quem falou, o que ficou combinado" onChange={evento => setNota(evento.target.value)} /></label>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {encontro && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoApagar(encontro)}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
    </form>
  </Folha>;
}
