import { useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { calcularMapa, type Mapa } from '@/lib/astrologia/mapa';
import { mapaPronto } from '@/lib/astrologia/nascimento';
import { chegadas, compararMapas, lerPessoa, type Ligacao, type Pessoa } from '@/lib/astrologia/relacoes';
import { grauNoSigno, SIGNOS } from '@/lib/astrologia/zodiaco';
import { juntarAspectos, type Aspecto, type CorpoComAspecto } from '@/lib/astrologia/aspectos';
import { useAppStore } from '@/stores/appStore';
import { CadastroDoNascimento } from './CadastroDoNascimento';
import { GlifoAstro, GlifoSigno, GlifoAspecto } from './Glifos';
import { itemDaChegada, itemDaLigacao, tituloDaChegada, tituloDaLigacao, type Item } from './itens';
import { Leitura } from './Leitura';
import { ListaDeAspectos, ListaDeAstros, Secao } from './Listas';
import { Roda } from './Roda';
import { useAstrologia } from './useAstrologia';

const POUCOS = 5;

/** O signo do Sol e da Lua em uma linha; sem a hora, os dois possíveis quando o astro trocou naquele dia. */
const signoDe = (mapa: Mapa, id: 'sol' | 'lua'): string => {
  const astro = mapa.astros.find(a => a.id === id)!;
  return astro.signosPossiveis ? astro.signosPossiveis.map(s => SIGNOS[s]).join(' ou ') : grauNoSigno(astro.longitude).nome;
};

export function Relacoes() {
  const guardadas = useAppStore(state => state.pessoasDoAstrolabio);
  const pessoas = useMemo(() => (guardadas ?? []).map(lerPessoa).filter((p): p is Pessoa => !!p), [guardadas]);
  const [vista, setVista] = useState<{ tipo: 'lista' } | { tipo: 'pessoa' | 'editar'; id: string } | { tipo: 'nova' }>({ tipo: 'lista' });
  const pessoa = 'id' in vista ? pessoas.find(p => p.id === vista.id) : undefined;
  const paraLista = () => setVista({ tipo: 'lista' });

  if (vista.tipo === 'nova' || (vista.tipo === 'editar' && pessoa)) {
    return <div className="astro-aba">
      <CadastroDoNascimento
        key={pessoa?.id ?? 'nova'}
        dados={pessoa ?? {}}
        nascimento={pessoa?.nascimento ?? null}
        pessoa={{ apelido: pessoa?.apelido ?? '' }}
        onSalvar={(data, novos, apelido) => {
          const id = pessoa?.id ?? crypto.randomUUID();
          useAppStore.getState().salvarPessoa({ ...novos, id, apelido, nascimento: data });
          setVista({ tipo: 'pessoa', id });
        }}
        onCancelar={() => setVista(pessoa ? { tipo: 'pessoa', id: pessoa.id } : { tipo: 'lista' })}
      />
    </div>;
  }

  if (vista.tipo === 'pessoa' && pessoa) {
    return <VistaDaPessoa pessoa={pessoa} onVoltar={paraLista} onEditar={() => setVista({ tipo: 'editar', id: pessoa.id })} />;
  }

  return <div className="astro-aba">
    {pessoas.length === 0 ? <div className="ds-convite">
      <i className="ds-convite-medalhao" aria-hidden="true"><Users size={28} /></i>
      <p>Compare o seu mapa com o de outra pessoa: onde há afinidade e onde há atrito. Não existe nota de compatibilidade.</p>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setVista({ tipo: 'nova' })}>Adicionar pessoa</button>
    </div> : <p>Compare o seu mapa com o de outra pessoa: onde há afinidade e onde há atrito. Não existe nota de compatibilidade.</p>}
    {pessoas.length > 0 && <ul className="astro-lista">{pessoas.map(p => {
      const mapa = calcularMapa(p.nascimento!, p)!;
      return <li key={p.id}><button type="button" onClick={() => setVista({ tipo: 'pessoa', id: p.id })}>
        <GlifoAstro astro="sol" />
        <span className="astro-lista-nome">{p.apelido}</span>
        <span className="astro-lista-valor"><small>Sol em {signoDe(mapa, 'sol')}</small><small>Lua em {signoDe(mapa, 'lua')}</small></span>
      </button></li>;
    })}</ul>}
    {pessoas.length > 0 && <div className="astro-acoes"><button type="button" data-tipo="secundario" className="ds-botao" onClick={() => setVista({ tipo: 'nova' })}>Adicionar pessoa</button></div>}
  </div>;
}

