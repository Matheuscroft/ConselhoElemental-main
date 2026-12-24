import { useState } from 'react';
import { Check, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { Campo } from '@/components/liceu/Campo';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePassos } from '@/components/ui/usePassos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { CATEGORIAS_DE_PECA, CUIDADOS_DA_PECA, ESTACOES_DA_PECA, OCASIOES, SAIDAS, diasSemUsar, nomeNaLista, type CuidadoDaPeca } from '@/lib/espelho/guarda-roupa';
import { arrumarNoVarao, diasComPecas } from '@/lib/espelho/roupas';
import type { Desejo, Look, Peca } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { FotoDoEspelho } from './Fotos';
import { FilaDeRetratos, RetratoDaPeca } from './RetratoDaPeca';
import { Escolha, Janela } from './roupa-comum';
import { reais } from './Servicos';
import './espelho-vivo.css';
import './guarda-roupa.css';

/** Quantos dias aparecem antes de "Ver todos". */
const POUCOS = 5;
function OsDias({ titulo, dias }: { titulo: string; dias: readonly string[] }) {
  const [todos, setTodos] = useState(false);
  return <section className="ev-vezes"><h3>{titulo}</h3><ul className="ev-datas">{(todos ? dias : dias.slice(0, POUCOS)).map(dia => <li key={dia}>{dataCurta(dia)}</li>)}</ul>
    {dias.length > POUCOS && !todos && <button type="button" className="ds-elo" onClick={() => setTodos(true)}>Ver os {dias.length} dias</button>}</section>;
}
const Numeros = ({ lista }: { lista: ReadonlyArray<readonly [string | number, string]> }) => <dl className="ev-numeros">{lista.map(([valor, nome]) => <div key={nome}><dd>{valor}</dd><dt>{nome}</dt></div>)}</dl>;

interface DaPeca { peca: Peca; /** Como ela está, em palavras. */ estado: string; atencao: boolean; usadaHoje: boolean; cuidando: boolean; aoFechar: () => void; aoUsar: () => void; aoCuidar: () => void; aoSair: () => void; aoAjustar: () => void }
/** A ficha de uma peça: quanto ela é usada, em que looks aparece e o que dá para fazer com ela. */
export function FichaDaPeca({ peca, estado, atencao, usadaHoje, cuidando, aoFechar, aoUsar, aoCuidar, aoSair, aoAjustar }: DaPeca) {
  const itens = useAppStore(state => state.espelhoItens), hoje = dailyDateKey(new Date()), dias = diasComPecas(itens, [peca.id]), looks = itens.filter((item): item is Look => item.kind === 'look' && item.pecaIds.includes(peca.id));
  const compra = [peca.onde, peca.compradaEm && dataCurta(peca.compradaEm)].filter(Boolean).join(', '), desde = dias[0] ? diasSemUsar(dias[0], hoje) : null;
  return <Janela aoFechar={aoFechar} className="ev-ficha">
    <DialogHeader className="ev-ficha-topo">
      <RetratoDaPeca peca={peca} tamanho="grande" />
      <DialogTitle>{peca.nome}</DialogTitle>
      <DialogDescription>{[nomeNaLista(CATEGORIAS_DE_PECA, peca.categoria), peca.cor, nomeNaLista(OCASIOES, peca.ocasiao), nomeNaLista(ESTACOES_DA_PECA, peca.estacao)].filter(Boolean).join(' · ')}</DialogDescription>
    </DialogHeader>
    <p className="ev-estado" data-atencao={atencao || undefined}>{estado}</p>
    <Numeros lista={[[dias.length, dias.length === 1 ? 'vez usada' : 'vezes usada'], [desde ?? '–', desde === 1 ? 'dia desde a última' : 'dias desde a última'], [looks.length, looks.length === 1 ? 'look com ela' : 'looks com ela']]} />
    <div className="ev-ficha-acoes">
      <button type="button" className="ds-botao" data-tipo="primario" disabled={usadaHoje} onClick={aoUsar}><Check size={18} aria-hidden="true" />{usadaHoje ? 'Usada hoje' : 'Usei hoje'}</button>
      <button type="button" className="ds-botao" data-tipo="secundario" disabled={cuidando} onClick={aoCuidar}>{cuidando ? 'Já mandou' : 'Mandar cuidar'}</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoSair}>Saiu do armário</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoAjustar}><Pencil size={16} aria-hidden="true" />Ajustar</button>
    </div>
    {looks.length > 0 && <section className="ev-vezes"><h3>Vai junto com</h3><ul className="gr-juntos">{looks.map(look => <li key={look.id}><FilaDeRetratos pecas={arrumarNoVarao(itens.filter((item): item is Peca => item.kind === 'peca' && look.pecaIds.includes(item.id)))} ate={4} /><span>{look.nome}</span></li>)}</ul></section>}
    {dias.length > 0 && <OsDias titulo="Os dias em que você usou" dias={dias} />}
    {compra && <p className="ev-nota gr-compra">Comprada: {compra}</p>}
    {peca.foto && <section className="ev-vezes"><h3>A foto</h3><FotoDoEspelho foto={peca.foto} alt={`Foto de ${peca.nome}`} /></section>}
  </Janela>;
}

