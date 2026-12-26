import { useContext, useState } from 'react';
import { ExternalLink, FileText, Image as ImagemIcone, Pencil } from 'lucide-react';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { AccountConnectionContext } from '@/lib/backup/account-connection-context';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { apagarNotas, enviarNota, prepararNota, tipoDaNota, urlDaNota } from '@/lib/morada/arquivos';
import { NOTAS_MAX, situacaoDaGarantia } from '@/lib/morada/ficha';
import { lerNumero } from '@/lib/morada/numeros';
import type { Bem } from '@/lib/morada/tipos';
import type { ClienteDeArquivos } from '@/lib/leitura/capa-foto';
import { useAppStore } from '@/stores/appStore';
import { useConfirmar } from './useConfirmar';
import '@/pages/liceu.css';
import '@/pages/morada.css';

const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const erroDe = (erro: unknown) => erro instanceof Error ? erro.message : 'Não deu para guardar.';

/** Apaga do servidor fotos e PDF que deixaram de ser usados. Sem internet, o arquivo só sobra na pasta da conta. */
export function useDescartarNotas() {
  const conta = useContext(AccountConnectionContext);
  return (arquivos: readonly string[]) => {
    if (!conta || !arquivos.length) return;
    conta.account().then(({ client }) => apagarNotas(client as unknown as ClienteDeArquivos, arquivos)).catch(() => {});
  };
}

/** A ficha do bem no cartão: o que se sabe da compra, a garantia, o manual e a nota. Tudo opcional. */
export function FichaDoBem({ bem }: { bem: Bem }) {
  const [editando, setEditando] = useState(false);
  const ficha = bem.ficha, garantia = situacaoDaGarantia(bem, dailyDateKey(new Date()));
  const compra = [ficha?.compra && `Comprado em ${dataCurta(ficha.compra)}`, ficha?.valor && reais(ficha.valor), ficha?.loja].filter(Boolean).join(' · ');
  return <div className="morada-ficha">
    <h3>Ficha</h3>
    {compra && <p className="liceu-nota">{compra}</p>}
    {garantia.estado !== 'sem' && <p className="liceu-nota" data-estado={garantia.estado}>{garantia.texto}</p>}
    {ficha?.manual && <p className="liceu-nota"><a href={ficha.manual} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} aria-hidden="true" /> Manual</a></p>}
    {ficha?.notas?.length ? <p className="liceu-nota">{ficha.notas.length} {ficha.notas.length === 1 ? 'arquivo' : 'arquivos'} de nota fiscal</p> : null}
    {!ficha && <p className="liceu-nota">Compra, garantia, manual e nota fiscal. Tudo opcional.</p>}
    <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setEditando(true)}><Pencil size={16} aria-hidden="true" />{ficha ? 'Ajustar a ficha' : 'Ficha do bem'}</button></div>
    {editando && <FolhaDaFicha bem={bem} aoFechar={() => setEditando(false)} />}
  </div>;
}

function FolhaDaFicha({ bem, aoFechar }: { bem: Bem; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), ficha = bem.ficha;
  const [compra, setCompra] = useState(ficha?.compra ?? ''), [valor, setValor] = useState(ficha?.valor ? (ficha.valor / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, useGrouping: false }) : '');
  const [loja, setLoja] = useState(ficha?.loja ?? ''), [garantiaAte, setGarantiaAte] = useState(ficha?.garantiaAte ?? ''), [manual, setManual] = useState(ficha?.manual ?? ''), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => {
      const digitado = lerNumero(valor);
      if (digitado !== undefined && (!Number.isFinite(digitado) || digitado < 0)) throw new Error('Informe um valor válido.');
      useAppStore.getState().guardarFichaDoBem(bem.id, { compra, valor: digitado === undefined ? null : Math.round(digitado * 100), loja, garantiaAte, manual });
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu morada ds-folha morada-folha">
      <SheetHeader><SheetTitle>Ficha de {bem.nome}</SheetTitle><SheetDescription>O que se sabe da compra. Nada é obrigatório e nada paga pontos. A garantia vira um aviso 30 dias antes de acabar.</SheetDescription></SheetHeader>
      <form className="liceu-form morada-folha-corpo" onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <div className="morada-duas">
          <label className="ds-campo"><span>Comprado em</span><CampoDeData rotulo="Comprado em" max={hoje} value={compra} onChange={setCompra} /></label>
          <label className="ds-campo"><span>Valor pago</span><input inputMode="decimal" value={valor} onChange={e => setValor(e.target.value)} placeholder="2.499,00" /></label>
        </div>
        <label className="ds-campo"><span>Loja</span><input value={loja} onChange={e => setLoja(e.target.value)} maxLength={80} /></label>
        <label className="ds-campo"><span>Garantia vale até</span><CampoDeData rotulo="Garantia vale até" min={compra || undefined} value={garantiaAte} onChange={setGarantiaAte} /></label>
        <label className="ds-campo"><span>Link do manual</span><input inputMode="url" value={manual} onChange={e => setManual(e.target.value)} maxLength={300} placeholder="https://..." /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <button type="submit" className="ds-botao" data-tipo="primario">Salvar a ficha</button>
      </form>
      <NotasFiscais bem={bem} />
    </SheetContent>
  </Sheet>;
}

