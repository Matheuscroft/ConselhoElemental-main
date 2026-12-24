import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { numero, tentar } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { Bicho, Consulta, Peso, Vacina } from '@/lib/bestiario/tipos';
import { nomesDeVacina } from '@/lib/bestiario/vacinas';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';

export type PedidoDeSaude = { tipo: 'vacina'; item: Vacina | null; /** Registrar a dose que estava marcada. */ nome?: string } | { tipo: 'consulta'; item: Consulta | null } | { tipo: 'peso'; item: Peso | null };
const loja = useAppStore.getState;
const TITULO = { vacina: ['Nova vacina', 'Editar a vacina'], consulta: ['Nova consulta', 'Editar a consulta'], peso: ['Anotar o peso', 'Peso anotado'] } as const;
const APOIO = { vacina: 'A próxima dose vira um encargo com data.', consulta: 'A que está marcada vira um encargo com data.', peso: 'Só um registro. O app não diz se é muito ou pouco.' } as const;

/** Uma vacina, uma consulta ou um peso. Os três têm a mesma folha; só mudam os campos. */
export function FolhaDaSaude({ bicho, pedido, aoFechar }: { bicho: Bicho; pedido: PedidoDeSaude; aoFechar: () => void }) {
  const [pedir, confirmacao] = useConfirmar(), { tipo, item } = pedido;
  return <Sheet open onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu bestiario ds-folha bestiario-folha">
      <SheetHeader><SheetTitle>{TITULO[tipo][item ? 1 : 0]}, {bicho.apelido}</SheetTitle><SheetDescription>{APOIO[tipo]}</SheetDescription></SheetHeader>
      {pedido.tipo === 'vacina' ? <DaVacina bicho={bicho} item={pedido.item} nome={pedido.nome} aoFechar={aoFechar} /> : pedido.tipo === 'consulta' ? <DaConsulta bicho={bicho} item={pedido.item} aoFechar={aoFechar} /> : <DoPeso bicho={bicho} item={pedido.item} aoFechar={aoFechar} />}
      {item && <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({
        titulo: 'Apagar este registro?', texto: tipo === 'peso' ? 'Não dá para desfazer.' : 'O encargo que ainda está aberto sai junto. Não dá para desfazer. Os pontos já ganhos ficam.', acao: 'Apagar', aoConfirmar: () => { loja().removerDaSaude(item.id); aoFechar(); },
      })}><Trash2 size={16} aria-hidden="true" />Apagar</button></div>}
      {confirmacao}
    </SheetContent>
  </Sheet>;
}

/** O valor em reais. Depois que vai ao Cofre, quem manda é lá. */
function CampoDoValor({ valor, noCofre, aoMudar }: { valor: string; noCofre?: string; aoMudar: (valor: string) => void }) {
  return <label className="ds-campo"><span>Valor em reais (opcional)</span><input inputMode="decimal" value={valor} disabled={!!noCofre} onChange={e => aoMudar(e.target.value)} placeholder="0,00" />{noCofre && <small>Este valor já está no Cofre; acerte lá.</small>}</label>;
}
const emTexto = (centavos: number | undefined) => centavos ? (centavos / 100).toFixed(2).replace('.', ',') : '';
const emCentavos = (texto: string) => { const reais = numero(texto); return reais === undefined ? undefined : Math.round(reais * 100); };

