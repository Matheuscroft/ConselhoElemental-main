/** Presenças: quem a pessoa cultua (ADR-031, seção 12). O app guarda, não orienta, e só ela vê. */
import { useState } from 'react';
import { Play, Plus, Trash2 } from 'lucide-react';
import { DIAS, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { TIPOS_DE_PRESENCA, ehDiaDela, presencasDe } from '@/lib/altar/camada';
import { LIMITES, rituaisDe, type Presenca, type TipoDePresenca } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';

const loja = useAppStore.getState, NENHUM = 'nenhum';
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const dois = (valor: string) => valor.padStart(2, '0');
const quando = ({ semana, data }: Presenca) => [semana !== undefined && DIAS[semana], data && `${Number(data.slice(3))} de ${MESES[Number(data.slice(0, 2)) - 1].toLowerCase()}`].filter(Boolean).join(' · ');

/** Na aba Hoje, só no dia de alguém. */
export function PresencasDeHoje({ hoje, aoFazer }: { hoje: string; aoFazer: (ritualId: string) => void }) {
  const itens = useAppStore(state => state.altarItens), rituais = rituaisDe(itens), deHoje = presencasDe(itens).filter(item => !item.guardada && ehDiaDela(item, hoje));
  if (!deHoje.length) return null;
  return <section className="ds-moldura" aria-labelledby="altar-dia-de">
    <h2 id="altar-dia-de" className="ds-titulo-ornado">Hoje é dia de</h2>
    <ul className="liceu-lista liceu-fios">{deHoje.map(item => <li key={item.id} className="altar-comigo altar-presenca">
      <strong>{item.nome}</strong>{item.oferece && <small>{item.oferece}</small>}
      {item.oracao && <p className="altar-frase">{item.oracao}</p>}
      {rituais.filter(ritual => !ritual.guardado && item.ritualIds?.includes(ritual.id)).map(ritual => <button key={ritual.id} type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoFazer(ritual.id)}><Play size={16} aria-hidden="true" />{ritual.nome}</button>)}
    </li>)}</ul>
  </section>;
}

export function Presencas() {
  const todas = presencasDe(useAppStore(state => state.altarItens)), ativas = todas.filter(item => !item.guardada), guardadas = todas.filter(item => item.guardada), [folha, setFolha] = useState<{ presenca?: Presenca } | null>(null);
  const linha = (item: Presenca) => <li key={item.id}><button type="button" className="altar-pratica" onClick={() => setFolha({ presenca: item })}><strong>{item.nome}</strong><small>{[TIPOS_DE_PRESENCA.find(tipo => tipo.id === item.tipo)?.nome, quando(item)].filter(Boolean).join(' · ')}</small></button></li>;
  return <section className="ds-moldura" aria-labelledby="altar-presencas">
    <h2 id="altar-presencas" className="ds-titulo-ornado">Presenças</h2>
    {ativas.length > 0 ? <ul className="liceu-lista liceu-fios">{ativas.map(linha)}</ul> : <p className="liceu-nota altar-quieto">Quem você cultua, com o dia, a oração e o que oferece. Só você vê.</p>}
    {guardadas.length > 0 && <details className="altar-grupo"><summary>Guardadas <small>{guardadas.length}</small></summary><ul className="liceu-lista liceu-fios">{guardadas.map(linha)}</ul></details>}
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha({})}><Plus size={16} aria-hidden="true" />Nova presença</button></div>
    {folha && <FolhaDaPresenca presenca={folha.presenca} aoFechar={() => setFolha(null)} />}
  </section>;
}

