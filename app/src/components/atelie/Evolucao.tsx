import { useContext, useState } from 'react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { apagarTrabalhos, enviarTrabalho, reduzirTrabalho, urlDoTrabalho } from '@/lib/atelie/foto';
import { midiasDe, obrasDe, type Arte, type Midia } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { useConfirmar } from '@/components/morada/useConfirmar';
import '@/pages/liceu.css';
import '@/pages/atelie.css';

/** Apaga do servidor fotos que deixaram de ser usadas. Sem internet, o arquivo só sobra. */
export function useDescartarFotosDoAtelie() {
  const conta = useContext(AccountConnectionContext);
  return (midias: readonly Pick<Midia, 'tipo' | 'ref'>[]) => {
    const fotos = midias.flatMap(item => item.tipo === 'foto' ? [item.ref] : []);
    if (!conta || !fotos.length) return;
    conta.account().then(({ client }) => apagarTrabalhos(client as unknown as ClienteDeArquivos, fotos)).catch(() => {});
  };
}

/** Os links e as fotos de uma obra ao longo do tempo, e a comparação lado a lado. Nada aqui paga. */
export function Evolucao({ arte, obraInicial }: { arte: Arte; /** Vindo da página de uma obra: já abre nela. */ obraInicial?: string }) {
  const conta = useContext(AccountConnectionContext);
  const itens = useAppStore(state => state.atelieItens);
  const descartar = useDescartarFotosDoAtelie();
  const obras = obrasDe(itens, arte.id);
  const [alvo, setAlvo] = useState(obraInicial || arte.id), [tipo, setTipo] = useState<'foto' | 'link'>('link');
  const [dia, setDia] = useState(dailyDateKey(new Date())), [titulo, setTitulo] = useState(''), [endereco, setEndereco] = useState('');
  const [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false), [pedir, confirmacao] = useConfirmar();
  const [escolhidas, setEscolhidas] = useState<readonly string[]>([]), [lado, setLado] = useState<Record<string, string>>({});
  const loja = useAppStore.getState();
  const dono = obras.find(obra => obra.id === alvo) ? alvo : arte.id;
  const midias = midiasDe(itens, dono);
  const falhou = (error: unknown) => setErro(error instanceof Error ? error.message : 'Não foi possível salvar.');

  const alternar = async (item: Midia) => {
    const sai = escolhidas.includes(item.id);
    const depois = sai ? escolhidas.filter(id => id !== item.id) : [...escolhidas.slice(-1), item.id];
    setEscolhidas(depois);
    for (const escolhida of depois) {
      const midia = midias.find(outra => outra.id === escolhida);
      if (!midia || midia.tipo !== 'foto' || lado[escolhida] || !conta) continue;
      try {
        const { client } = await conta.account();
        const url = await urlDoTrabalho(client as unknown as ClienteDeArquivos, midia.ref);
        if (url) setLado(antes => ({ ...antes, [escolhida]: url }));
        else setErro('Não foi possível abrir a foto. Confira a internet.');
      } catch (error) { falhou(error); }
    }
  };
  const juntarFoto = async (arquivo: File | undefined) => {
    if (!arquivo || !conta) return;
    setOcupado(true); setErro('');
    try {
      const foto = await reduzirTrabalho(arquivo);
      const { client, userId } = await conta.account();
      const enviada = await enviarTrabalho(client as unknown as ClienteDeArquivos, userId, foto);
      try { loja.addMidia(dono, { tipo: 'foto', dia, titulo, ref: enviada }); setTitulo(''); }
      catch (error) { descartar([{ tipo: 'foto', ref: enviada }]); throw error; }
    } catch (error) { falhou(error); } finally { setOcupado(false); }
  };
  const comparadas = escolhidas.map(id => midias.find(item => item.id === id)).filter((item): item is Midia => !!item);

  return <div className="liceu atelie liceu-form">
    {obras.length > 0 && <label className="ds-campo"><span>De qual obra</span><Seletor rotulo="De qual obra" value={dono} onChange={valor => { setAlvo(valor); setEscolhidas([]); }}
      opcoes={[{ valor: arte.id, rotulo: `${arte.nome} (geral)` }, ...obras.map(obra => ({ valor: obra.id, rotulo: obra.titulo }))]} /></label>}
    {midias.length === 0 && <p className="liceu-nota">Nada guardado ainda. Junte uma foto do trabalho ou o link de uma gravação, e volte depois para ver o quanto mudou.</p>}
    <ul className="liceu-lista" style={{ gap: 0 }}>{midias.map(item => <li key={item.id} className="liceu-linha">
      <label>{midias.filter(m => m.tipo === 'foto').length > 1 && item.tipo === 'foto' && <input type="checkbox" checked={escolhidas.includes(item.id)} onChange={() => void alternar(item)} aria-label="Comparar" />}
        {' '}{dataCurta(item.dia)} · {item.titulo || (item.tipo === 'foto' ? 'Foto' : 'Link')}{' '}
        {item.tipo === 'link' && <a className="ds-elo" href={item.ref} target="_blank" rel="noopener noreferrer">Abrir</a>}</label>
      <button type="button" className="ds-elo" aria-label={`Apagar ${item.titulo || item.tipo}`} onClick={() => pedir({
        titulo: item.tipo === 'foto' ? 'Apagar esta foto?' : 'Apagar este link?', texto: 'Não dá para desfazer.', acao: 'Apagar',
        aoConfirmar: () => { setErro(tentar(() => loja.removerMidia(item.id))); descartar([item]); setEscolhidas(antes => antes.filter(id => id !== item.id)); },
      })}>Apagar</button>
    </li>)}</ul>

    {comparadas.length > 0 && <div className="atelie-comparar" aria-label="Comparação">{comparadas.map(item => <figure key={item.id}>
      {lado[item.id] ? <img className="liceu-foto" src={lado[item.id]} alt={`Trabalho de ${dataCurta(item.dia)}`} /> : <p className="liceu-nota">Abrindo a foto…</p>}
      <figcaption>{dataCurta(item.dia)}{item.titulo ? ` · ${item.titulo}` : ''}</figcaption></figure>)}</div>}

    <form className="liceu-form" onSubmit={evento => {
      evento.preventDefault();
      if (tipo === 'link') { const falha = tentar(() => loja.addMidia(dono, { tipo, dia, titulo, ref: endereco })); setErro(falha); if (!falha) { setEndereco(''); setTitulo(''); } }
    }}>
      <div className="liceu-duas">
        <label className="ds-campo"><span>Guardar</span><Seletor rotulo="Guardar" value={tipo} onChange={valor => setTipo(valor as 'foto' | 'link')} opcoes={[{ valor: 'link', rotulo: 'Link (áudio, vídeo, página)' }, { valor: 'foto', rotulo: 'Foto do trabalho' }]} /></label>
        <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" value={dia} max={dailyDateKey(new Date())} required onChange={setDia} /></label>
      </div>
      <label className="ds-campo"><span>Nome (opcional)</span><input value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={120} placeholder="Primeira versão, ensaio de março…" /></label>
      {tipo === 'link'
        ? <><label className="ds-campo"><span>Endereço</span><input value={endereco} onChange={e => setEndereco(e.target.value)} inputMode="url" placeholder="https://" /></label>
          <button type="submit" className="ds-botao" data-tipo="secundario">Guardar link</button></>
        : conta
          ? <label className="ds-elo liceu-arquivo">{ocupado ? 'Enviando…' : 'Escolher a foto'}
            <input type="file" accept="image/*" className="sr-only" disabled={ocupado} aria-label="Foto do trabalho" onChange={e => { const arquivo = e.target.files?.[0]; e.target.value = ''; void juntarFoto(arquivo); }} /></label>
          : <p className="liceu-nota">Para juntar fotos, entre na sua conta. Links funcionam sem conta.</p>}
    </form>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {confirmacao}
  </div>;
}
