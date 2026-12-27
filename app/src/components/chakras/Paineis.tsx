import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Flower2, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { CHAKRAS, chakraPorId } from '@/lib/chakras/chakras';
import { ESTADOS, comparar, type LeituraDosChakras } from '@/lib/chakras/leitura';
import { PRATICAS, type PraticaDosChakras } from '@/lib/chakras/praticas';
import { AoLado } from './Paralelos';
import { dataCurta, dataPorExtenso, hora } from './datas';
import { Rosacea } from './Rosacea';

const DO_ALTO = [...CHAKRAS].reverse();

/** O que mudou desde a leitura anterior, chakra por chakra, sem dizer se melhorou. */
export function Mudancas({ leitura, anterior }: { leitura: LeituraDosChakras; anterior: LeituraDosChakras }) {
  const mudaram = comparar(leitura, anterior).filter(item => item.antes !== item.agora);
  const quando = leitura.dia === anterior.dia ? `das ${hora(anterior.feitaEm)}` : `de ${dataPorExtenso(anterior.dia)}`;
  return <section className="ds-moldura chak-mudancas" aria-label="O que mudou">
    <h2 className="ds-titulo-ornado">Desde a leitura {quando}</h2>
    {mudaram.length ? <ul>{mudaram.map(({ chakra, antes, agora }) => <li key={chakra}>
      <Rosacea chakra={chakra} estado={antes} /><ArrowRight size={16} aria-hidden="true" /><Rosacea chakra={chakra} estado={agora} />
      <span><strong>{chakraPorId(chakra)!.nome}</strong><small>Era {ESTADOS[antes].toLowerCase()}, agora {ESTADOS[agora].toLowerCase()}</small></span>
    </li>)}</ul> : <p className="chak-nota">Os sete estão como estavam.</p>}
  </section>;
}

/** Uma janela estreita por leitura, da mais antiga à mais nova. Uma fica aberta, com os nomes; as outras viram frestas. */
function Janelas({ leituras, aberta, aoAbrir }: { leituras: readonly LeituraDosChakras[]; aberta: string; aoAbrir: (id: string) => void }) {
  const trilho = useRef<HTMLOListElement>(null);
  const emOrdem = [...leituras].reverse();
  // Chega mostrando a mais nova, que fica no fim do trilho.
  useEffect(() => { const no = trilho.current; if (no) no.scrollLeft = no.scrollWidth; }, []);
  return <ol ref={trilho} className="chak-janelas" tabIndex={0} aria-label="Leituras, da mais antiga à mais nova">
    {emOrdem.map((leitura, i) => {
      const { dia, mes } = dataCurta(leitura.dia), abre = leitura.id === aberta, anterior = emOrdem[i - 1];
      return <li key={leitura.id} data-aberta={abre || undefined}>
        <button type="button" aria-expanded={abre} aria-label={`Leitura de ${dataPorExtenso(leitura.dia)}, ${hora(leitura.feitaEm)}`} onClick={() => aoAbrir(leitura.id)}>
          {DO_ALTO.map(chakra => <Rosacea key={chakra.id} chakra={chakra.id} estado={leitura.estados[chakra.id]} />)}
          <time dateTime={leitura.dia}>{dia}<br />{mes}</time>
        </button>
        {abre && <ul>{DO_ALTO.map(chakra => {
          const estado = leitura.estados[chakra.id], antes = anterior?.estados[chakra.id];
          return <li key={chakra.id}><strong>{chakra.nome}</strong><span>{ESTADOS[estado]}</span>{antes && antes !== estado && <small>era {ESTADOS[antes].toLowerCase()}</small>}</li>;
        })}</ul>}
      </li>;
    })}
  </ol>;
}

