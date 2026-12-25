/**
 * O diário da planta (ADR-029, fase 2): marcos, notas e fotos com data, o antes e depois na cortina e o tempo passando. A câmera, a
 * cortina e o carretel são os do Espelho e da Boca. Abre só por toque; a página do Jardim diz quantas anotações há, sem mostrar fotos.
 */
import { useCallback, useContext, useState } from 'react';
import { Camera as IconeDaCamera, ChevronLeft, LockKeyhole, NotebookPen, Pencil, Play, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PrazoOuData } from '@/components/caldeirao/EmCasa';
import { Carretel } from '@/components/espelho/Carretel';
import { Cortina } from '@/components/espelho/Cortina';
import { Passagem } from '@/components/espelho/Passagem';
import { Camera } from '@/components/fotos/Camera';
import { dataCurta, numero, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { LIMITES_DA_CASA } from '@/lib/alimentacao/em-casa';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { diarioDe, fotosDaPlanta, MARCOS, MARCOS_DA_HORTA, nomeDoMarco, NOTA_DO_DIARIO_MAX, type FotoDaPlanta as Foto } from '@/lib/jardim/diario';
import { enviarFotoDaPlanta, reduzirFotoDaPlanta } from '@/lib/jardim/foto';
import { ehDaHorta, totaisEmTexto } from '@/lib/jardim/horta';
import type { MarcoDaPlanta, Planta, RegistroDeDiario } from '@/lib/jardim/tipos';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { useAppStore } from '@/stores/appStore';
import { FotoDaPlanta, useDescartarDoJardim } from './Fotos';

const loja = useAppStore.getState;
const QUADRO = { largura: 300, altura: 400 }, MOLDURA = { cx: 150, cy: 200, rx: 118, ry: 168 };

type Tela = { nome: 'diario' } | { nome: 'camera' } | { nome: 'anotar'; registro?: RegistroDeDiario } | { nome: 'colheita'; registro: RegistroDeDiario };

export function Diario({ planta, aoFechar }: { planta: Planta; aoFechar: () => void }) {
  const registros = useAppStore(state => state.jardimRegistros), diario = diarioDe(registros, planta.id), fotos = fotosDaPlanta(registros, planta.id);
  const [tela, setTela] = useState<Tela>({ nome: 'diario' }), voltar = () => setTela({ nome: 'diario' });
  const descricao = { diario: 'Marcos, notas e fotos com data. Não muda pontos nem o relógio dos cuidados.', camera: 'Repita a posição da última foto para comparar melhor.', anotar: 'Um marco, uma nota ou os dois.', colheita: 'Vai para "Em casa", no Caldeirão, com o prazo que você der.' }[tela.nome];
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu jardim ds-folha jardim-folha">
      <SheetHeader><SheetTitle>Diário, {planta.nome}</SheetTitle><SheetDescription>{descricao}</SheetDescription></SheetHeader>
      {tela.nome !== 'diario' && <div className="liceu-acoes"><button type="button" className="ds-elo" onClick={voltar}><ChevronLeft size={16} aria-hidden="true" />Voltar ao diário</button></div>}
      {tela.nome === 'camera' ? <Tirar planta={planta} anterior={fotos.at(-1)} aoGuardar={registro => setTela({ nome: 'anotar', registro })} />
        : tela.nome === 'anotar' ? <Anotar planta={planta} registro={tela.registro} aoSair={voltar} />
          : tela.nome === 'colheita' ? <Colheita planta={planta} registro={tela.registro} aoSair={voltar} />
            : <Paginas planta={planta} diario={diario} fotos={fotos} aoIr={setTela} />}
    </SheetContent>
  </Sheet>;
}

function Paginas({ planta, diario, fotos, aoIr }: { planta: Planta; diario: RegistroDeDiario[]; fotos: Foto[]; aoIr: (tela: Tela) => void }) {
  const conta = useContext(AccountConnectionContext), descartar = useDescartarDoJardim(), [pedir, confirmacao] = useConfirmar();
  const apagar = (item: RegistroDeDiario) => pedir({
    titulo: 'Apagar do diário?', texto: `Sai o que você guardou em ${dataCurta(item.dia)}${item.foto ? ', com a foto' : ''}. Não dá para desfazer.`, acao: 'Apagar', aoConfirmar: () => descartar(loja().removerDoDiario(item.id)),
  });
  return <div className="jardim-folha-corpo">
    {fotos.length > 0 && <AntesEDepois planta={planta} fotos={fotos} />}
    <div className="liceu-acoes">
      {conta && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoIr({ nome: 'camera' })}><IconeDaCamera size={18} aria-hidden="true" />{fotos.length ? 'Nova foto' : 'Tirar ou escolher uma foto'}</button>}
      <button type="button" className="ds-botao" data-tipo={conta ? 'secundario' : 'primario'} onClick={() => aoIr({ nome: 'anotar' })}><NotebookPen size={18} aria-hidden="true" />Anotar</button>
    </div>
    {!conta && <p className="liceu-nota">Para guardar fotos, entre na sua conta.</p>}
    {diario.length > 0 && <section className="jardim-historico" aria-label="Anotações"><h3>Anotações</h3>
      <ul className="liceu-lista liceu-fios">{diario.map(item => { const quando = dataCurta(item.dia), nome = nomeDoMarco(item.marco) ?? (item.foto ? 'Foto' : 'Nota'); return <li key={item.id} className="jardim-linha">
        <div><strong>{nome}</strong><small>{[quando, item.colheu && [item.colheu.cultura, item.colheu.quantidade && totaisEmTexto([{ quantidade: item.colheu.quantidade, unidade: item.colheu.unidade ?? '' }])].filter(Boolean).join(', '), item.marco && item.foto && 'com foto', item.marco === 'colheita' && item.emCasa && 'guardada em casa'].filter(Boolean).join(' · ')}</small>{item.nota && <span className="jardim-nota">{item.nota}</span>}
          {item.marco === 'colheita' && !item.emCasa && <button type="button" className="ds-elo" onClick={() => aoIr({ nome: 'colheita', registro: item })}>Guardar no Caldeirão</button>}</div>
        <div className="jardim-respostas">
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Editar: ${nome}, ${quando}`} onClick={() => aoIr({ nome: 'anotar', registro: item })}><Pencil size={16} aria-hidden="true" /></button>
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Apagar: ${nome}, ${quando}`} onClick={() => apagar(item)}><Trash2 size={16} aria-hidden="true" /></button>
        </div>
      </li>; })}</ul></section>}
    {fotos.length > 0 && <p className="ft-privado"><LockKeyhole size={16} aria-hidden="true" />As fotos ficam num espaço privado da sua conta. A exportação e a cópia de segurança não as levam.</p>}
    {confirmacao}
  </div>;
}

