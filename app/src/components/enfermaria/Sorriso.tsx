/**
 * Fotos do sorriso (ADR-027, fase 3): a janela com a câmera, a cortina de dois dias e o tempo passando. Abre só por toque: a página
 * da Boca diz quantas fotos há, sem mostrar nenhuma. As fotos vêm do espaço privado `saude`, por endereço temporário.
 */
import { Camera as IconeDaCamera, ChevronLeft, LockKeyhole, Play, Trash2 } from 'lucide-react';
import { useCallback, useContext, useEffect, useState } from 'react';
import { Carretel } from '@/components/espelho/Carretel';
import { Cortina } from '@/components/espelho/Cortina';
import { Passagem } from '@/components/espelho/Passagem';
import { Camera } from '@/components/fotos/Camera';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { enviarArquivo, prepararArquivo, urlDoArquivo } from '@/lib/enfermaria/arquivos';
import { ANGULOS, anguloDe, anguloInicial, fotosDoAngulo } from '@/lib/enfermaria/sorriso';
import { fotosDoSorrisoDe, type AnguloDoSorriso, type FotoDoSorriso } from '@/lib/enfermaria/tipos';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { useAppStore } from '@/stores/appStore';
import { useDescartarArquivos, useEnfermaria } from './comum';
import { Escolha } from './Pecas';

const loja = () => useAppStore.getState();
const dataCurta = (dia: string) => dia.split('-').reverse().join('/');
/** A boca pede um quadro deitado. */
const QUADRO = { largura: 400, altura: 300 }, MOLDURA = { cx: 200, cy: 150, rx: 158, ry: 92 };

/** O endereço vale 10 minutos no servidor; guardado por 8, a mesma foto não é baixada de novo na cortina, no carretel e na câmera. */
const enderecos = new Map<string, { url: string; ate: number }>();
const guardado = (arquivo: string) => { const tem = enderecos.get(arquivo); return tem && tem.ate > Date.now() ? tem.url : null; };

function Foto({ arquivo, alt }: { arquivo: string; alt: string }) {
  const conta = useContext(AccountConnectionContext), [url, setUrl] = useState(() => guardado(arquivo)), [falhou, setFalhou] = useState(false);
  useEffect(() => {
    if (!conta || url) return;
    let vivo = true;
    conta.account().then(({ client }) => urlDoArquivo(client as unknown as ClienteDeArquivos, arquivo)).then(endereco => {
      if (endereco) enderecos.set(arquivo, { url: endereco, ate: Date.now() + 480_000 });
      if (vivo) { if (endereco) setUrl(endereco); else setFalhou(true); }
    }).catch(() => { if (vivo) setFalhou(true); });
    return () => { vivo = false; };
  }, [conta, arquivo, url]);
  if (!conta) return <p className="enf-nota">Entre na conta para ver a foto.</p>;
  if (falhou) return <p className="enf-nota">Não foi possível abrir a foto. Confira a internet.</p>;
  return url ? <img className="espelho-foto" src={url} alt={alt} draggable={false} onError={() => { enderecos.delete(arquivo); setFalhou(true); }} /> : <p className="enf-nota">Abrindo a foto…</p>;
}

function Tirar({ angulo, anterior, aoSair }: { angulo: AnguloDoSorriso; anterior?: FotoDoSorriso; aoSair: () => void }) {
  const conta = useContext(AccountConnectionContext), descartar = useDescartarArquivos(), qual = anguloDe(angulo);
  const guardar = async (foto: Blob, dia: string) => {
    if (!conta) throw new Error('Para guardar fotos, entre na sua conta.');
    const { conteudo, tipo } = await prepararArquivo(new File([foto], 'foto.jpg', { type: 'image/jpeg' })), { client, userId } = await conta.account();
    const arquivo = await enviarArquivo(client as unknown as ClienteDeArquivos, userId, conteudo, tipo);
    try { loja().guardarFotoDoSorriso({ sorriso: angulo, arquivo, dia }); } catch (falha) { descartar([arquivo]); throw falha; }
    aoSair();
  };
  return <div className="enf-form boca-fotos">
    <button type="button" className="ds-elo" onClick={aoSair}><ChevronLeft size={16} aria-hidden="true" />Voltar às fotos</button>
    <p className="ft-legenda"><strong>{qual.nome}</strong><small>{qual.dica}</small></p>
    <Camera quadro={QUADRO} moldura={MOLDURA} ajustar anterior={anterior && <Foto key={anterior.id} arquivo={anterior.arquivo} alt="" />} aoGuardar={guardar} />
  </div>;
}

