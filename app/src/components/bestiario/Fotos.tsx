/**
 * As fotos dos bichos e as páginas da carteirinha (ADR-030, fase 2): retrato, álbum e envio. A câmera é a do próprio aparelho, pelo
 * campo de arquivo; a foto entra inteira, sem recorte, para a carteirinha continuar legível.
 */
import { useCallback, useContext, useEffect, useState } from 'react';
import { Camera, ExternalLink, LockKeyhole, Pencil, Play, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Carretel } from '@/components/espelho/Carretel';
import { Passagem } from '@/components/espelho/Passagem';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { enviarFotoDoBicho, reduzirFotoDoBicho, urlDaFotoDoBicho } from '@/lib/bestiario/foto';
import { fotosDoBicho } from '@/lib/bestiario/memoria';
import type { Bicho, FotoGuardada } from '@/lib/bestiario/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { useAppStore } from '@/stores/appStore';
import { useDescartarFotosDosBichos } from './useDescartarFotos';
import '@/pages/liceu.css';
import '@/pages/espelho.css';
import '@/components/espelho/fotos.css';

const loja = useAppStore.getState;

function useEndereco(foto: string | undefined) {
  const conta = useContext(AccountConnectionContext), [achado, setAchado] = useState<{ foto: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!conta || !foto) return;
    let vivo = true;
    conta.account().then(({ client }) => urlDaFotoDoBicho(client as unknown as ClienteDeArquivos, foto))
      .then(url => { if (vivo) setAchado({ foto, url }); }).catch(() => { if (vivo) setAchado({ foto, url: null }); });
    return () => { vivo = false; };
  }, [conta, foto]);
  const daVez = achado?.foto === foto ? achado : null;
  return { semConta: !conta, url: daVez?.url ?? null, falhou: !!daVez && !daVez.url };
}

/** O retrato redondo. Sem foto, sem conta ou sem internet, não ocupa lugar. */
export function RetratoDoBicho({ foto, grande }: { foto: string | undefined; grande?: boolean }) {
  const { url } = useEndereco(foto), [quebrou, setQuebrou] = useState('');
  return url && quebrou !== url ? <img className="bestiario-retrato" data-grande={grande || undefined} src={url} alt="" draggable={false} onError={() => setQuebrou(url)} /> : null;
}

export function FotoDoBicho({ foto, alt }: { foto: string; alt: string }) {
  const { semConta, url, falhou } = useEndereco(foto), [quebrou, setQuebrou] = useState('');
  if (semConta) return <p className="liceu-nota">Entre na conta para ver a foto.</p>;
  if (falhou || (url && quebrou === url)) return <p className="liceu-nota">Não foi possível abrir a foto. Confira a internet.</p>;
  return url ? <img className="espelho-foto" src={url} alt={alt} draggable={false} onError={() => setQuebrou(url)} /> : <p className="liceu-nota">Abrindo a foto…</p>;
}