/** Duas fotos na cortina; com três ou mais, o carretel escolhe quais e dá para ver o tempo passar. */
function AntesEDepois({ planta, fotos }: { planta: Planta; fotos: Foto[] }) {
  const [de, setDe] = useState(''), [ate, setAte] = useState(''), [naFila, setNaFila] = useState<number | null>(null), [passando, setPassando] = useState(false);
  const parar = useCallback(() => setPassando(false), []);
  const ultima = fotos[fotos.length - 1], primeira = fotos.find(foto => foto.id === de) ?? fotos[0], segunda = fotos.find(foto => foto.id === ate) ?? ultima;
  const noMeio = Math.min(naFila ?? fotos.length - 1, fotos.length - 1), doMeio = fotos[noMeio];
  const nome = (foto: Foto) => { const doDia = fotos.filter(outra => outra.dia === foto.dia); return doDia.length > 1 ? `${dataCurta(foto.dia)} (${doDia.indexOf(foto) + 1})` : dataCurta(foto.dia); };
  const figura = (foto: Foto) => <FotoDaPlanta key={foto.id} foto={foto.foto} alt={`${planta.nome} em ${dataCurta(foto.dia)}`} />;
  const quadros = fotos.map(foto => ({ id: foto.id, rotulo: nome(foto), aviso: foto === primeira ? 'Antes' : foto === segunda ? 'Depois' : undefined, figura: figura(foto) }));
  // O antes vem sempre primeiro: se a troca inverter os dias, a outra ponta anda junto.
  const comparar = (lado: 'antes' | 'depois') => {
    if (lado === 'antes') { setDe(doMeio.id); if (noMeio >= fotos.indexOf(segunda)) setAte(ultima.id); }
    else { setAte(doMeio.id); if (noMeio <= fotos.indexOf(primeira)) setDe(fotos[0].id); }
  };
  return <section className="jardim-fotos" aria-label="Fotos">
    <div className="ft-moldura">{passando ? <Passagem quadros={quadros} aoFim={parar} /> : fotos.length > 1 ? <Cortina key={`${primeira.id}${segunda.id}`} antes={figura(primeira)} depois={figura(segunda)} rotulos={[nome(primeira), nome(segunda)]} />
      : <div className="espelho-quadro">{figura(ultima)}</div>}</div>
    <p className="ft-legenda"><small>{passando ? 'O tempo passando, da primeira foto à última.' : fotos.length > 1 ? 'Arraste a cortina para comparar.' : `${dataCurta(ultima.dia)}. Com a próxima, dá para comparar.`}</small></p>
    {fotos.length > 2 && !passando && <>
      <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setPassando(true)}><Play size={18} aria-hidden="true" />Ver o tempo passar</button></div>
      <Carretel quadros={quadros} escolhido={noMeio} aoEscolher={setNaFila} />
      <p className="ft-legenda" aria-live="polite"><strong>{nome(doMeio)}</strong></p>
      <div className="ds-fichas ds-fichas--linha ft-lados" role="group" aria-label="Comparar esta foto na cortina">
        <button type="button" aria-pressed={doMeio === primeira} disabled={noMeio === fotos.length - 1} onClick={() => comparar('antes')}>Usar como antes</button>
        <button type="button" aria-pressed={doMeio === segunda} disabled={noMeio === 0} onClick={() => comparar('depois')}>Usar como depois</button>
      </div>
    </>}
  </section>;
}

