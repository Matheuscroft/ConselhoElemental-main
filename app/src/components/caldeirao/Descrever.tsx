import { useContext, useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import type { Alimento } from '@/lib/alimentacao/alimentos';
import { IA_LIGADA, enviarDescricao } from '@/lib/alimentacao/enviar';
import { daDescricao, type ItemDescrito } from '@/lib/alimentacao/ia';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { ConsentimentoDaIA } from './ConsentimentoDaIA';
import { Seletor } from '@/components/ui/Seletor';

type Fala = {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((evento: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null; onerror: (() => void) | null;
  start(): void; stop(): void;
};
const Reconhecimento = (): (new () => Fala) | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => Fala; webkitSpeechRecognition?: new () => Fala };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

interface Linha extends ItemDescrito { escolhida: string; quantos: string }

/** "2 ovos, 1 pão francês e café com leite": a IA separa, a pessoa confere o alimento e as gramas, e só então lança. */
export function Descrever({ fontes, aoLancar }: { fontes: Alimento[]; aoLancar: (itens: Array<{ alimento: Alimento; gramas: number }>) => void }) {
  const [texto, setTexto] = useState('');
  const [concordo, setConcordo] = useState(false);
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);
  const fala = useRef<Fala | null>(null);
  const conta = useContext(AccountConnectionContext)?.account;
  useEffect(() => () => fala.current?.stop(), []);

  if (!IA_LIGADA) return <p className="caldeirao-dica">Descrever a refeição por texto ou voz é uma função que vem depois. Por enquanto, use a busca ou lance só as calorias.</p>;
  if (!conta) return <p className="caldeirao-dica">Descrever a refeição precisa de uma conta com a leitura por IA ligada.</p>;

  const ouvir = () => {
    if (ouvindo) { fala.current?.stop(); return; }
    const Classe = Reconhecimento();
    if (!Classe) return;
    const nova = new Classe();
    nova.lang = 'pt-BR'; nova.interimResults = false; nova.continuous = false;
    nova.onresult = evento => setTexto(atual => `${atual} ${Array.from(evento.results, item => item[0].transcript).join(' ')}`.trim().slice(0, 1000));
    nova.onend = () => setOuvindo(false);
    nova.onerror = () => { setOuvindo(false); setAviso('Não consegui ouvir. Digite, ou use o microfone do teclado.'); };
    fala.current = nova;
    setOuvindo(true);
    nova.start();
  };

  const separar = async () => {
    setOcupado(true);
    setAviso('Separando os alimentos…');
    setLinhas([]);
    try {
      const itens = daDescricao(await enviarDescricao(conta, texto.trim()), fontes);
      setLinhas(itens.map(item => ({ ...item, escolhida: item.opcoes[0]?.id ?? '', quantos: item.gramas === null ? '' : String(item.gramas).replace('.', ',') })));
      setAviso(itens.length ? 'Confira o alimento e a quantidade: o peso é uma estimativa.' : 'Não identifiquei alimentos nessa descrição.');
    } catch (falha) { setAviso(falha instanceof Error ? falha.message : 'Não consegui separar.'); }
    finally { setOcupado(false); }
  };

  const mudar = (indice: number, patch: Partial<Linha>) => setLinhas(atual => atual.map((item, i) => i === indice ? { ...item, ...patch } : item));
  const prontas = linhas.flatMap(linha => {
    const alimento = linha.opcoes.find(item => item.id === linha.escolhida), gramas = Number(linha.quantos.replace(',', '.'));
    return alimento && gramas > 0 && gramas <= 5000 ? [{ alimento, gramas }] : [];
  });

  return <div className="caldeirao-form">
    <label className="ds-campo"><span>O que você comeu?</span><textarea value={texto} maxLength={1000} rows={3} placeholder="2 ovos, 1 pão francês e café com leite" onChange={event => setTexto(event.target.value)} /></label>
    {Reconhecimento() && <button type="button" className="ds-elo" aria-pressed={ouvindo} onClick={ouvir}>
      {ouvindo ? <Square size={16} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}{ouvindo ? 'Parar' : 'Falar'}</button>}
    {Reconhecimento() && <p className="caldeirao-dica">Ao falar, quem transforma a voz em texto é o navegador, no serviço dele.</p>}
    <ConsentimentoDaIA oQue="a descrição" marcado={concordo} aoMudar={setConcordo} />
    <button type="button" className="ds-botao" data-tipo="primario" disabled={!concordo || ocupado || !texto.trim()} onClick={() => void separar()}>Separar os alimentos</button>
    <p className="caldeirao-dica" role="status">{aviso}</p>
    {linhas.length > 0 && <>
      <ul className="caldeirao-descritos">{linhas.map((linha, indice) => <li key={indice}>
        <span>{linha.dito || linha.nome}</span>
        {linha.opcoes.length
          ? <><Seletor rotulo={`Alimento para ${linha.nome}`} value={linha.escolhida} onChange={valor => mudar(indice, { escolhida: valor })}
            opcoes={[...linha.opcoes.map(item => ({ valor: item.id, rotulo: item.nome })), { valor: '', rotulo: 'Não lançar' }]} />
          <input inputMode="decimal" aria-label={`Quantidade de ${linha.nome} em gramas ou ml`} placeholder="g" value={linha.quantos} onChange={event => mudar(indice, { quantos: event.target.value })} /></>
          : <small>Não achei “{linha.nome}”. Lance pela busca ou só as calorias.</small>}
      </li>)}</ul>
      <button type="button" className="ds-botao" data-tipo="primario" disabled={!prontas.length} onClick={() => aoLancar(prontas)}>Lançar {prontas.length} {prontas.length === 1 ? 'item' : 'itens'}</button>
    </>}
  </div>;
}