export function JanelaDoSorriso() {
  const { itens } = useEnfermaria(), conta = useContext(AccountConnectionContext), descartar = useDescartarArquivos(), [pedir, confirmacao] = useConfirmar();
  const [angulo, setAngulo] = useState<AnguloDoSorriso>(() => anguloInicial(itens)), [tirando, setTirando] = useState(false), [passando, setPassando] = useState(false);
  const [de, setDe] = useState(''), [ate, setAte] = useState(''), [naFila, setNaFila] = useState<number | null>(null);
  const parar = useCallback(() => setPassando(false), []);
  const fotos = fotosDoAngulo(itens, angulo), total = fotosDoSorrisoDe(itens).length, qual = anguloDe(angulo), ultima = fotos.at(-1);
  if (tirando) return <Tirar angulo={angulo} anterior={ultima} aoSair={() => { setTirando(false); setNaFila(null); }} />;

  const primeira = fotos.find(f => f.id === de) ?? fotos[0], segunda = fotos.find(f => f.id === ate) ?? ultima;
  const nome = (foto: FotoDoSorriso) => { const doDia = fotos.filter(outra => outra.dia === foto.dia); return doDia.length > 1 ? `${dataCurta(foto.dia)} (${doDia.indexOf(foto) + 1})` : dataCurta(foto.dia); };
  const figura = (foto: FotoDoSorriso) => <Foto key={foto.id} arquivo={foto.arquivo} alt={`${qual.nome} em ${dataCurta(foto.dia)}`} />;
  const noMeio = Math.min(naFila ?? fotos.length - 1, fotos.length - 1), doMeio = fotos[noMeio];
  const quadros = fotos.map(foto => ({ id: foto.id, rotulo: nome(foto), aviso: fotos.length < 2 ? undefined : foto === primeira ? 'Antes' : foto === segunda ? 'Depois' : undefined, figura: figura(foto) }));
  const trocar = (novo: AnguloDoSorriso) => { setAngulo(novo); setDe(''); setAte(''); setNaFila(null); setPassando(false); };
  // O antes vem sempre primeiro: se a troca inverter os dias, a outra ponta anda junto.
  const comparar = (lado: 'antes' | 'depois') => {
    if (lado === 'antes') { setDe(doMeio.id); if (noMeio >= fotos.indexOf(segunda!)) setAte(ultima!.id); }
    else { setAte(doMeio.id); if (noMeio <= fotos.indexOf(primeira)) setDe(fotos[0].id); }
  };
  const apagar = (foto: FotoDoSorriso) => pedir({ titulo: 'Apagar esta foto?', texto: `A foto de ${dataCurta(foto.dia)} sai de todos os seus aparelhos, e não dá para desfazer.`, acao: 'Apagar a foto', aoConfirmar: () => { setPassando(false); setNaFila(null); descartar(loja().apagarFotosDoSorriso([foto.id])); } });
  const apagarTodas = () => pedir({ titulo: `Apagar as ${total} fotos do sorriso?`, texto: 'Saem as fotos de todos os ângulos, de todos os seus aparelhos, e não dá para desfazer.', acao: 'Apagar todas', aoConfirmar: () => { trocar(angulo); descartar(loja().apagarFotosDoSorriso(fotosDoSorrisoDe(loja().saudeItens).map(f => f.id))); } });

  return <div className="enf-form boca-fotos">
    <Escolha legenda="Ângulo" marcadas={[angulo]} opcoes={ANGULOS.map(a => ({ id: a.id, nome: a.nome }))} aoAlternar={valor => trocar(valor as AnguloDoSorriso)} />
    {fotos.length > 0 && <div className="ft-moldura">{passando ? <Passagem quadros={quadros} aoFim={parar} /> : fotos.length > 1 ? <Cortina key={`${primeira.id}${segunda!.id}`} antes={figura(primeira)} depois={figura(segunda!)} rotulos={[nome(primeira), nome(segunda!)]} /> : <div className="espelho-quadro">{figura(fotos[0])}</div>}</div>}
    <p className="ft-legenda"><small>{passando ? 'O tempo passando, da primeira foto à última.' : fotos.length > 1 ? 'Arraste a cortina para comparar.' : fotos.length ? `Ponto de partida: ${dataCurta(fotos[0].dia)}. Com a próxima, dá para comparar.` : `Nenhuma foto deste ângulo ainda. ${qual.dica}`}</small></p>
    {conta ? <button type="button" className="ds-botao" data-tipo="primario" onClick={() => setTirando(true)}><IconeDaCamera size={18} aria-hidden="true" />{fotos.length ? 'Nova foto' : 'Tirar ou escolher uma foto'}</button> : <p className="enf-nota">Para guardar fotos, entre na sua conta.</p>}
    {fotos.length > 2 && !passando && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setPassando(true)}><Play size={18} aria-hidden="true" />Ver o tempo passar</button>}
    {fotos.length > 2 && <section aria-labelledby="sorriso-todas"><h3 id="sorriso-todas">Todas deste ângulo</h3>
      <Carretel key={angulo} quadros={quadros} escolhido={noMeio} aoEscolher={setNaFila} />
      <p className="ft-legenda" aria-live="polite"><strong>{nome(doMeio)}</strong></p>
      <div className="ds-fichas ds-fichas--linha ft-lados" role="group" aria-label="Comparar esta foto na cortina">
        <button type="button" aria-pressed={doMeio === primeira} disabled={noMeio === fotos.length - 1} onClick={() => comparar('antes')}>Usar como antes</button>
        <button type="button" aria-pressed={doMeio === segunda} disabled={noMeio === 0} onClick={() => comparar('depois')}>Usar como depois</button></div>
    </section>}
    {fotos.length > 0 && <div className="boca-apagar">{(fotos.length > 2 ? [doMeio] : fotos).map(foto => <button key={foto.id} type="button" className="ds-elo" onClick={() => apagar(foto)}><Trash2 size={16} aria-hidden="true" />Apagar a de {nome(foto)}</button>)}
      {total > 1 && <button type="button" className="ds-elo" onClick={apagarTodas}><Trash2 size={16} aria-hidden="true" />Apagar todas</button>}</div>}
    <p className="ft-privado"><LockKeyhole size={16} aria-hidden="true" />Ficam num espaço privado da sua conta. A exportação e a cópia de segurança não levam as fotos.</p>
    {confirmacao}
  </div>;
}

export default JanelaDoSorriso;
