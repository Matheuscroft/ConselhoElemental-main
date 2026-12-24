/** Sigilos desenhados na tela e servidores, lembretes com nome, função e prazo (ADR-031, fase 4). */
import { useState } from 'react';
import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { estadoDoServidor, letrasDoSigilo, servidoresDe, sigilosDe, svgDoSigilo } from '@/lib/altar/camada';
import { LIMITES, type Servidor, type Sigilo } from '@/lib/altar/tipos';
import { somarDias } from '@/lib/temporal/ultima-vez';
import { useAppStore } from '@/stores/appStore';
import { DesenhoDoSigilo } from './DesenhoDoSigilo';
import { fazer } from './fazer';
import { QuadroDoSigilo } from './QuadroDoSigilo';

const loja = useAppStore.getState, NENHUM = 'nenhum';

const baixar = (sigilo: Sigilo) => {
  const url = URL.createObjectURL(new Blob([svgDoSigilo(sigilo.tracos)], { type: 'image/svg+xml' })), link = document.createElement('a');
  link.href = url; link.download = 'sigilo.svg'; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export function Sigilos() {
  const itens = useAppStore(state => state.altarItens), sigilos = sigilosDe(itens), [folha, setFolha] = useState<{ sigilo?: Sigilo } | null>(null);
  return <section className="ds-moldura" aria-labelledby="altar-sigilos">
    <h2 id="altar-sigilos" className="ds-titulo-ornado">Sigilos</h2>
    {sigilos.length > 0 ? <ul className="altar-sigilos">{sigilos.map(sigilo => <li key={sigilo.id}><button type="button" onClick={() => setFolha({ sigilo })}><DesenhoDoSigilo tracos={sigilo.tracos} /><strong>{sigilo.nome}</strong></button></li>)}</ul>
      : <p className="liceu-nota altar-quieto">Uma intenção que vira um símbolo desenhado por você.</p>}
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha({})}><Plus size={16} aria-hidden="true" />Desenhar um sigilo</button></div>
    {folha && <FolhaDoSigilo sigilo={folha.sigilo} aoFechar={() => setFolha(null)} />}
  </section>;
}

function FolhaDoSigilo({ sigilo, aoFechar }: { sigilo?: Sigilo; aoFechar: () => void }) {
  const [nome, setNome] = useState(sigilo?.nome ?? ''), [frase, setFrase] = useState(sigilo?.frase ?? ''), [tracos, setTracos] = useState<number[][]>(sigilo?.tracos ?? []), [erro, setErro] = useState(''), [pedir, confirmacao] = useConfirmar();
  const letras = letrasDoSigilo(frase);
  const salvar = () => { const falha = tentar(() => loja().guardarSigilo({ nome, frase, tracos }, sigilo?.id)); setErro(falha); if (!falha) aoFechar(); };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{sigilo ? sigilo.nome : 'Desenhar um sigilo'}</SheetTitle><SheetDescription>Escreva a intenção, junte as letras num desenho só ou desenhe o que vier.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>A intenção (opcional)</span><input value={frase} maxLength={LIMITES.texto} onChange={e => setFrase(e.target.value)} /></label>
        {letras && <p className="liceu-nota">Sem as letras repetidas: <strong className="altar-letras">{letras}</strong></p>}
        <QuadroDoSigilo tracos={tracos} aoMudar={setTracos} />
        <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {sigilo && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => baixar(sigilo)}><Download size={16} aria-hidden="true" />Baixar a imagem</button>}
          {sigilo && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Apagar "${sigilo.nome}"?`, texto: 'O desenho e a intenção saem. Não dá para desfazer.', acao: 'Apagar', aoConfirmar: () => { loja().removerDaCamada(sigilo.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}

/** Só os que estão valendo ou pedem para encerrar. `curto`: na aba Hoje, sem os encerrados nem o convite. */
export function Servidores({ hoje, curto = false }: { hoje: string; curto?: boolean }) {
  const itens = useAppStore(state => state.altarItens), sigilos = sigilosDe(itens), todos = servidoresDe(itens), vivos = todos.filter(item => !item.encerrado).sort((a, b) => a.ate.localeCompare(b.ate)), encerrados = todos.filter(item => item.encerrado);
  const [folha, setFolha] = useState<{ servidor?: Servidor } | null>(null);
  if (curto && !vivos.length) return null;
  return <section className="ds-moldura" aria-labelledby="altar-servidores">
    <h2 id="altar-servidores" className="ds-titulo-ornado">Servidores</h2>
    {vivos.length > 0 ? <ul className="liceu-lista liceu-fios">{vivos.map(item => { const sigilo = sigilos.find(outro => outro.id === item.sigiloId), acabou = estadoDoServidor(item, hoje) === 'encerrar'; return <li key={item.id} className="altar-linha altar-servidor">
      {sigilo && <DesenhoDoSigilo tracos={sigilo.tracos} />}
      <div><strong>{item.nome}</strong><small>{item.funcao}</small><small>{acabou ? 'O prazo dele chegou. Agradeça e encerre.' : `Até ${dataCurta(item.ate)}`}</small></div>
      <div className="altar-botoes">
        {(!curto || acabou) && <button type="button" className="ds-botao" data-tipo={acabou ? 'secundario' : 'fantasma'} aria-label={`Encerrar: ${item.nome}`} onClick={() => fazer(() => loja().encerrarServidor(item.id))}>Encerrar</button>}
        {!curto && <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Mudar: ${item.nome}`} onClick={() => setFolha({ servidor: item })}><Pencil size={16} aria-hidden="true" /></button>}
      </div>
    </li>; })}</ul> : <p className="liceu-nota altar-quieto">Um lembrete com nome, função e prazo para se encerrar.</p>}
    {!curto && <>
      {encerrados.length > 0 && <details className="altar-grupo"><summary>Encerrados <small>{encerrados.length}</small></summary><ul className="liceu-lista liceu-fios">{encerrados.map(item => <li key={item.id}><button type="button" className="altar-pratica" onClick={() => setFolha({ servidor: item })}><strong>{item.nome}</strong><small>{item.funcao}</small></button></li>)}</ul></details>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha({})}><Plus size={16} aria-hidden="true" />Criar um servidor</button></div>
      {folha && <FolhaDoServidor servidor={folha.servidor} hoje={hoje} aoFechar={() => setFolha(null)} />}
    </>}
  </section>;
}