export function Historico({ leituras, aoApagar, aoApagarTodas, aoLer }: { leituras: readonly LeituraDosChakras[]; aoApagar: (id: string) => void; aoApagarTodas: () => void; aoLer: () => void }) {
  const [aApagar, setAApagar] = useState<LeituraDosChakras | 'todas' | null>(null);
  // Ao fechar a confirmação, o foco volta a quem a abriu; apagada a linha, fica no painel.
  const origem = useRef<HTMLElement | null>(null), painel = useRef<HTMLDivElement>(null);
  const pedir = (alvo: LeituraDosChakras | 'todas', botao: HTMLElement) => { origem.current = botao; setAApagar(alvo); };
  const devolverFoco = (evento: Event) => {
    evento.preventDefault();
    if (origem.current?.isConnected) origem.current.focus(); else painel.current?.focus();
  };
  const [escolhida, setAberta] = useState('');
  const aberta = leituras.find(item => item.id === escolhida) ?? leituras[0];
  const vazio = <div className="ds-convite">
    <i className="ds-convite-medalhao" aria-hidden="true"><Flower2 size={26} /></i>
    <p>Nenhuma leitura ainda. A primeira aparece aqui quando você concluir.</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={aoLer}>Fazer a leitura</button>
  </div>;
  return <div ref={painel} tabIndex={-1} className="chak-painel">
    {!leituras.length ? vazio : <>
    <p className="chak-nota">Da mais antiga à mais nova. Toque em uma janela para abrir.</p>
    <Janelas leituras={leituras} aberta={aberta.id} aoAbrir={setAberta} />
    <div className="chak-aberta">
      <div>
        <h2>{dataPorExtenso(aberta.dia)}</h2>
        <p className="chak-nota">{hora(aberta.feitaEm)}{aberta.foco && ` · foco: ${chakraPorId(aberta.foco)!.nome}`}</p>
      </div>
      <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Apagar a leitura de ${dataPorExtenso(aberta.dia)}, ${hora(aberta.feitaEm)}`} onClick={evento => pedir(aberta, evento.currentTarget)}><Trash2 size={18} aria-hidden="true" /></button>
      {aberta.nota && <p className="chak-nota-lida">{aberta.nota}</p>}
      <AoLado dia={aberta.dia} />
    </div>
    <button type="button" className="ds-elo" onClick={evento => pedir('todas', evento.currentTarget)}>Apagar todas as leituras</button>
    </>}
    <AlertDialog open={!!aApagar} onOpenChange={aberta => { if (!aberta) setAApagar(null); }}>
      <AlertDialogContent className="elemental-system" onCloseAutoFocus={devolverFoco}>
        <AlertDialogHeader>
          <AlertDialogTitle>{aApagar === 'todas' ? 'Apagar todas as leituras?' : 'Apagar esta leitura?'}</AlertDialogTitle>
          <AlertDialogDescription>{aApagar === 'todas' ? 'As respostas, os resultados e as notas saem deste aparelho e da conta. Não dá para desfazer.'
            : aApagar ? `A leitura de ${dataPorExtenso(aApagar.dia)} sai deste aparelho e da conta. Não dá para desfazer.` : ''}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction data-tipo="perigo" onClick={() => { if (aApagar === 'todas') aoApagarTodas(); else if (aApagar) aoApagar(aApagar.id); }}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}

/** As práticas anotadas, abaixo das leituras. Sem nenhuma, a seção não aparece. */
export function HistoricoDePraticas({ praticas, aoApagar, aoDesmarcar }: { praticas: readonly PraticaDosChakras[]; aoApagar: (id: string) => void; aoDesmarcar: (id: string) => void }) {
  const titulo = useRef<HTMLHeadingElement>(null), [tirar, setTirar] = useState<PraticaDosChakras | null>(null);
  const paga = !!tirar && 'paga' in tirar, concluir = (acao: (id: string) => void) => { if (tirar) acao(tirar.id); setTirar(null); titulo.current?.focus(); };
  if (!praticas.length) return null;
  return <section className="ds-moldura chak-painel" aria-label="Práticas anotadas">
    <h2 ref={titulo} tabIndex={-1} className="ds-titulo-ornado">Práticas</h2>
    <ul className="chak-praticas">
      {praticas.map(item => <li key={item.id}>
        <span>{PRATICAS[item.pratica]}, {item.minutos} min<small>{chakraPorId(item.chakra)!.nome} · {dataPorExtenso(item.dia)}, {hora(item.feitaEm)}</small></span>
        <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Apagar a prática de ${dataPorExtenso(item.dia)}, ${hora(item.feitaEm)}`}
          onClick={() => setTirar(item)}><Trash2 size={18} aria-hidden="true" /></button>
      </li>)}
    </ul>
    <AlertDialog open={!!tirar} onOpenChange={aberta => { if (!aberta) setTirar(null); }}>
      <AlertDialogContent className="elemental-system">
        <AlertDialogHeader>
          <AlertDialogTitle>Tirar esta prática do histórico?</AlertDialogTitle>
          <AlertDialogDescription>{paga ? 'Apagar tira do histórico e os pontos ficam. Se você não praticou, escolha "Não fiz": os pontos dela saem também.' : 'Ela sai do histórico.'}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          {paga && <AlertDialogAction data-tipo="secundario" onClick={() => concluir(aoDesmarcar)}>Não fiz</AlertDialogAction>}
          <AlertDialogAction data-tipo="perigo" onClick={() => concluir(aoApagar)}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>;
}

export const Apoio = () => <p className="chak-apoio">Precisa conversar? O CVV atende de graça, 24 horas, pelo telefone <a href="tel:188"><strong>188</strong></a> ou pelo chat em <a href="https://cvv.org.br" target="_blank" rel="noreferrer">cvv.org.br</a>. Em risco imediato, ligue 192 (SAMU).</p>;

export function Sobre() {
  return <div className="ds-moldura chak-sobre">
    <h1 tabIndex={-1}>Sobre os chakras</h1>
    <p>Os chakras vêm de tradições indianas de ioga e tantra. O sistema mais conhecido no Ocidente, com sete centros, se formou entre o fim do século XIX e o século XX.</p>
    <p>As cores do arco-íris e os temas psicológicos, como segurança ou expressão, são uma leitura ocidental moderna. Elas não estão nas fontes indianas. <Link className="ds-elo" to="/altar?kundalini=">Os canais e a serpente, no Altar</Link></p>
    <p>Pedras e comidas de cada chakra também são de hoje. As listas não concordam entre si, e por isso o app só mostra as que têm a cor dele.</p>
    <p>O elemento de cada um aparece só como tradição e não muda nada nas áreas do app.</p>
    <h2 className="ds-titulo-ornado">O que a leitura é</h2>
    <p>Um retrato das suas respostas sobre as últimas duas semanas, para você se observar. Os critérios são uma regra deste app, não uma medida validada.</p>
    <h2 className="ds-titulo-ornado">O que ela não é</h2>
    <p>Não é diagnóstico, não prevê nada e não cura. Se algo no corpo ou no ânimo preocupa, procure um profissional de saúde: nenhuma prática daqui substitui esse cuidado.</p>
    <p>Suas respostas ficam na sua conta e não aparecem em avisos nem no Santuário. A leitura não dá pontos. Respirar e meditar dão, quando você anota: cada prática paga uma vez por dia, em Água. Apagar do histórico não tira pontos.</p>
    <Apoio />
  </div>;
}
