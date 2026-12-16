import { useId, useRef, useState, type CSSProperties } from 'react';
import { Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { CHAKRAS, GESTOS, chakraPorId, type ChakraId } from '@/lib/chakras/chakras';
import { ESTADOS, comparar, gestosDoEstado, pedeCuidado, type LeituraDosChakras } from '@/lib/chakras/leitura';
import { PRATICAS, type PraticaDosChakras } from '@/lib/chakras/praticas';
import { AoLado, NoApp } from './Paralelos';
import { dataDaChave } from '@/lib/mare/registros';

export const dataPorExtenso = (dia: string) => dataDaChave(dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const corDe = (cor: string) => ({ '--chak-cor': cor }) as CSSProperties;

/** Os sete com o estado escrito; com uma leitura anterior, "antes → agora", sem dizer se melhorou. */
export function Resultado({ leitura, anterior }: { leitura: LeituraDosChakras; anterior?: LeituraDosChakras }) {
  const antes = anterior && new Map(comparar(leitura, anterior).map(item => [item.chakra, item.antes]));
  return <ul className="chak-estados">
    {CHAKRAS.map(chakra => <li key={chakra.id} style={corDe(chakra.cor)}>
      <span className="chak-ponto" data-estado={leitura.estados[chakra.id]} aria-hidden="true" />
      <strong>{chakra.nome}</strong>
      <span>{antes && <><span className="chak-antes">{ESTADOS[antes.get(chakra.id)!]}</span><span aria-hidden="true"> → </span><span className="sr-only">, agora </span></>}{ESTADOS[leitura.estados[chakra.id]]}</span>
    </li>)}
  </ul>;
}

export function Foco({ leitura, aoTrocar, aoPraticar }: { leitura: LeituraDosChakras; aoTrocar: (foco: ChakraId | null) => void; aoPraticar: (chakra: ChakraId) => void }) {
  const id = useId();
  const chakra = leitura.foco ? chakraPorId(leitura.foco) : undefined, estado = chakra && leitura.estados[chakra.id];
  const algumPede = CHAKRAS.some(item => pedeCuidado(leitura.estados[item.id]));
  return <section className="chak-foco" aria-labelledby={`${id}-titulo`} style={chakra ? corDe(chakra.cor) : undefined}>
    <h2 id={`${id}-titulo`}>{chakra ? `Seu foco: ${chakra.nome}` : 'Sem foco'}</h2>
    {chakra && estado ? <>
      <p className="chak-nota">{ESTADOS[estado]}. {pedeCuidado(estado) ? 'Suas respostas sugerem que vale cuidar dele.' : 'Você escolheu olhar para ele.'}</p>
      {gestosDoEstado(estado).map(tipo => <p key={tipo} className="chak-gesto">
        {gestosDoEstado(estado).length > 1 && <small>{tipo === 'recolhido' ? 'Se parecer recolhido' : 'Se parecer intenso'}</small>}
        {GESTOS[chakra.id][tipo]}
      </p>)}
      <button type="button" className="ds-botao chak-praticar" data-tipo="secundario" onClick={() => aoPraticar(chakra.id)}>Ver práticas</button>
    </> : <p className="chak-nota">{algumPede ? 'Você ficou sem foco. Se quiser, escolha um.' : 'Pelas suas respostas, nenhum pede cuidado agora. Se quiser, escolha um.'}</p>}
    <div className="chak-trocar">
      <label htmlFor={`${id}-foco`}>Trocar o foco</label>
      <select id={`${id}-foco`} value={leitura.foco ?? ''} onChange={evento => aoTrocar((evento.target.value || null) as ChakraId | null)}>
        <option value="">Sem foco</option>
        {CHAKRAS.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
      </select>
    </div>
  </section>;
}

export function OsSete({ aberto, aoAbrir, aoPraticar, ultima }: { aberto?: string; aoAbrir: (id: ChakraId | null) => void; aoPraticar: (id: ChakraId) => void; ultima?: LeituraDosChakras }) {
  return <div className="chak-fichas">
    {CHAKRAS.map(chakra => <article key={chakra.id} id={`chakra-${chakra.id}`} style={corDe(chakra.cor)}>
      <h2><button type="button" aria-expanded={aberto === chakra.id} aria-controls={`ficha-${chakra.id}`} onClick={() => aoAbrir(aberto === chakra.id ? null : chakra.id)}>
        <span className="chak-ponto" data-estado="ficha" aria-hidden="true" />
        <span><strong>{chakra.nome}</strong><small>{chakra.sanscrito}, {chakra.tema}</small></span>
      </button></h2>
      <dl id={`ficha-${chakra.id}`} hidden={aberto !== chakra.id}>
        <div><dt>Elemento na tradição</dt><dd>{chakra.elemento}</dd></div>
        <div><dt>Pode aparecer em falta</dt><dd>{chakra.falta}</dd></div>
        <div><dt>Em equilíbrio</dt><dd>{chakra.equilibrio}</dd></div>
        <div><dt>Em excesso</dt><dd>{chakra.excesso}</dd></div>
        {aberto === chakra.id && <NoApp chakra={chakra.id} leitura={ultima} />}
        <div><dt className="sr-only">Práticas</dt><dd><button type="button" className="ds-botao chak-praticar" data-tipo="secundario" onClick={() => aoPraticar(chakra.id)}>Ver práticas do {chakra.nome}</button></dd></div>
      </dl>
    </article>)}
  </div>;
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
  const vazio = <div className="chak-vazio">
    <p>Nenhuma leitura ainda. A primeira aparece aqui quando você concluir.</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={aoLer}>Fazer a leitura</button>
  </div>;
  return <div ref={painel} tabIndex={-1} className="chak-painel">
    {!leituras.length ? vazio : <>
    <p className="chak-nota">Da mais nova à mais antiga. Cada uma mostra o que era na anterior.</p>
    <ol className="chak-historico">
      {leituras.map((leitura, i) => <li key={leitura.id}>
        <header>
          <h2>{dataPorExtenso(leitura.dia)}<small>{hora(leitura.feitaEm)}{leitura.foco && `, foco: ${chakraPorId(leitura.foco)!.nome}`}</small></h2>
          <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Apagar a leitura de ${dataPorExtenso(leitura.dia)}, ${hora(leitura.feitaEm)}`} onClick={evento => pedir(leitura, evento.currentTarget)}><Trash2 size={18} aria-hidden="true" /></button>
        </header>
        <Resultado leitura={leitura} anterior={leituras[i + 1]} />
        {leitura.nota && <p className="chak-nota-lida">{leitura.nota}</p>}
        <AoLado dia={leitura.dia} />
      </li>)}
    </ol>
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
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => { if (aApagar === 'todas') aoApagarTodas(); else if (aApagar) aoApagar(aApagar.id); }}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}

/** As práticas anotadas, abaixo das leituras. Sem nenhuma, a seção não aparece. */
export function HistoricoDePraticas({ praticas, aoApagar }: { praticas: readonly PraticaDosChakras[]; aoApagar: (id: string) => void }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  if (!praticas.length) return null;
  return <section className="chak-painel" aria-label="Práticas anotadas">
    <h2 ref={titulo} tabIndex={-1}>Práticas</h2>
    <ul className="chak-praticas">
      {praticas.map(item => <li key={item.id}>
        <span>{PRATICAS[item.pratica]}, {item.minutos} min<small>{chakraPorId(item.chakra)!.nome} · {dataPorExtenso(item.dia)}, {hora(item.feitaEm)}</small></span>
        <button type="button" className="ds-botao" data-tipo="fantasma" data-icone aria-label={`Apagar a prática de ${dataPorExtenso(item.dia)}, ${hora(item.feitaEm)}`}
          onClick={() => { titulo.current?.focus(); aoApagar(item.id); }}><Trash2 size={18} aria-hidden="true" /></button>
      </li>)}
    </ul>
  </section>;
}

export const Apoio = () => <p className="chak-apoio">Precisa conversar? O CVV atende de graça, 24 horas, pelo telefone <a href="tel:188"><strong>188</strong></a> ou pelo chat em <a href="https://cvv.org.br" target="_blank" rel="noreferrer">cvv.org.br</a>. Em risco imediato, ligue 192 (SAMU).</p>;

export function Sobre() {
  return <div className="chak-sobre">
    <h2>Sobre os chakras</h2>
    <p>Os chakras vêm de tradições indianas de ioga e tantra. O sistema mais conhecido no Ocidente, com sete centros, se formou entre o fim do século XIX e o século XX.</p>
    <p>As cores do arco-íris e os temas psicológicos, como segurança ou expressão, são uma leitura ocidental moderna. Elas não estão nas fontes indianas.</p>
    <p>O elemento de cada um aparece só como tradição e não muda nada nas áreas do app.</p>
    <h3>O que a leitura é</h3>
    <p>Um retrato das suas respostas sobre as últimas duas semanas, para você se observar. Os critérios são uma regra deste app, não uma medida validada.</p>
    <h3>O que ela não é</h3>
    <p>Não é diagnóstico, não prevê nada e não cura. Se algo no corpo ou no ânimo preocupa, procure um profissional de saúde: nenhuma prática daqui substitui esse cuidado.</p>
    <p>Suas respostas ficam na sua conta e não aparecem em avisos nem no Santuário. Ler e praticar aqui não dá pontos; um ciclo que você criar segue a regra dos ciclos.</p>
    <Apoio />
  </div>;
}
