import { useState } from 'react';
import { NotebookPen, Trash2, Undo2 } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { LIMITES, RESPOSTAS, SENTIRES, diarioDoAltar, type Feito, type Palpite } from '@/lib/altar/tipos';
import { somarDias } from '@/lib/temporal/ultima-vez';
import { useAppStore } from '@/stores/appStore';
import { EscolhaDoSentir, SelosDosElementos } from './comum';
import { fazer } from './fazer';
import { FeitoComIntencao } from './Intencoes';
import { MagnumOpus } from './Opus';
import { Sombras } from './Sombras';

const POR_VEZ = 30;
/** A Lua do dia sai da data, pela mesma conta da Astrologia: nada a guardar. */
const luaDoDia = (dia: string) => lunarSnapshot(new Date(`${dia}T12:00:00`)).name;
const nomeDoDia = (dia: string, hoje: string) => dia === hoje ? 'Hoje' : dia === somarDias(hoje, -1) ? 'Ontem' : dataCurta(dia);

/** O diário: o que foi feito e os palpites, do mais novo para o mais antigo. */
export function Diario({ hoje, aoFazer }: { hoje: string; aoFazer: (ritualId: string) => void }) {
  const registros = useAppStore(state => state.altarRegistros), [aberto, setAberto] = useState<Feito | null>(null), [quantos, setQuantos] = useState(POR_VEZ), [pedir, confirmacao] = useConfirmar();
  const diario = diarioDoAltar(registros), visiveis = diario.slice(0, quantos), dias = [...new Set(visiveis.map(item => item.dia))];
  const apagarPalpite = (item: Palpite) => pedir({ titulo: 'Apagar este palpite?', texto: 'Ele sai do diário.', acao: 'Apagar', aoConfirmar: () => useAppStore.getState().removerDoDiarioDoAltar(item.id) });
  if (!diario.length) return <><section className="ds-moldura"><div className="ds-convite">
    <span className="ds-convite-medalhao"><NotebookPen aria-hidden="true" /></span>
    <h2>Um diário só seu</h2>
    <p>O que você fizer e os palpites que anotar aparecem aqui. Só você vê.</p>
  </div></section><Sombras aoFazer={aoFazer} /><MagnumOpus aoFazer={aoFazer} /><FeitoComIntencao hoje={hoje} /></>;
  return <><section className="ds-moldura" aria-labelledby="altar-diario">
    <h2 id="altar-diario" className="ds-titulo-ornado">Diário</h2>
    {dias.map(dia => <section key={dia} className="altar-dia" aria-label={nomeDoDia(dia, hoje)}>
      <h3>{nomeDoDia(dia, hoje)} <small>{luaDoDia(dia)}</small></h3>
      <ul className="liceu-lista liceu-fios">{visiveis.filter(item => item.dia === dia).map(item => <li key={item.id} className="altar-registro">
        {item.kind === 'feito' ? <button type="button" className="altar-pratica" onClick={() => setAberto(item)}>
          <span className="altar-registro-topo"><strong>{item.nome}</strong><SelosDosElementos elementos={item.elementos} /></span>
          <small>{[item.intencao, SENTIRES.find(sentir => sentir.id === item.sentir)?.nome].filter(Boolean).join(' · ') || 'Abrir'}</small>
          {item.nota && <span className="altar-nota">{item.nota}</span>}
          {item.retorno && <span className="altar-nota">Depois: {item.retorno.texto}</span>}
        </button> : <>
          <p><strong>Palpite.</strong> {item.texto}</p>
          <div className="altar-botoes">
            <div className="ds-fichas ds-fichas--linha" role="group" aria-label={`Fez sentido? ${item.texto}`}>{RESPOSTAS.map(resposta => <button key={resposta.id} type="button" aria-pressed={item.conferido?.resposta === resposta.id} onClick={() => fazer(() => useAppStore.getState().conferirPalpite(item.id, item.conferido?.resposta === resposta.id ? null : resposta.id))}>{resposta.nome}</button>)}</div>
            <button type="button" className="ds-botao" data-tipo="fantasma" aria-label="Apagar palpite" onClick={() => apagarPalpite(item)}><Trash2 size={16} aria-hidden="true" /></button>
          </div>
        </>}
      </li>)}</ul>
    </section>)}
    {diario.length > quantos && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-elo" onClick={() => setQuantos(quantos + POR_VEZ)}>Ver mais</button></div>}
    {aberto && <FolhaDoFeito feito={aberto} aoFechar={() => setAberto(null)} />}
    {confirmacao}
  </section><Sombras aoFazer={aoFazer} /><MagnumOpus aoFazer={aoFazer} /><FeitoComIntencao hoje={hoje} /></>;
}

function FolhaDoFeito({ feito, aoFechar }: { feito: Feito; aoFechar: () => void }) {
  const [intencao, setIntencao] = useState(feito.intencao ?? ''), [nota, setNota] = useState(feito.nota ?? ''), [sentir, setSentir] = useState(feito.sentir), [retorno, setRetorno] = useState(feito.retorno?.texto ?? ''), [erro, setErro] = useState(''), [pedir, confirmacao] = useConfirmar();
  const salvar = () => { const falha = tentar(() => useAppStore.getState().updateFeito(feito.id, { intencao, nota, sentir, retorno })); setErro(falha); if (!falha) aoFechar(); };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{feito.nome}</SheetTitle><SheetDescription>{feito.minutos ? `${feito.minutos} min. ` : ''}Volte quando quiser para contar o que aconteceu depois.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Intenção</span><input value={intencao} maxLength={LIMITES.nome} onChange={e => setIntencao(e.target.value)} /></label>
        <label className="ds-campo"><span>Nota</span><textarea rows={3} maxLength={LIMITES.nota} value={nota} onChange={e => setNota(e.target.value)} /></label>
        <EscolhaDoSentir valor={sentir} aoMudar={setSentir} />
        <label className="ds-campo"><span>O que aconteceu depois</span><textarea rows={3} maxLength={LIMITES.nota} value={retorno} onChange={e => setRetorno(e.target.value)} /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {feito.paga && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: 'Você não fez?', texto: `"${feito.nome}" sai do diário e os pontos deste registro saem também.`, acao: 'Não fiz', aoConfirmar: () => { useAppStore.getState().desmarcarNoAltar(feito.id); aoFechar(); } })}><Undo2 size={16} aria-hidden="true" />Não fiz</button>}
          <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: 'Apagar do diário?', texto: `"${feito.nome}" e a nota deste dia saem do diário.${feito.paga ? ' Os pontos ficam. Se você não fez, use "Não fiz".' : ''}`, acao: 'Apagar', aoConfirmar: () => { useAppStore.getState().removerDoDiarioDoAltar(feito.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button>
        </div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}
