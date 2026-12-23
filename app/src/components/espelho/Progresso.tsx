import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Layers2, LockKeyhole, Play, SwitchCamera, Trash2 } from 'lucide-react';
import { dataCurta } from '@/components/liceu/comum';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { enviarFotoDoEspelho, reduzirFotoDoEspelho } from '@/lib/espelho/foto';
import { assuntosVisiveis, fotosDe, type AssuntoDaFoto } from '@/lib/espelho/progresso';
import type { AjustesDoEspelho, FotoDeProgresso } from '@/lib/espelho/tipos';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { useAppStore } from '@/stores/appStore';
import { Carretel } from './Carretel';
import { Cortina } from './Cortina';
import { FotoDoEspelho, useDescartarFotosDoEspelho } from './Fotos';
import { Passagem } from './Passagem';
import { RetratoVivo } from './RetratoVivo';
import { Janela } from './roupa-comum';
import '@/pages/liceu.css';
import '@/pages/espelho.css';
import './espelho-vivo.css';
import './fotos.css';

/** A aba Fotos: a mesma moldura a cada vez, dois dias comparados por uma cortina e o tempo passando de uma foto a outra. Sem nota e sem legenda; nada sai do Espelho. */
export function Progresso({ ajustes }: { ajustes: AjustesDoEspelho }) {
  const itens = useAppStore(state => state.espelhoItens), conta = useContext(AccountConnectionContext), descartar = useDescartarFotosDoEspelho(), [pedir, confirmacao] = useConfirmar();
  const assuntos = assuntosVisiveis(ajustes.interruptores);
  const [escolhido, setEscolhido] = useState<string>('rosto'), [tirando, setTirando] = useState(false), [vendo, setVendo] = useState('');
  const [de, setDe] = useState(''), [ate, setAte] = useState(''), [naFila, setNaFila] = useState<number | null>(null), [passando, setPassando] = useState(false);
  const parar = useCallback(() => setPassando(false), [setPassando]);
  const assunto = assuntos.find(item => item.id === escolhido) ?? assuntos[0];
  const fotos = fotosDe(itens, assunto.id), aberta = fotos.find(item => item.id === vendo);
  const primeira = fotos.find(item => item.id === de) ?? fotos[0], segunda = fotos.find(item => item.id === ate) ?? fotos[fotos.length - 1];
  const nomeDoDia = (foto: FotoDeProgresso) => fotos.filter(outra => outra.dia === foto.dia).length > 1 ? `${dataCurta(foto.dia)} (${fotos.indexOf(foto) + 1})` : dataCurta(foto.dia);
  const total = itens.filter(item => item.kind === 'progresso').length;
  const figura = (foto: FotoDeProgresso) => <FotoDoEspelho key={foto.foto} foto={foto.foto} alt={`${assunto.nome} em ${dataCurta(foto.dia)}`} />;
  const qual = Math.min(naFila ?? fotos.length - 1, fotos.length - 1), doMeio = fotos[qual], iPrimeira = fotos.indexOf(primeira), iSegunda = fotos.indexOf(segunda), quadros = fotos.map(foto => ({ id: foto.id, rotulo: nomeDoDia(foto), aviso: fotos.length < 2 ? undefined : foto === primeira ? 'Antes' : foto === segunda ? 'Depois' : undefined, figura: figura(foto) }));
  // O antes vem sempre primeiro: se a troca inverter os dias, a outra ponta anda junto.
  const comparar = (lado: 'antes' | 'depois') => { if (lado === 'antes') { setDe(doMeio.id); if (qual >= iSegunda) setAte(fotos[fotos.length - 1].id); } else { setAte(doMeio.id); if (qual <= iPrimeira) setDe(fotos[0].id); } };
  const apagar = (foto: FotoDeProgresso) => pedir({ titulo: 'Apagar esta foto?', texto: `A foto de ${dataCurta(foto.dia)} sai daqui e da sua conta, e não dá para desfazer.`, acao: 'Apagar a foto', aoConfirmar: () => { setVendo(''); descartar(useAppStore.getState().removerFotoDeProgresso(foto.id)); } });
  const apagarTodas = () => pedir({ titulo: total === 1 ? 'Apagar a sua foto?' : `Apagar as ${total} fotos?`, texto: 'Saem as fotos de progresso de todos os assuntos, daqui e da sua conta, e não dá para desfazer.', acao: total === 1 ? 'Apagar a foto' : 'Apagar todas', aoConfirmar: () => descartar(useAppStore.getState().removerTodasAsFotosDeProgresso()) });

  return <>
    <section className="ev-principal" aria-labelledby="progresso-titulo">
      {assuntos.length > 1 && <div className="ev-de-hoje" role="group" aria-label="O que acompanhar">{assuntos.map(item => <button key={item.id} type="button" aria-pressed={item.id === assunto.id} onClick={() => { setEscolhido(item.id); setDe(''); setAte(''); setNaFila(null); setPassando(false); }}>{item.nome}</button>)}</div>}
      <div className="ft-moldura">{passando ? <Passagem quadros={quadros} aoFim={parar} /> : fotos.length >= 2 ? <Cortina key={`${primeira.id}${segunda.id}`} antes={figura(primeira)} depois={figura(segunda)} rotulos={[nomeDoDia(primeira), nomeDoDia(segunda)]} />
        : fotos[0] ? <div className="espelho-quadro ft-vazia">{figura(fotos[0])}</div> : <RetratoVivo assunto={assunto} />}</div>
      <p className="ft-legenda"><strong id="progresso-titulo">{assunto.nome}</strong><small>{passando ? 'O tempo passando, do primeiro dia até hoje.' : fotos.length >= 2 ? 'Arraste a cortina para comparar.' : fotos.length ? `Ponto de partida: ${dataCurta(fotos[0].dia)}. Com a próxima, dá para comparar.` : assunto.dica}</small></p>
      {conta ? <div className="ev-acoes ft-acoes"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setTirando(true)}><Camera size={18} aria-hidden="true" />{fotos.length ? 'Nova foto' : 'Tirar a primeira'}</button>{fotos.length > 2 && !passando && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setPassando(true)}><Play size={18} aria-hidden="true" />Ver o tempo</button>}</div>
        : <p className="liceu-nota ev-centro">Para guardar fotos, entre na sua conta.</p>}
      <p className="ft-privado"><LockKeyhole size={16} aria-hidden="true" />Só você vê, e só aqui dentro.</p>
    </section>
    {total > 0 && <section className="ds-moldura" aria-labelledby="progresso-todas">
      <h2 id="progresso-todas" className="ds-titulo-ornado">Todas as fotos</h2>
      {fotos.length ? <><Carretel key={assunto.id} quadros={quadros} escolhido={qual} aoEscolher={setNaFila} aoAbrir={setVendo} />
        <p className="ft-legenda" aria-live="polite"><strong>{nomeDoDia(doMeio)}</strong></p>
        {fotos.length > 2 && <div className="ft-lados" role="group" aria-label="Comparar esta foto na cortina">
          <button type="button" aria-pressed={doMeio === primeira} disabled={qual === fotos.length - 1} onClick={() => comparar('antes')}>Usar como antes</button>
          <button type="button" aria-pressed={doMeio === segunda} disabled={qual === 0} onClick={() => comparar('depois')}>Usar como depois</button></div>}</> : <p className="liceu-nota ev-centro">Nenhuma foto de {assunto.nome.toLowerCase()} ainda.</p>}
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={apagarTodas}><Trash2 size={16} aria-hidden="true" />Apagar todas as fotos</button></div>
    </section>}
    {aberta && <Janela aoFechar={() => setVendo('')} className="ev-ficha">
      <DialogHeader className="ev-ficha-topo"><DialogTitle>{assunto.nome}</DialogTitle><DialogDescription>{nomeDoDia(aberta)}</DialogDescription></DialogHeader>
      <div className="ft-moldura"><div className="espelho-quadro">{figura(aberta)}</div></div>
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo="perigo" onClick={() => apagar(aberta)}><Trash2 size={16} aria-hidden="true" />Apagar</button>
      </div>
    </Janela>}
    {tirando && <FolhaDaCamera assunto={assunto} anterior={fotos[fotos.length - 1]} aoFechar={() => setTirando(false)} />}
    {confirmacao}
  </>;
}