/** Fotos e PDF da nota fiscal. Vão direto para o espaço privado da conta; sem conta, não dá para juntar. */
function NotasFiscais({ bem }: { bem: Bem }) {
  const conta = useContext(AccountConnectionContext), descartar = useDescartarNotas();
  const atual = useAppStore(state => state.moradaItens.find((item): item is Bem => item.kind === 'bem' && item.id === bem.id)), arquivos = atual?.ficha?.notas ?? [];
  const [ocupado, setOcupado] = useState(false), [erro, setErro] = useState(''), [aberto, setAberto] = useState<{ arquivo: string; url: string } | null>(null), [pedir, confirmacao] = useConfirmar();
  const juntar = async (arquivo: File | undefined) => {
    if (!arquivo || !conta) return;
    if (arquivos.length >= NOTAS_MAX) return setErro(`Junte até ${NOTAS_MAX} arquivos.`);
    setOcupado(true); setErro('');
    try {
      const { conteudo, tipo } = await prepararNota(arquivo);
      const { client, userId } = await conta.account();
      const enviado = await enviarNota(client as unknown as ClienteDeArquivos, userId, conteudo, tipo);
      try { useAppStore.getState().arquivosDaNotaDoBem(bem.id, [...arquivos, enviado]); } catch (e) { descartar([enviado]); throw e; }
    } catch (e) { setErro(erroDe(e)); } finally { setOcupado(false); }
  };
  const ver = async (arquivo: string) => {
    if (aberto?.arquivo === arquivo) return setAberto(null);
    if (!conta) return;
    setErro('');
    try {
      const { client } = await conta.account();
      const url = await urlDaNota(client as unknown as ClienteDeArquivos, arquivo);
      if (!url) return setErro('Não foi possível abrir o arquivo. Confira a internet.');
      if (tipoDaNota(arquivo) === 'pdf') window.open(url, '_blank', 'noopener,noreferrer'); else setAberto({ arquivo, url });
    } catch (e) { setErro(erroDe(e)); }
  };
  const tirar = (arquivo: string, nome: string) => {
    pedir({ titulo: `Tirar ${nome}?`, texto: 'O arquivo é apagado. Não dá para desfazer.', acao: 'Tirar', aoConfirmar: () => {
      try { useAppStore.getState().arquivosDaNotaDoBem(bem.id, arquivos.filter(item => item !== arquivo)); descartar([arquivo]); setAberto(null); } catch (e) { setErro(erroDe(e)); }
    } });
  };
  return <fieldset className="morada-notas">
    <legend>Nota fiscal</legend>
    {arquivos.length > 0 && <ul className="liceu-lista liceu-fios">{arquivos.map((arquivo, i) => {
      const pdf = tipoDaNota(arquivo) === 'pdf', nome = `${pdf ? 'PDF' : 'Foto'} ${i + 1}`;
      return <li key={arquivo} className="morada-lista">
        <span>{pdf ? <FileText size={18} aria-hidden="true" /> : <ImagemIcone size={18} aria-hidden="true" />} {nome}</span>
        <span className="liceu-acoes">
          {conta && <button type="button" className="ds-elo" onClick={() => void ver(arquivo)}>{aberto?.arquivo === arquivo ? 'Fechar' : pdf ? 'Abrir' : 'Ver'}</button>}
          <button type="button" className="ds-elo" aria-label={`Tirar ${nome}`} onClick={() => tirar(arquivo, nome)}>Tirar</button>
        </span>
      </li>;
    })}</ul>}
    {aberto && <img className="morada-nota-foto" src={aberto.url} alt="Nota fiscal juntada" />}
    {conta ? arquivos.length < NOTAS_MAX && <label className="ds-elo">{ocupado ? 'Enviando…' : 'Juntar foto ou PDF'}
      <input type="file" accept="image/*,application/pdf" className="sr-only" disabled={ocupado}
        onChange={e => { const arquivo = e.target.files?.[0]; e.target.value = ''; void juntar(arquivo); }} />
    </label> : <p className="liceu-nota">Para juntar a nota, entre na sua conta.</p>}
    <small>Ficam num espaço privado da sua conta, até 5 MB cada, até {NOTAS_MAX}. A exportação e a cópia de segurança não levam os arquivos.</small>
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    {confirmacao}
  </fieldset>;
}