/** A câmera de trás, com a última foto bem clara por cima. A foto já fica guardada; o marco e a nota vêm depois, se a pessoa quiser. */
function Tirar({ planta, anterior, aoGuardar }: { planta: Planta; anterior?: Foto; aoGuardar: (registro: RegistroDeDiario) => void }) {
  const conta = useContext(AccountConnectionContext), descartar = useDescartarDoJardim();
  const guardar = async (foto: Blob, dia: string) => {
    if (!conta) throw new Error('Para guardar fotos, entre na sua conta.');
    const reduzida = await reduzirFotoDaPlanta(foto), { client, userId } = await conta.account();
    const enviada = await enviarFotoDaPlanta(client as unknown as ClienteDeArquivos, userId, reduzida);
    let registro: RegistroDeDiario;
    try { registro = loja().anotarNoDiario(planta.id, { dia, foto: enviada }); } catch (falha) { descartar([enviada]); throw falha; }
    toast('Foto guardada.');
    aoGuardar(registro);
  };
  return <div className="jardim-folha-corpo"><Camera quadro={QUADRO} moldura={MOLDURA} ajustar deTras anterior={anterior && <FotoDaPlanta key={anterior.id} foto={anterior.foto} alt="" />} aoGuardar={guardar} /></div>;
}

function Anotar({ planta, registro, aoSair }: { planta: Planta; registro?: RegistroDeDiario; aoSair: () => void }) {
  const hoje = dailyDateKey(new Date()), marcos = ehDaHorta(planta) || MARCOS_DA_HORTA.some(item => item.id === registro?.marco) ? [...MARCOS_DA_HORTA, ...MARCOS] : MARCOS, [marco, setMarco] = useState<MarcoDaPlanta | undefined>(registro?.marco), [nota, setNota] = useState(registro?.nota ?? ''), [dia, setDia] = useState(registro?.dia ?? hoje), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => { if (registro) loja().updateDiario(registro.id, { dia, marco, nota }); else loja().anotarNoDiario(planta.id, { dia, marco, nota }); });
    setErro(falha);
    if (!falha) aoSair();
  };
  return <form className="liceu-form jardim-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
    <fieldset className="ds-campo"><legend>Marco (opcional)</legend>
      <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Marco">{marcos.map(item => <button key={item.id} type="button" aria-pressed={marco === item.id} onClick={() => setMarco(marco === item.id ? undefined : item.id)}>{item.nome}</button>)}</div></fieldset>
    <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={3} value={nota} maxLength={NOTA_DO_DIARIO_MAX} placeholder="A primeira folha depois da poda" onChange={e => setNota(e.target.value)} /></label>
    <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" required max={hoje} value={dia} onChange={setDia} /></label>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button></div>
  </form>;
}

/** A colheita vai para "Em casa" do Caldeirão. Quem dá o prazo é a pessoa: o app não diz quanto tempo o alimento dura. */
function Colheita({ planta, registro, aoSair }: { planta: Planta; registro: RegistroDeDiario; aoSair: () => void }) {
  const [nome, setNome] = useState(registro.colheu?.cultura ?? planta.nome), [quantidade, setQuantidade] = useState(registro.colheu?.quantidade?.toLocaleString('pt-BR', { useGrouping: false }) ?? ''), [unidade, setUnidade] = useState(registro.colheu?.unidade ?? ''), [validade, setValidade] = useState(''), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => {
      const quanto = numero(quantidade);
      if (Number.isNaN(quanto)) throw new Error('Informe uma quantidade válida.');
      loja().guardarColheita(registro.id, { nome, validade, quantidade: quanto, unidade });
    });
    setErro(falha);
    if (falha) return;
    toast(`${nome.trim()} está em casa.`);
    aoSair();
  };
  return <form className="liceu-form jardim-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
    <label className="ds-campo"><span>O que colheu</span><input value={nome} maxLength={LIMITES_DA_CASA.nome} onChange={e => setNome(e.target.value)} /></label>
    <div className="liceu-duas">
      <label className="ds-campo"><span>Quanto (opcional)</span><input inputMode="decimal" value={quantidade} placeholder="3" onChange={e => setQuantidade(e.target.value)} /></label>
      <label className="ds-campo"><span>Unidade (opcional)</span><input value={unidade} maxLength={LIMITES_DA_CASA.unidade} placeholder="maços" onChange={e => setUnidade(e.target.value)} /></label>
    </div>
    <div className="ds-campo"><span>Usar em até</span><PrazoOuData rotulo="Usar em até" valor={validade} aoEscolher={setValidade} /></div>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Guardar em casa</button></div>
  </form>;
}

export default Diario;
