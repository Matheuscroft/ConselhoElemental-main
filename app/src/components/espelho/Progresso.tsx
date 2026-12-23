import { useContext, useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { dataCurta } from '@/components/liceu/comum';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { enviarFotoDoEspelho, reduzirFotoDoEspelho } from '@/lib/espelho/foto';
import { assuntosVisiveis, fotosDe, type AssuntoDaFoto } from '@/lib/espelho/progresso';
import type { AjustesDoEspelho, FotoDeProgresso } from '@/lib/espelho/tipos';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { useAppStore } from '@/stores/appStore';
import { FotoDoEspelho, useDescartarFotosDoEspelho } from './Fotos';
import '@/pages/liceu.css';
import '@/pages/espelho.css';

/** A aba Fotos: a mesma moldura a cada vez e dois dias lado a lado. Sem nota e sem legenda; nada sai do Espelho. */
export function Progresso({ ajustes }: { ajustes: AjustesDoEspelho }) {
  const itens = useAppStore(state => state.espelhoItens), conta = useContext(AccountConnectionContext), descartar = useDescartarFotosDoEspelho();
  const assuntos = assuntosVisiveis(ajustes.interruptores);
  const [escolhido, setEscolhido] = useState<string>('rosto'), [tirando, setTirando] = useState(false);
  const [de, setDe] = useState(''), [ate, setAte] = useState('');
  const assunto = assuntos.find(item => item.id === escolhido) ?? assuntos[0];
  const fotos = fotosDe(itens, assunto.id);
  const primeira = fotos.find(item => item.id === de) ?? fotos[0], segunda = fotos.find(item => item.id === ate) ?? fotos[fotos.length - 1];
  const opcoes = fotos.map((item, indice) => ({ valor: item.id, rotulo: fotos.filter(outra => outra.dia === item.dia).length > 1 ? `${dataCurta(item.dia)} (${indice + 1})` : dataCurta(item.dia) }));
  const total = itens.filter(item => item.kind === 'progresso').length;
  const apagar = (foto: FotoDeProgresso) => { if (window.confirm(`Apagar a foto de ${dataCurta(foto.dia)}? Não dá para desfazer.`)) descartar(useAppStore.getState().removerFotoDeProgresso(foto.id)); };

  return <>
    <section className="ds-moldura" aria-labelledby="progresso-titulo">
      <h2 id="progresso-titulo" className="ds-titulo-ornado">Fotos de progresso</h2>
      <p>Só você vê, e só aqui dentro: não vão para o Santuário nem para recados.</p>
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label="O que acompanhar">
        {assuntos.map(item => <button key={item.id} type="button" aria-pressed={item.id === assunto.id} onClick={() => { setEscolhido(item.id); setDe(''); setAte(''); }}>{item.nome}</button>)}
      </div>
      {conta ? <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setTirando(true)}><Camera size={16} aria-hidden="true" />Nova foto</button></div>
        : <p className="liceu-nota">Para guardar fotos, entre na sua conta.</p>}
    </section>
    {fotos.length >= 2 && <section className="ds-moldura" aria-labelledby="progresso-lado">
      <h2 id="progresso-lado" className="ds-titulo-ornado">Lado a lado</h2>
      <div className="espelho-lado">{[{ foto: primeira, mudar: setDe, rotulo: 'Primeiro dia' }, { foto: segunda, mudar: setAte, rotulo: 'Segundo dia' }].map(({ foto, mudar, rotulo }) => <div key={rotulo}>
        <Seletor rotulo={rotulo} value={foto.id} onChange={mudar} opcoes={opcoes} />
        <div className="espelho-quadro"><FotoDoEspelho foto={foto.foto} alt={`${assunto.nome} em ${dataCurta(foto.dia)}`} /></div>
      </div>)}</div>
    </section>}
    <section className="ds-moldura" aria-labelledby="progresso-todas">
      <h2 id="progresso-todas" className="ds-titulo-ornado">{assunto.nome}</h2>
      {fotos.length ? <ul className="espelho-galeria">{[...fotos].reverse().map(foto => <li key={foto.id}>
        <div className="espelho-quadro"><FotoDoEspelho foto={foto.foto} alt={`${assunto.nome} em ${dataCurta(foto.dia)}`} /></div>
        <small>{dataCurta(foto.dia)}</small>
        <button type="button" className="ds-elo" aria-label={`Apagar a foto de ${dataCurta(foto.dia)}`} onClick={() => apagar(foto)}>Apagar</button>
      </li>)}</ul> : <div className="ds-convite"><p>{assunto.dica} A primeira foto é o ponto de partida.</p></div>}
      {total > 0 && <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => {
        if (window.confirm(`Apagar as ${total} fotos de progresso, de todos os assuntos? Não dá para desfazer.`)) descartar(useAppStore.getState().removerTodasAsFotosDeProgresso());
      }}><Trash2 size={16} aria-hidden="true" />Apagar todas as fotos de progresso</button></div>}
    </section>
    {tirando && <FolhaDaCamera assunto={assunto} anterior={fotos[fotos.length - 1]} aoFechar={() => setTirando(false)} />}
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

  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu espelho ds-folha espelho-folha">
      <SheetHeader><SheetTitle>Foto: {assunto.nome}</SheetTitle><SheetDescription>{assunto.dica}</SheetDescription></SheetHeader>
      <div className="liceu-form espelho-folha-corpo">
        <div className="espelho-camera" data-espelhada={!tirada && frente ? '' : undefined}>
          {tirada ? <img src={tirada.url} alt="A foto que acabou de tirar" /> : <>
            <video ref={video} playsInline muted aria-label="Imagem da câmera" />
            {sombra && anterior && <div className="espelho-sombra" aria-hidden="true"><FotoDoEspelho foto={anterior.foto} alt="" /></div>}
            <svg viewBox="0 0 300 400" aria-hidden="true"><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /><path d="M150 8v18M150 374v18M8 200h18M274 200h18" /></svg>
          </>}
        </div>
        {semCamera && !tirada && <p className="liceu-nota" role="status">{semCamera}</p>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes">
          {tirada ? <>
            <button type="button" className="ds-botao" data-tipo="primario" disabled={ocupado} onClick={() => void guardar()}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
            <button type="button" className="ds-botao" data-tipo="fantasma" disabled={ocupado} onClick={() => { religar(); setTirada(null); setErro(''); }}>Tirar de novo</button>
          </> : <>
            {!semCamera && <button type="button" className="ds-botao" data-tipo="primario" disabled={!pronta} onClick={fotografar}><Camera size={16} aria-hidden="true" />Fotografar</button>}
            {!semCamera && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { religar(); setFrente(!frente); }}>{frente ? 'Usar a câmera de trás' : 'Usar a câmera da frente'}</button>}
            {!semCamera && anterior && <button type="button" className="ds-botao" data-tipo="fantasma" aria-pressed={sombra} onClick={() => setSombra(!sombra)}>Mostrar a anterior</button>}
            <label className="ds-elo liceu-arquivo"><ImagePlus size={16} aria-hidden="true" />Escolher do aparelho
              <input type="file" accept="image/*" className="sr-only" aria-label="Escolher uma foto do aparelho"
                onChange={evento => { const arquivo = evento.target.files?.[0]; evento.target.value = ''; if (arquivo) setTirada({ blob: arquivo, url: URL.createObjectURL(arquivo) }); }} /></label>
          </>}
        </div>
      </div>
    </SheetContent>
  </Sheet>;
}
