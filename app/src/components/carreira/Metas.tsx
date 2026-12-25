import { useState } from 'react';
import { Flag, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { Folha, LinhaDeMarcar } from '@/components/listas/pecas';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { TEXTO_MAX, metasAbertas, metasFechadas, passoFeito, type Meta } from '@/lib/carreira/regras';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { LIMITES } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';

/** Aonde quer chegar, por quê e em que passos. Um passo pode virar encargo; sem isso, é só marcar. */
export function Metas({ negocio = false }: { negocio?: boolean }) {
  const registros = useAppStore(state => state.listasItens), loja = useAppStore.getState, abertas = metasAbertas(registros, negocio), fechadas = metasFechadas(registros, negocio);
  const [janela, setJanela] = useState<{ meta?: Meta } | null>(null), [pedir, confirmacao] = useConfirmar();
  const apagar = (meta: Meta) => pedir({ titulo: `Apagar "${meta.nome}"?`, acao: 'Apagar', texto: 'Saem a meta e os passos. O que já está nos encargos continua lá. Não dá para desfazer.', aoConfirmar: () => { loja().removerDaCarreira(meta.id); setJanela(null); } });
  const nova = <button type="button" className="ds-botao" data-tipo={abertas.length ? 'secundario' : 'primario'} onClick={() => setJanela({})}><Plus size={18} aria-hidden="true" />Nova meta</button>;
  return <>
    {!abertas.length && <section className="ds-moldura" aria-label="Metas"><div className="ds-convite">
      <i className="ds-convite-medalhao" aria-hidden="true"><Flag size={26} /></i>
      <h2>{fechadas.length ? 'Nenhuma meta aberta' : 'Aonde quer chegar?'}</h2><p>{negocio ? 'Um lançamento, o primeiro cliente, uma loja aberta, um produto novo.' : 'Um cargo novo, uma mudança de área, um salário, um lugar para trabalhar.'} Depois, um passo de cada vez.</p>
      {nova}
    </div></section>}
    {abertas.map(meta => <CartaoDaMeta key={meta.id} meta={meta} aoAjustar={() => setJanela({ meta })} />)}
    {abertas.length > 0 && <div className="liceu-acoes liceu-acoes-centro">{nova}</div>}
    {fechadas.length > 0 && <details className="ds-moldura carr-guardadas"><summary>Metas fechadas ({fechadas.length})</summary>
      <ul className="liceu-lista liceu-fios">{fechadas.map(meta => <li key={meta.id} className="carr-fechada"><span><strong>{meta.nome}</strong><small>{meta.carreira.fim!.como === 'cumpri' ? 'Cumprida' : 'Deixada'} em {dataCurta(meta.carreira.fim!.dia)}</small></span>
        <span className="liceu-acoes"><button type="button" className="ds-elo" onClick={() => loja().reabrirMetaDeCarreira(meta.id)}>Reabrir</button><button type="button" className="ds-elo" aria-label={`Apagar ${meta.nome}`} onClick={() => apagar(meta)}>Apagar</button></span></li>)}</ul>
    </details>}
    {janela && <FolhaDaMeta meta={janela.meta} negocio={negocio} aoFechar={() => setJanela(null)} aoApagar={apagar} />}
    {confirmacao}
  </>;
}

function CartaoDaMeta({ meta, aoAjustar }: { meta: Meta; aoAjustar: () => void }) {
  const tarefas = useAppStore(state => state.tasks), loja = useAppStore.getState, { porque, ate, passos = [] } = meta.carreira, hoje = dailyDateKey(new Date()), id = `meta-${meta.id}`;
  const [novo, setNovo] = useState(''), [erro, setErro] = useState('');
  const feitos = passos.filter(passo => passoFeito(passo, tarefas)).length;
  const acrescentar = () => { const falha = tentar(() => loja().acrescentarPasso(meta.id, novo)); setErro(falha); if (!falha) setNovo(''); };
  const marcar = (passoId: string, feito: boolean) => { const pontos = loja().marcarPasso(meta.id, passoId, feito); if (pontos > 0) toast('Encargo concluído.', { description: `+${pontos} ${pontos === 1 ? 'ponto' : 'pontos'}` }); };
  const fechar = (como: 'cumpri' | 'soltei') => { loja().fecharMetaDeCarreira(meta.id, como); toast(como === 'cumpri' ? 'Você chegou lá.' : 'Meta guardada.', { action: { label: 'Desfazer', onClick: () => loja().reabrirMetaDeCarreira(meta.id) } }); };
  return <section className="ds-moldura" aria-labelledby={id}>
    <h2 id={id} className="ds-titulo-ornado">{meta.nome}</h2>
    {porque && <p className="carr-texto">{porque}</p>}
    {(ate || passos.length > 0) && <p className="liceu-nota">{[ate && (ate < hoje ? `O prazo era ${dataCurta(ate)}` : `Até ${dataCurta(ate)}`), passos.length > 0 && `${feitos} de ${passos.length} ${passos.length === 1 ? 'passo' : 'passos'}`].filter(Boolean).join(' · ')}</p>}
    {passos.length > 0 && <ul className="liceu-lista liceu-fios carr-passos">{passos.map(passo => {
      const feito = passoFeito(passo, tarefas), noEncargo = tarefas.some(tarefa => tarefa.id === passo.tarefaId);
      return <LinhaDeMarcar key={passo.id} nome={passo.texto} detalhe={noEncargo && !feito ? 'Está nos encargos' : undefined} marcado={feito} aoMarcar={() => marcar(passo.id, !feito)}>
        {!feito && !noEncargo && <button type="button" className="ds-elo" aria-label={`Pôr nos encargos: ${passo.texto}`} onClick={() => { loja().passoNosEncargos(meta.id, passo.id); toast.success('Está nos seus encargos.'); }}>Virar encargo</button>}
        <button type="button" className="carr-redondo" aria-label={`Tirar o passo: ${passo.texto}`} onClick={() => loja().tirarPasso(meta.id, passo.id)}><Trash2 size={16} aria-hidden="true" /></button>
      </LinhaDeMarcar>;
    })}</ul>}
    <form className="carr-novo-passo" onSubmit={evento => { evento.preventDefault(); acrescentar(); }}>
      <label className="ds-campo"><span className="sr-only">Novo passo de {meta.nome}</span><input value={novo} maxLength={LIMITES.nome} autoComplete="off" enterKeyHint="done" placeholder={passos.length ? 'Mais um passo' : 'O primeiro passo'} onChange={evento => { setNovo(evento.target.value); setErro(''); }} /></label>
      <button type="submit" className="ds-botao" data-tipo="secundario" aria-label="Acrescentar passo"><Plus size={18} aria-hidden="true" /></button>
    </form>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <div className="liceu-acoes liceu-acoes-centro">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => fechar('cumpri')}>Cheguei lá</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => fechar('soltei')}>Deixar de lado</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoAjustar}><Pencil size={16} aria-hidden="true" />Ajustar</button>
    </div>
  </section>;
}