function FolhaDoServidor({ servidor, hoje, aoFechar }: { servidor?: Servidor; hoje: string; aoFechar: () => void }) {
  const sigilos = sigilosDe(useAppStore(state => state.altarItens)), [pedir, confirmacao] = useConfirmar();
  const [nome, setNome] = useState(servidor?.nome ?? ''), [funcao, setFuncao] = useState(servidor?.funcao ?? ''), [ate, setAte] = useState(servidor && servidor.ate > hoje ? servidor.ate : somarDias(hoje, 28)), [sigiloId, setSigiloId] = useState(servidor?.sigiloId ?? NENHUM), [erro, setErro] = useState('');
  const salvar = () => {
    const entrada = { nome, funcao, ate, sigiloId: sigiloId === NENHUM ? undefined : sigiloId };
    const falha = tentar(() => { if (servidor) loja().updateServidor(servidor.id, entrada); else loja().addServidor(entrada); });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{servidor ? servidor.nome : 'Criar um servidor'}</SheetTitle><SheetDescription>Na magia do caos, uma ideia que você cria para uma função só. Aqui, ele lembra você dela até o dia que você escolher.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} /></label>
        <label className="ds-campo"><span>Função</span><textarea rows={2} maxLength={LIMITES.texto} value={funcao} onChange={e => setFuncao(e.target.value)} placeholder="Me lembrar de beber água antes do café" /></label>
        <label className="ds-campo"><span>Até quando</span><CampoDeData rotulo="Até quando" required min={somarDias(hoje, 1)} value={ate} onChange={setAte} /></label>
        {sigilos.length > 0 && <div className="ds-campo"><span>Sigilo (opcional)</span><Seletor rotulo="Sigilo" opcoes={[{ valor: NENHUM, rotulo: 'Nenhum' }, ...sigilos.map(item => ({ valor: item.id, rotulo: item.nome }))]} value={sigiloId} onChange={setSigiloId} /></div>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">{servidor?.encerrado ? 'Chamar de novo' : 'Salvar'}</button>
          {servidor && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Apagar "${servidor.nome}"?`, texto: 'Ele sai da lista. Não dá para desfazer.', acao: 'Apagar', aoConfirmar: () => { loja().removerDaCamada(servidor.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}