/** A câmera com a moldura do assunto e, se quiser, a foto anterior por cima, bem clara, para repetir a posição. */
function FolhaDaCamera({ assunto, anterior, aoFechar }: { assunto: AssuntoDaFoto; anterior?: FotoDeProgresso; aoFechar: () => void }) {
  const conta = useContext(AccountConnectionContext);
  const video = useRef<HTMLVideoElement>(null), viva = useRef(true);
  const [frente, setFrente] = useState(true), [sombra, setSombra] = useState(true);
  const [pronta, setPronta] = useState(false), [falhaDaCamera, setFalhaDaCamera] = useState('');
  const semCamera = !navigator.mediaDevices?.getUserMedia ? 'Este navegador não abre a câmera aqui. Escolha uma foto do aparelho.' : falhaDaCamera;
  // A câmera fecha ao fotografar e ao virar; o botão volta a esperar a imagem.
  const religar = () => { setPronta(false); setFalhaDaCamera(''); };
  const [tirada, setTirada] = useState<{ blob: Blob; url: string } | null>(null), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');

  useEffect(() => { viva.current = true; return () => { viva.current = false; }; }, []);
  useEffect(() => () => { if (tirada) URL.revokeObjectURL(tirada.url); }, [tirada]);
  useEffect(() => {
    if (tirada) return;
    let fluxo: MediaStream | null = null, cancelado = false;
    const pedido = navigator.mediaDevices?.getUserMedia?.({ video: { facingMode: frente ? 'user' : 'environment', width: { ideal: 1440 }, height: { ideal: 1920 } }, audio: false });
    if (!pedido) return;
    pedido.then(async recebido => {
      if (cancelado) { recebido.getTracks().forEach(faixa => faixa.stop()); return; }
      fluxo = recebido;
      if (video.current) { video.current.srcObject = recebido; await video.current.play().catch(() => {}); setPronta(true); }
    }).catch(() => { if (!cancelado) setFalhaDaCamera('A câmera não abriu. Confira a permissão ou escolha uma foto do aparelho.'); });
    return () => { cancelado = true; fluxo?.getTracks().forEach(faixa => faixa.stop()); };
  }, [frente, tirada]);

  /** Guarda o mesmo recorte 3:4 que a tela mostra, sem espelhar. */
  const fotografar = () => {
    const origem = video.current;
    if (!origem?.videoWidth) return;
    const largura = Math.min(origem.videoWidth, origem.videoHeight * 3 / 4), altura = largura * 4 / 3;
    const quadro = document.createElement('canvas');
    quadro.width = Math.round(largura); quadro.height = Math.round(altura);
    quadro.getContext('2d')?.drawImage(origem, (origem.videoWidth - largura) / 2, (origem.videoHeight - altura) / 2, largura, altura, 0, 0, quadro.width, quadro.height);
    quadro.toBlob(blob => { if (blob && viva.current) setTirada({ blob, url: URL.createObjectURL(blob) }); }, 'image/jpeg', 0.92);
  };
  const guardar = async () => {
    if (!tirada || !conta || ocupado) return;
    setOcupado(true); setErro('');
    try {
      const reduzida = await reduzirFotoDoEspelho(tirada.blob);
      const { client, userId } = await conta.account();
      const enviada = await enviarFotoDoEspelho(client as unknown as ClienteDeArquivos, userId, reduzida);
      useAppStore.getState().addFotoDeProgresso({ assunto: assunto.id, foto: enviada });
      aoFechar();
    } catch (falha) { if (viva.current) { setErro(falha instanceof Error ? falha.message : 'Não foi possível guardar a foto.'); setOcupado(false); } }
  };
  const { cx, cy, rx, ry } = assunto.moldura;

  return <Janela aoFechar={aoFechar}>
    <DialogHeader><DialogTitle>Foto: {assunto.nome.toLowerCase()}</DialogTitle><DialogDescription>{assunto.dica}</DialogDescription></DialogHeader>
    <div className="ft-moldura ft-camera"><div className="espelho-camera" data-espelhada={!tirada && frente ? '' : undefined}>
      {tirada ? <img src={tirada.url} alt="A foto que acabou de tirar" /> : <>
        <video ref={video} playsInline muted aria-label="Imagem da câmera" />
        {sombra && anterior && <div className="espelho-sombra" aria-hidden="true"><FotoDoEspelho foto={anterior.foto} alt="" /></div>}
        <svg viewBox="0 0 300 400" aria-hidden="true"><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /><path d="M150 8v18M150 374v18M8 200h18M274 200h18" /></svg>
      </>}
    </div></div>
    {semCamera && !tirada && <p className="liceu-nota ev-centro" role="status">{semCamera}</p>}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {tirada ? <div className="ev-ficha-acoes">
      <button type="button" className="ds-botao" data-tipo="fantasma" disabled={ocupado} onClick={() => { religar(); setTirada(null); setErro(''); }}>Tirar de novo</button>
      <button type="button" className="ds-botao" data-tipo="primario" disabled={ocupado} onClick={() => void guardar()}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
    </div> : <>
      {!semCamera && <div className="ft-disparo">
        <button type="button" className="ft-lado" onClick={() => { religar(); setFrente(!frente); }}><SwitchCamera size={22} aria-hidden="true" />{frente ? 'De trás' : 'Da frente'}</button>
        <button type="button" className="ft-botao" aria-label="Fotografar" disabled={!pronta} onClick={fotografar}><i /></button>
        {anterior ? <button type="button" className="ft-lado" aria-pressed={sombra} onClick={() => setSombra(!sombra)}><Layers2 size={22} aria-hidden="true" />A anterior</button> : <span />}
      </div>}
      <label className="ds-elo liceu-arquivo ft-arquivo"><ImagePlus size={16} aria-hidden="true" />Escolher do aparelho
        <input type="file" accept="image/*" className="sr-only" aria-label="Escolher uma foto do aparelho"
          onChange={evento => { const arquivo = evento.target.files?.[0]; evento.target.value = ''; if (arquivo) setTirada({ blob: arquivo, url: URL.createObjectURL(arquivo) }); }} /></label>
    </>}
  </Janela>;
}