/** O álbum do bicho ou a carteirinha: ver, juntar, datar e apagar. */
export function Album({ bicho, de, aoFechar }: { bicho: Bicho; de: FotoGuardada['de']; aoFechar: () => void }) {
  const conta = useContext(AccountConnectionContext), registros = useAppStore(state => state.bestiarioRegistros), fotos = fotosDoBicho(registros, bicho.id, de), descartar = useDescartarFotosDosBichos(), [pedir, confirmacao] = useConfirmar();
  const [qual, setQual] = useState<number | null>(null), [passando, setPassando] = useState(false), [editando, setEditando] = useState(false), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');
  const parar = useCallback(() => setPassando(false), []);
  const indice = Math.min(qual ?? fotos.length - 1, fotos.length - 1), foto = fotos[indice], carteirinha = de === 'carteirinha';
  const nome = (item: FotoGuardada) => { const doDia = fotos.filter(outra => outra.dia === item.dia); return doDia.length > 1 ? `${dataCurta(item.dia)} (${doDia.indexOf(item) + 1})` : dataCurta(item.dia); };
  const figura = (item: FotoGuardada) => <FotoDoBicho key={item.id} foto={item.foto} alt={`${carteirinha ? `Carteirinha de ${bicho.apelido}` : bicho.apelido}, ${dataCurta(item.dia)}`} />;
  const quadros = fotos.map(item => ({ id: item.id, rotulo: nome(item), figura: figura(item) }));

  const juntar = async (arquivo: File | undefined) => {
    if (!arquivo || !conta) return;
    setOcupado(true); setErro('');
    try {
      const reduzida = await reduzirFotoDoBicho(arquivo), { client, userId } = await conta.account();
      const enviada = await enviarFotoDoBicho(client as unknown as ClienteDeArquivos, userId, reduzida);
      try { loja().addFotoDoBicho(bicho.id, { foto: enviada, de }); } catch (falha) { descartar([enviada]); throw falha; }
      setQual(null); setEditando(false);
      toast('Foto guardada.');
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível guardar a foto.'); } finally { setOcupado(false); }
  };
  const abrirInteira = async () => {
    // A aba precisa nascer no toque: aberta depois da espera, o celular a bloqueia.
    const aba = window.open('', '_blank');
    try {
      const { client } = await conta!.account(), url = await urlDaFotoDoBicho(client as unknown as ClienteDeArquivos, foto.foto);
      if (!url || !aba) throw new Error();
      aba.opener = null; aba.location.replace(url);
    } catch { aba?.close(); setErro('Não foi possível abrir a foto. Confira a internet.'); }
  };

  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu bestiario ds-folha bestiario-folha" data-album={de}>
      <SheetHeader><SheetTitle>{carteirinha ? 'Carteirinha' : 'Fotos'}, {bicho.apelido}</SheetTitle><SheetDescription>{carteirinha ? 'As páginas da carteirinha de vacinação, para ter à mão.' : 'A mais nova vira o retrato.'}</SheetDescription></SheetHeader>
      <div className="bestiario-folha-corpo">
        {foto && <section className="bestiario-album" aria-label={carteirinha ? 'Páginas' : 'Fotos'}>
          {passando ? <div className="ft-moldura"><Passagem quadros={quadros} aoFim={parar} /></div>
            : fotos.length > 1 ? <Carretel quadros={quadros} escolhido={indice} aoEscolher={novo => { setQual(novo); setEditando(false); }} />
              : <div className="ft-moldura"><div className="espelho-quadro">{figura(foto)}</div></div>}
          {!passando && <>
            <p className="ft-legenda" aria-live="polite"><strong>{nome(foto)}</strong>{foto.nota && <small>{foto.nota}</small>}</p>
            {editando ? <Editar key={foto.id} foto={foto} aoSair={() => { setQual(null); setEditando(false); }} /> : <div className="liceu-acoes liceu-acoes-centro">
              {!carteirinha && fotos.length > 2 && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setPassando(true)}><Play size={16} aria-hidden="true" />Ver o tempo passar</button>}
              {carteirinha && conta && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => void abrirInteira()}><ExternalLink size={16} aria-hidden="true" />Abrir inteira</button>}
              <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setEditando(true)}><Pencil size={16} aria-hidden="true" />Dia e nota</button>
              <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({
                titulo: 'Apagar a foto?', texto: `A de ${nome(foto)} sai do app e do espaço privado. Não dá para desfazer.`, acao: 'Apagar', aoConfirmar: () => { setQual(null); descartar(loja().removerFotoDoBicho(foto.id)); },
              })}><Trash2 size={16} aria-hidden="true" />Apagar</button>
            </div>}
          </>}
        </section>}
        {conta ? <div className="liceu-acoes liceu-acoes-centro"><label className="ds-botao liceu-arquivo" data-tipo={foto ? 'secundario' : 'primario'} aria-disabled={ocupado || undefined}><Camera size={18} aria-hidden="true" />{ocupado ? 'Enviando…' : carteirinha ? 'Juntar página' : 'Juntar foto'}
          <input type="file" accept="image/*" className="sr-only" disabled={ocupado} onChange={evento => { const arquivo = evento.target.files?.[0]; evento.target.value = ''; void juntar(arquivo); }} /></label></div>
          : <p className="liceu-nota bestiario-quieto">Para guardar fotos, entre na sua conta.</p>}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <p className="ft-privado"><LockKeyhole size={16} aria-hidden="true" />As fotos ficam num espaço privado da sua conta. A exportação e a cópia de segurança não as levam.</p>
      </div>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}

function Editar({ foto, aoSair }: { foto: FotoGuardada; aoSair: () => void }) {
  const [dia, setDia] = useState(foto.dia), [nota, setNota] = useState(foto.nota ?? ''), [erro, setErro] = useState('');
  return <form className="liceu-form bestiario-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); const falha = tentar(() => loja().updateFotoDoBicho(foto.id, { dia, nota })); setErro(falha); if (!falha) aoSair(); }}>
    <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia da foto" required value={dia} max={dailyDateKey(new Date())} onChange={setDia} /></label>
    <label className="ds-campo"><span>Nota (opcional)</span><input value={nota} maxLength={200} onChange={evento => setNota(evento.target.value)} placeholder="Primeiro dia em casa" /></label>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button><button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoSair}>Cancelar</button></div>
  </form>;
}