function useSalvar(aoFechar: () => void) {
  const [erro, setErro] = useState('');
  const salvar = (acao: () => number | void) => {
    let pontos = 0;
    const falha = tentar(() => { pontos = acao() || 0; });
    setErro(falha);
    if (falha) return;
    if (pontos) toast.success(`Encargo concluído: ${pontos} pontos em Água.`);
    aoFechar();
  };
  return { salvar, fim: <>{erro && <p className="liceu-erro" role="alert">{erro}</p>}<div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario">Salvar</button></div></> };
}

function DaVacina({ bicho, item, nome: marcada, aoFechar }: { bicho: Bicho; item: Vacina | null; nome?: string; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), { salvar, fim } = useSalvar(aoFechar), registros = useAppStore(state => state.bestiarioRegistros), nomes = item || marcada ? [] : nomesDeVacina(bicho.ficha?.especie, registros, bicho.id);
  const [nome, setNome] = useState(item?.nome ?? marcada ?? ''), [dia, setDia] = useState(item ? item.dia ?? '' : hoje), [proxima, setProxima] = useState(item?.proxima ?? ''), [lote, setLote] = useState(item?.lote ?? ''), [valor, setValor] = useState(emTexto(item?.valor)), [nota, setNota] = useState(item?.nota ?? '');
  return <form className="liceu-form bestiario-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(() => { const entrada = { nome, dia, proxima, lote, nota, valor: emCentavos(valor) }; return item ? loja().updateVacina(item.id, entrada) : loja().addVacina(bicho.id, entrada); }); }}>
    <label className="ds-campo"><span>Vacina</span><input value={nome} onChange={e => setNome(e.target.value)} maxLength={80} placeholder="O nome na carteirinha" /></label>
    {nomes.length > 0 && <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Nomes comuns">{nomes.map(outro => <button key={outro} type="button" aria-pressed={nome === outro} onClick={() => setNome(outro)}>{outro}</button>)}</div>}
    <div className="liceu-duas">
      <label className="ds-campo"><span>Dia da dose</span><CampoDeData rotulo="Dia da dose" value={dia} max={hoje} onChange={setDia} vazio="Ainda não tomou" /></label>
      <label className="ds-campo"><span>Próxima dose (opcional)</span><CampoDeData rotulo="Próxima dose" value={proxima} onChange={setProxima} vazio="Sem data" /></label>
    </div>
    <label className="ds-campo"><span>Lote (opcional)</span><input value={lote} onChange={e => setLote(e.target.value)} maxLength={60} /></label>
    <CampoDoValor valor={valor} noCofre={item?.noCofre} aoMudar={setValor} />
    <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={2} value={nota} onChange={e => setNota(e.target.value)} maxLength={500} /></label>
    {fim}
  </form>;
}

function DaConsulta({ bicho, item, aoFechar }: { bicho: Bicho; item: Consulta | null; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), { salvar, fim } = useSalvar(aoFechar);
  const [dia, setDia] = useState(item?.dia ?? ''), [motivo, setMotivo] = useState(item?.motivo ?? ''), [aconteceu, setAconteceu] = useState(item?.situacao === 'aconteceu'), [nota, setNota] = useState(item?.nota ?? ''), [valor, setValor] = useState(emTexto(item?.valor));
  return <form className="liceu-form bestiario-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(() => {
    const entrada = { dia, motivo, aconteceu, nota, valor: emCentavos(valor) };
    if (item) return loja().updateConsulta(item.id, entrada);
    loja().addConsulta(bicho.id, entrada);
  }); }}>
    <label className="ds-campo"><span>Motivo</span><input value={motivo} onChange={e => setMotivo(e.target.value)} maxLength={120} placeholder="Consulta de rotina" /></label>
    <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia da consulta" value={dia} max={aconteceu ? hoje : undefined} onChange={setDia} vazio="Escolha" /></label>
    {item?.situacao !== 'aconteceu' && <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Situação">
      <button type="button" role="radio" aria-checked={!aconteceu} onClick={() => setAconteceu(false)}>Marcada</button>
      <button type="button" role="radio" aria-checked={aconteceu} onClick={() => setAconteceu(true)}>Já aconteceu</button>
    </div>}
    <label className="ds-campo"><span>Nota (opcional)</span><textarea rows={3} value={nota} onChange={e => setNota(e.target.value)} maxLength={1000} placeholder="O que o veterinário disse" /></label>
    <CampoDoValor valor={valor} noCofre={item?.noCofre} aoMudar={setValor} />
    {fim}
  </form>;
}

function DoPeso({ bicho, item, aoFechar }: { bicho: Bicho; item: Peso | null; aoFechar: () => void }) {
  const hoje = dailyDateKey(new Date()), { salvar, fim } = useSalvar(aoFechar);
  const [quilos, setQuilos] = useState(item ? String(item.gramas / 1000).replace('.', ',') : ''), [dia, setDia] = useState(item?.dia ?? hoje);
  return <form className="liceu-form bestiario-folha-corpo" noValidate onSubmit={evento => { evento.preventDefault(); salvar(() => { loja().registrarPeso(bicho.id, Math.round((numero(quilos) ?? 0) * 1000), dia); }); }}>
    <div className="liceu-duas">
      <label className="ds-campo"><span>Peso em quilos</span><input inputMode="decimal" value={quilos} onChange={e => setQuilos(e.target.value)} placeholder="4,2" /></label>
      {item ? null : <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia do peso" value={dia} max={hoje} onChange={setDia} /></label>}
    </div>
    {fim}
  </form>;
}