function VistaDaPessoa({ pessoa, onVoltar, onEditar }: { pessoa: Pessoa; onVoltar: () => void; onEditar: () => void }) {
  const { dados, nascimento } = useAstrologia();
  const meu = useMemo(() => nascimento && mapaPronto(dados, nascimento) ? calcularMapa(nascimento, dados) : null, [dados, nascimento]);
  const dele = useMemo(() => calcularMapa(pessoa.nascimento!, pessoa)!, [pessoa]);
  const comparacao = useMemo(() => meu ? compararMapas(meu, dele) : null, [meu, dele]);
  const [aberto, setAberto] = useState<Item | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const { apelido } = pessoa;
  const naMinha = meu ? chegadas(dele, meu) : [];
  const naDele = meu ? chegadas(meu, dele) : [];
  const abrirLigacao = (l: Ligacao) => setAberto(itemDaLigacao(l, apelido));

  const celula = (mapa: Mapa | null, linha: 'sol' | 'lua' | 'asc') => {
    if (!mapa) return '—';
    if (linha === 'asc') return mapa.angulos ? <span><GlifoSigno signo={grauNoSigno(mapa.angulos.ascendente).signo} size={14} />{grauNoSigno(mapa.angulos.ascendente).nome}</span> : 'sem a hora';
    return signoDe(mapa, linha);
  };

  return <div className="astro-aba">
    <div className="astro-acoes"><button type="button" className="astro-link" onClick={onVoltar}>← Todas as pessoas</button></div>
    <table className="astro-dois">
      <caption className="sr-only">Sol, Lua e Ascendente seus e de {apelido}</caption>
      <thead><tr><td /><th scope="col">Você</th><th scope="col">{apelido}</th></tr></thead>
      <tbody>{([['sol', 'Sol'], ['lua', 'Lua'], ['asc', 'Ascendente']] as const).map(([linha, nome]) => <tr key={linha}>
        <th scope="row">{nome}</th><td>{celula(meu, linha)}</td><td>{celula(dele, linha)}</td>
      </tr>)}</tbody>
    </table>

    {!comparacao && <p className="astro-aviso">Para comparar, cadastre primeiro o seu mapa na aba "Meu mapa".</p>}
    {comparacao && (!meu!.angulos || !dele.angulos) && <p className="astro-aviso">Sem a hora de nascimento de um lado, a Lua, o Ascendente e o Meio do Céu desse lado ficam de fora da comparação.</p>}
    {comparacao && <>
      <Secao titulo="Afinidades"><Ligacoes ligacoes={comparacao.afinidades} apelido={apelido} onAbrir={abrirLigacao} /></Secao>
      <Secao titulo="Encontros"><Ligacoes ligacoes={comparacao.encontros} apelido={apelido} onAbrir={abrirLigacao} /></Secao>
      <Secao titulo="Tensões"><Ligacoes ligacoes={comparacao.tensoes} apelido={apelido} onAbrir={abrirLigacao} /></Secao>
    </>}

    {(naMinha.length > 0 || naDele.length > 0) && <Secao titulo="Onde um chega no outro">
      <ul className="astro-lista">{[...naMinha.map(c => ({ c, doOutro: true })), ...naDele.map(c => ({ c, doOutro: false }))].map(({ c, doOutro }) => <li key={`${doOutro}-${c.astro}`}>
        <button type="button" onClick={() => setAberto(itemDaChegada(c, apelido, doOutro))}>
          <GlifoAstro astro={c.astro} />
          <span className="astro-lista-nome">{tituloDaChegada(c, apelido, doOutro)}</span>
          <span />
        </button>
      </li>)}</ul>
    </Secao>}

    <details className="astro-outro">
      <summary>Mapa de {apelido}</summary>
      <div>
        <Roda astros={dele.astros} pontos={dele.pontos} aspectos={juntarAspectos<Aspecto<CorpoComAspecto> & { incerto: boolean }>(dele.aspectos, dele.aspectosDosPontos)} angulos={dele.angulos} onAbrir={setAberto}
          descricao={`Roda do mapa de ${apelido}. A mesma informação está nas listas abaixo.`} />
        <ListaDeAstros astros={dele.astros} pontos={dele.pontos} onAbrir={setAberto} />
        <ListaDeAspectos aspectos={juntarAspectos<Aspecto<CorpoComAspecto> & { incerto: boolean }>(dele.aspectos, dele.aspectosDosPontos)} onAbrir={setAberto} />
      </div>
    </details>

    <div className="astro-acoes">
      <button type="button" data-tipo="secundario" className="ds-botao" onClick={onEditar}>Alterar</button>
      <button type="button" className="astro-link astro-perigo" onClick={() => setConfirmando(true)}>Apagar {apelido}</button>
    </div>

    <Leitura item={aberto} doCeu onClose={() => setAberto(null)} />
    <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
      <AlertDialogContent className="elemental-system">
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar {apelido}?</AlertDialogTitle>
          <AlertDialogDescription>Os dados de nascimento dessa pessoa saem deste aparelho e da sua conta. Não dá para desfazer.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction data-tipo="perigo" onClick={() => { onVoltar(); useAppStore.getState().apagarPessoa(pessoa.id); }}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}

function Ligacoes({ ligacoes, apelido, onAbrir }: { ligacoes: readonly Ligacao[]; apelido: string; onAbrir: (l: Ligacao) => void }) {
  const [todas, setTodas] = useState(false);
  if (!ligacoes.length) return <p className="astro-nota">Nenhuma dentro da tolerância.</p>;
  return <>
    <ul className="astro-lista">{(todas ? ligacoes : ligacoes.slice(0, POUCOS)).map(l => <li key={`${l.meu}-${l.dele}`}>
      <button type="button" onClick={() => onAbrir(l)}>
        <GlifoAspecto tipo={l.tipo} size={18} />
        <span className="astro-lista-nome">{tituloDaLigacao(l, apelido)}</span>
        <span />
      </button>
    </li>)}</ul>
    {/* Sem contagem: três listas com números lado a lado virariam uma nota. */}
    {ligacoes.length > POUCOS && <div className="astro-acoes"><button type="button" className="astro-link" onClick={() => setTodas(!todas)}>{todas ? 'Mostrar menos' : 'Ver todas'}</button></div>}
  </>;
}