function FolhaDaMeta({ meta, negocio, aoFechar, aoApagar }: { meta?: Meta; negocio: boolean; aoFechar: () => void; aoApagar: (meta: Meta) => void }) {
  const [nome, setNome] = useState(meta?.nome ?? ''), [porque, setPorque] = useState(meta?.carreira.porque ?? ''), [ate, setAte] = useState(meta?.carreira.ate ?? ''), [erro, setErro] = useState('');
  const salvar = () => { const falha = tentar(() => useAppStore.getState().guardarMetaDeCarreira({ nome, porque, ate, negocio }, meta?.id)); setErro(falha); if (!falha) aoFechar(); };
  return <Folha titulo={meta ? 'Ajustar meta' : 'Nova meta'} descricao="Os passos entram depois, um por um." aoFechar={aoFechar}>
    <form className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <label className="ds-campo"><span>Aonde quer chegar</span><input value={nome} maxLength={LIMITES.nome} autoComplete="off" placeholder={negocio ? 'Lançar o site da loja' : 'Coordenar uma equipe'} onChange={evento => { setNome(evento.target.value); setErro(''); }} /></label>
      <label className="ds-campo"><span>Por que isso importa (opcional)</span><textarea value={porque} maxLength={TEXTO_MAX} rows={3} onChange={evento => setPorque(evento.target.value)} /></label>
      <div className="ds-campo"><span>Até quando (opcional)</span><CampoDeData rotulo="Até quando" value={ate} vazio="Sem prazo" onChange={dia => { setAte(dia); setErro(''); }} /></div>
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar</button>
        {meta && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoApagar(meta)}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
    </form>
  </Folha>;
}