export function FichaDoLook({ look, pecas, usadoHoje, aoFechar, aoUsar, aoAjustar, aoAbrirPeca }: { look: Look; pecas: readonly Peca[]; usadoHoje: boolean; aoFechar: () => void; aoUsar: () => void; aoAjustar: () => void; aoAbrirPeca: (id: string) => void }) {
  const itens = useAppStore(state => state.espelhoItens), dias = diasComPecas(itens, look.pecaIds);
  return <Janela aoFechar={aoFechar} className="ev-ficha">
    <DialogHeader className="ev-ficha-topo">
      <FilaDeRetratos pecas={pecas} />
      <DialogTitle>{look.nome}</DialogTitle>
      <DialogDescription>{pecas.length === 1 ? '1 peça' : `${pecas.length} peças`} · {dias.length === 0 ? 'ainda não usado junto' : dias.length === 1 ? 'usado 1 vez' : `usado ${dias.length} vezes`}</DialogDescription>
    </DialogHeader>
    <div className="ev-ficha-acoes">
      <button type="button" className="ds-botao" data-tipo="primario" disabled={usadoHoje} onClick={aoUsar}><Check size={18} aria-hidden="true" />{usadoHoje ? 'Usado hoje' : 'Usei hoje'}</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoAjustar}><Pencil size={16} aria-hidden="true" />Ajustar</button>
    </div>
    <ul className="ev-lista ev-lista-produtos">{pecas.map(peca => <li key={peca.id}><button type="button" className="ev-abrir" onClick={() => aoAbrirPeca(peca.id)}><RetratoDaPeca peca={peca} /><span><strong>{peca.nome}</strong><small>{peca.saida ? 'Saiu do armário' : nomeNaLista(CATEGORIAS_DE_PECA, peca.categoria)}</small></span></button></li>)}</ul>
    {look.foto && <section className="ev-vezes"><h3>A foto</h3><FotoDoEspelho foto={look.foto} alt={`Foto do look ${look.nome}`} /></section>}
    {dias.length > 0 && <OsDias titulo="Os dias em que você usou" dias={dias} />}
  </Janela>;
}

/** Costureira, lavanderia ou sapateiro: vira um encargo com data. */
export function FolhaDoCuidado({ peca, aoFechar, aoCriar }: { peca: Peca; aoFechar: () => void; aoCriar: () => void }) {
  const hoje = dailyDateKey(new Date()), { falha, setFalha, raiz } = usePassos(), [cuidado, setCuidado] = useState<CuidadoDaPeca>(peca.categoria === 'calcado' ? 'sapateiro' : 'costureira'), [dia, setDia] = useState(hoje);
  const salvar = () => { const erro = tentar(() => useAppStore.getState().pedirCuidadoDaPeca(peca.id, cuidado, dia)); if (erro) setFalha({ campo: 'dia', mensagem: erro }); else aoCriar(); };
  return <Janela aoFechar={aoFechar}>
    <DialogHeader><DialogTitle>Mandar cuidar</DialogTitle><DialogDescription className="sr-only">Quem vai cuidar da peça e até quando.</DialogDescription></DialogHeader>
    <form ref={raiz} className="liceu-form" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
      <p className="ev-escolhido"><RetratoDaPeca peca={peca} /><strong>{peca.nome}</strong></p>
      <Escolha rotulo="Quem vai cuidar" opcoes={CUIDADOS_DA_PECA} valor={cuidado} aoMudar={valor => { if (valor) setCuidado(valor); }} />
      <Campo nome="dia" falha={falha}>{marca => <label className="ds-campo" {...marca}><span>Até quando</span><CampoDeData rotulo="Até quando" value={dia} min={hoje} required onChange={valor => { setDia(valor); setFalha(null); }} /><small>Vira um encargo, que paga como qualquer encargo quando você concluir.</small></label>}</Campo>
      <div className="ds-folha-pe liceu-pe">
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoFechar}>Cancelar</button>
        <button type="submit" className="ds-botao" data-tipo="primario">Criar encargo</button>
      </div>
    </form>
  </Janela>;
}