function FolhaDaPresenca({ presenca, aoFechar }: { presenca?: Presenca; aoFechar: () => void }) {
  const rituais = rituaisDe(useAppStore(state => state.altarItens)).filter(ritual => !ritual.guardado || presenca?.ritualIds?.includes(ritual.id)), [pedir, confirmacao] = useConfirmar();
  const [nome, setNome] = useState(presenca?.nome ?? ''), [tipo, setTipo] = useState<TipoDePresenca>(presenca?.tipo ?? 'divindade'), [semana, setSemana] = useState(presenca?.semana === undefined ? NENHUM : String(presenca.semana));
  const [mes, setMes] = useState(presenca?.data ? String(Number(presenca.data.slice(0, 2))) : NENHUM), [dia, setDia] = useState(presenca?.data ? String(Number(presenca.data.slice(3))) : '');
  const [oferece, setOferece] = useState(presenca?.oferece ?? ''), [oracao, setOracao] = useState(presenca?.oracao ?? ''), [nota, setNota] = useState(presenca?.nota ?? ''), [ligados, setLigados] = useState<string[]>(presenca?.ritualIds ?? []), [erro, setErro] = useState('');
  const salvar = () => {
    const falha = tentar(() => {
      if (mes !== NENHUM && !dia.trim()) throw new Error('Falta o dia da data.');
      loja().guardarPresenca({ nome, tipo, semana: semana === NENHUM ? undefined : Number(semana), data: mes === NENHUM ? undefined : `${dois(mes)}-${dois(dia.trim())}`, oferece, oracao, nota, ritualIds: ligados }, presenca?.id);
    });
    setErro(falha);
    if (!falha) aoFechar();
  };
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{presenca ? presenca.nome : 'Nova presença'}</SheetTitle><SheetDescription>Do seu jeito e com as suas palavras.</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(); }}>
        <label className="ds-campo"><span>Nome</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} /></label>
        <div className="ds-campo"><span>Quem é</span><Seletor rotulo="Quem é" opcoes={TIPOS_DE_PRESENCA.map(item => ({ valor: item.id, rotulo: item.nome }))} value={tipo} onChange={valor => setTipo(valor as TipoDePresenca)} /></div>
        <div className="ds-campo"><span>Dia da semana (opcional)</span><Seletor rotulo="Dia da semana" opcoes={[{ valor: NENHUM, rotulo: 'Nenhum' }, ...DIAS.map((rotulo, i) => ({ valor: String(i), rotulo }))]} value={semana} onChange={setSemana} /></div>
        <div className="liceu-duas">
          <div className="ds-campo"><span>Data no ano (opcional)</span><Seletor rotulo="Mês da data" opcoes={[{ valor: NENHUM, rotulo: 'Nenhuma' }, ...MESES.map((rotulo, i) => ({ valor: String(i + 1), rotulo }))]} value={mes} onChange={setMes} /></div>
          {mes !== NENHUM && <label className="ds-campo"><span>Dia</span><input inputMode="numeric" value={dia} maxLength={2} onChange={e => setDia(e.target.value.replace(/\D/g, ''))} /></label>}
        </div>
        <label className="ds-campo"><span>O que você oferece (opcional)</span><input value={oferece} maxLength={LIMITES.texto} onChange={e => setOferece(e.target.value)} placeholder="Flores brancas, água, uma vela" /></label>
        <label className="ds-campo"><span>Oração (opcional)</span><textarea rows={4} maxLength={LIMITES.nota} value={oracao} onChange={e => setOracao(e.target.value)} /></label>
        {rituais.length > 0 && <div className="ds-campo"><span>Rituais ligados</span><div className="ds-fichas ds-fichas--linha" role="group" aria-label="Rituais ligados">{rituais.map(ritual => <button key={ritual.id} type="button" aria-pressed={ligados.includes(ritual.id)} onClick={() => setLigados(ligados.includes(ritual.id) ? ligados.filter(item => item !== ritual.id) : [...ligados, ritual.id])}>{ritual.nome}</button>)}</div></div>}
        <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={2} maxLength={LIMITES.nota} value={nota} onChange={e => setNota(e.target.value)} /></label>
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
          {presenca && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { loja().arquivarNoAltar(presenca.id, !presenca.guardada); aoFechar(); }}>{presenca.guardada ? 'Trazer de volta' : 'Guardar'}</button>}
          {presenca && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({ titulo: `Apagar "${presenca.nome}"?`, texto: 'Saem o nome, a oração e as notas. O diário fica. Não dá para desfazer.', acao: 'Apagar', aoConfirmar: () => { loja().removerDaCamada(presenca.id); aoFechar(); } })}><Trash2 size={16} aria-hidden="true" />Apagar</button>}</div>
      </form>
      {confirmacao}
    </SheetContent>
  </Sheet>;
}