const PARA_ONDE = { doada: 'Foi para outra pessoa', vendida: 'Rendeu um dinheiro', guardada: 'Está em outro lugar, por enquanto' } as const;
/** O que fazer com uma peça que não se usa mais, ou que já foi embora. */
export function FolhaDaSaida({ peca, parada, cuidando, separada, aoFechar, aoSeparar, aoSair, aoCuidar, aoUsar }: { peca: Peca; /** Já está em "Para doar", nas Listas. */ separada: boolean; aoSeparar: () => void; /** Há quantos dias está parada. */ parada?: number; cuidando: boolean; aoFechar: () => void; aoSair: (saida: (typeof SAIDAS)[number]['id']) => void; aoCuidar: () => void; aoUsar: () => void }) {
  return <Janela aoFechar={aoFechar} className="ev-ficha">
    <DialogHeader className="ev-ficha-topo">
      <RetratoDaPeca peca={peca} tamanho="grande" />
      <DialogTitle>{peca.nome}</DialogTitle>
      <DialogDescription>{parada ? `Parada há ${parada} dias. A decisão é sua.` : 'O que aconteceu com ela?'}</DialogDescription>
    </DialogHeader>
    <div className="ev-pessoas"><button type="button" onClick={aoSeparar}><span><strong>{separada ? 'Não vou mais doar' : 'Separar para doar'}</strong><small>{separada ? 'Sai da lista e continua no armário' : 'Vai para a lista “Para doar” e fica no armário até a entrega'}</small></span></button>{SAIDAS.map(saida => <button key={saida.id} type="button" onClick={() => aoSair(saida.id)}><span><strong>{saida.nome}</strong><small>{PARA_ONDE[saida.id]}</small></span></button>)}</div>
    {parada !== undefined && <div className="ev-ficha-acoes">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoUsar}>Usei hoje</button>
      <button type="button" className="ds-botao" data-tipo="secundario" disabled={cuidando} onClick={aoCuidar}>Consertar</button>
    </div>}
    <p className="ev-oferta">Doada, vendida ou guardada, ela sai das listas, o histórico fica e dá para trazer de volta.</p>
  </Janela>;
}

export function FichaDoDesejo({ desejo, aoFechar, aoComprar, aoTirar }: { desejo: Desejo; aoFechar: () => void; aoComprar: () => void; aoTirar: () => void }) {
  return <Janela aoFechar={aoFechar} className="ev-ficha">
    <DialogHeader className="ev-ficha-topo">
      <RetratoDaPeca peca={desejo} tamanho="grande" />
      <DialogTitle>{desejo.nome}</DialogTitle>
      <DialogDescription>{[nomeNaLista(CATEGORIAS_DE_PECA, desejo.categoria), desejo.preco ? reais(desejo.preco) : null, `na lista desde ${dataCurta(desejo.cadastro)}`].filter(Boolean).join(' · ')}</DialogDescription>
    </DialogHeader>
    <div className="ev-ficha-acoes">
      <button type="button" className="ds-botao ev-larga" data-tipo="primario" onClick={aoComprar}><Check size={18} aria-hidden="true" />Comprei</button>
      {desejo.link && <a className="ds-botao" data-tipo="secundario" href={desejo.link} target="_blank" rel="noreferrer noopener"><ExternalLink size={16} aria-hidden="true" />Abrir o link</a>}
      <button type="button" className={`ds-botao${desejo.link ? '' : ' ev-larga'}`} data-tipo="fantasma" onClick={aoTirar}><Trash2 size={16} aria-hidden="true" />Desistir</button>
    </div>
    <p className="ev-oferta">Ao comprar, ela vai para o armário. Não paga pontos nem lança gasto.</p>
  </Janela>;
}
