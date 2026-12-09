import { useId, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, PencilLine, Plus, Trash2 } from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { areaHref } from '@/components/elemental/navigation';
import { AguaDoHumor, corDaAgua } from '@/components/mare/AguaDoHumor';
import { RegistroDeMare } from '@/components/mare/RegistroDeMare';
import { Semana } from '@/components/mare/Semana';
import { MesDaMare, PadroesDaMare } from '@/components/mare/PadroesDaMare';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { CHAVE_DO_APOIO, DIAS_PARA_APOIO, mostrarApoio } from '@/lib/mare/apoio';
import { baixar, paraCsv, paraJson } from '@/lib/mare/exportar';
import { IA_DISPONIVEL, MENSAGEM_IA_INDISPONIVEL } from '@/lib/mare/reflexao';
import { AREA_EMOCOES, EMOCOES, MOTIVOS, chaveDoDia, dataDaChave, degrauDe, nomeDaEnergia, registrosDoDia, valorDoDia, type RegistroMare } from '@/lib/mare/registros';
import { mareNosCiclos } from '@/stores/app/mare';
import { useAppStore } from '@/stores/appStore';
import './mare.css';

const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const nomeDaEmocao = (id: string) => EMOCOES.find(item => item.id === id)?.nome ?? id;
const nomeDoMotivo = (id: string) => MOTIVOS.find(item => item.id === id)?.nome ?? id;
const somarDias = (data: Date, dias: number) => new Date(data.getFullYear(), data.getMonth(), data.getDate() + dias, 12);
const leitura = (chave: string | null): Date | null => chave && /^\d{4}-\d{2}-\d{2}$/.test(chave) ? dataDaChave(chave) : null;
const rotuloDoDia = (chave: string, hoje: string) => chave === hoje ? 'Hoje' : dataDaChave(chave).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/** O módulo Maré (ADR-007): humor e emoções. A tela inicial mostra a faixa de dias, os registros do dia escolhido e a semana. */
export function Mare() {
  const id = useId();
  const [params, setParams] = useSearchParams();
  const mares = useAppStore(state => state.mares), habits = useAppStore(state => state.habits);
  const { removeMare, removeAllMares, putMareInCycles, takeMareOutOfCycles } = useAppStore.getState();
  const hoje = chaveDoDia(new Date());
  const escolhido = leitura(params.get('dia')), selecionado = escolhido && chaveDoDia(escolhido) <= hoje ? chaveDoDia(escolhido) : hoje;
  const dia = dataDaChave(selecionado);
  const [fimDaFaixa, setFimDaFaixa] = useState<Date>(() => somarDias(dia, 0));
  const [registrando, setRegistrando] = useState(params.get('registrar') === '1'), [editando, setEditando] = useState<RegistroMare | undefined>();
  const [apagar, setApagar] = useState<{ id: string } | 'todos' | null>(null), [mensagem, setMensagem] = useState('');
  const ciclo = mareNosCiclos(habits);
  const [dispensadoEm, setDispensadoEm] = useState<string | null>(() => { try { return localStorage.getItem(CHAVE_DO_APOIO); } catch { return null; } });
  const [incluirNota, setIncluirNota] = useState(false), [aviso, setAviso] = useState('');
  const apoio = mostrarApoio(mares, hoje, dispensadoEm);
  const dispensarApoio = () => { try { localStorage.setItem(CHAVE_DO_APOIO, hoje); } catch { /* sem armazenamento: o cartão só some nesta visita */ } setDispensadoEm(hoje); };
  const exportar = (formato: 'csv' | 'json') => {
    const opcoes = { incluirNota }, base = `mare-${hoje}`;
    if (formato === 'csv') baixar(`${base}.csv`, paraCsv(mares, opcoes), 'text/csv'); else baixar(`${base}.json`, paraJson(mares, opcoes), 'application/json');
    setAviso(`Arquivo ${formato.toUpperCase()} baixado no seu aparelho${incluirNota ? ', com as notas' : ', sem as notas'}. Guarde-o com cuidado.`);
  };

  const faixa = useMemo(() => Array.from({ length: 7 }, (_, i) => somarDias(fimDaFaixa, i - 6)), [fimDaFaixa]);
  const escolher = (data: Date) => { setParams(chaveDoDia(data) === hoje ? {} : { dia: chaveDoDia(data) }, { replace: true }); };
  const mover = (dias: number) => { const novo = somarDias(fimDaFaixa, dias); setFimDaFaixa(chaveDoDia(novo) > hoje ? new Date() : novo); };
  const doDia = registrosDoDia(mares, selecionado), valorHoje = valorDoDia(mares, hoje), valorEscolhido = valorDoDia(mares, selecionado);
  const fechar = () => { setRegistrando(false); setEditando(undefined); if (params.get('registrar')) { const proximo = new URLSearchParams(params); proximo.delete('registrar'); setParams(proximo, { replace: true }); } };

  if (registrando || editando) return <AppLayout><div className="elemental-system mare">
    <RegistroDeMare dia={dia} editando={editando} aoFechar={fechar} />
  </div></AppLayout>;

  return <AppLayout>
    <div className="elemental-system mare">
      <nav aria-label="Navegação da Maré"><Link className="ds-elo" to={areaHref('agua', AREA_EMOCOES)}><ArrowLeft size={16} aria-hidden="true" />Emoções &amp; Saúde Mental</Link></nav>
      <header className="mare-topo">
        <AguaDoHumor valor={valorHoje} tamanho={150} titulo={valorHoje === null ? 'A água de hoje, em repouso' : `A água de hoje: ${degrauDe(valorHoje).nome}`} />
        <div><h1>Maré</h1>
          <p>{valorHoje === null ? 'Hoje ainda sem registro. Como você está?' : `Hoje: ${degrauDe(valorHoje).nome.toLowerCase()}.`}</p>
          <div className="mare-acoes-linha">
            {ciclo
              ? <button type="button" className="ds-elo" onClick={() => { takeMareOutOfCycles(); setMensagem('A Maré saiu dos Ciclos. Registrar continua somando pontos, mas ela deixa de contar na Harmonia.'); }}>Tirar dos Ciclos</button>
              : <button type="button" className="ds-botao" onClick={() => { putMareInCycles(); setMensagem('A Maré entrou nos Ciclos e passa a contar na Harmonia do dia.'); }}>Colocar nos Ciclos</button>}
          </div></div>
      </header>

      {apoio && <aside className="mare-apoio" aria-label="Um cuidado">
        <p><strong>Tem sido um período difícil.</strong> Os últimos {DIAS_PARA_APOIO} dias ou mais foram pesados. Conversar com alguém pode ajudar, e você não precisa passar por isso sozinho.</p>
        <p>O CVV atende de graça, 24 horas, pelo telefone <a href="tel:188"><strong>188</strong></a> ou pelo chat em <a href="https://cvv.org.br" target="_blank" rel="noreferrer">cvv.org.br</a>. Em risco imediato, ligue 192 (SAMU).</p>
        <div className="mare-acoes-linha"><button type="button" className="ds-elo" onClick={dispensarApoio}>Agora não</button></div>
      </aside>}

      <section aria-labelledby={`${id}-dias`}>
        <div className="ds-secao"><h2 id={`${id}-dias`}>Dias</h2>
          {selecionado !== hoje && <button type="button" className="ds-elo" onClick={() => { setFimDaFaixa(new Date()); escolher(new Date()); }}>Voltar para hoje</button>}</div>
        <div className="mare-faixa">
          <button type="button" className="ds-elo" aria-label="Mostrar sete dias anteriores" onClick={() => mover(-7)}><ChevronLeft size={18} aria-hidden="true" /></button>
          <ol>{faixa.map(data => {
            const chave = chaveDoDia(data), valor = valorDoDia(mares, chave), futuro = chave > hoje;
            return <li key={chave}><button type="button" disabled={futuro} aria-pressed={chave === selecionado} onClick={() => escolher(data)}
              aria-label={`${rotuloDoDia(chave, hoje)}${valor === null ? ', sem registro' : `, ${degrauDe(valor).nome}`}`}>
              <small aria-hidden="true">{data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small>
              <span className="mare-bolinha" data-vazia={valor === null ? '' : undefined} style={valor === null ? undefined : { background: corDaAgua(valor) }} aria-hidden="true" />
              <b aria-hidden="true">{data.getDate()}</b></button></li>;
          })}</ol>
          <button type="button" className="ds-elo" aria-label="Mostrar próximos sete dias" disabled={chaveDoDia(fimDaFaixa) >= hoje} onClick={() => mover(7)}><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </section>

      <section aria-labelledby={`${id}-dia`}>
        <div className="ds-secao"><h2 id={`${id}-dia`}>{rotuloDoDia(selecionado, hoje)}</h2>
          <button type="button" className="ds-botao" onClick={() => setRegistrando(true)}><Plus size={16} aria-hidden="true" />Registrar{selecionado === hoje ? '' : ' neste dia'}</button></div>
        <p className="mare-mensagem" role="status">{mensagem}</p>
        {doDia.length === 0 ? <p className="mare-vazio">{selecionado === hoje ? 'Nenhum registro hoje.' : 'Nenhum registro neste dia.'} Registrar é opcional e leva menos de um minuto.</p>
          : <ul className="mare-linha-do-tempo">{doDia.map(registro => <li key={registro.id}>
            <span className="mare-bolinha" style={{ background: corDaAgua(registro.valor) }} aria-hidden="true" />
            <div><strong>{degrauDe(registro.valor).nome}</strong>
              <small>{registro.tipo === 'dia' && registro.dia !== hoje ? 'Registrado neste dia' : hora(registro.registradoEm)}</small>
              {registro.energia !== null && registro.energia !== undefined && <small>Energia: {nomeDaEnergia(registro.energia).toLowerCase()}</small>}
              {registro.emocoes.length > 0 && <p>{registro.emocoes.map(nomeDaEmocao).join(', ')}</p>}
              {registro.motivos.length > 0 && <p className="mare-motivos">Por causa de: {registro.motivos.map(nomeDoMotivo).join(', ')}</p>}
              {registro.nota && <p className="mare-nota-lida">{registro.nota}</p>}</div>
            <div className="mare-linha-acoes">
              <button type="button" className="ds-elo" aria-label={`Editar o registro de ${degrauDe(registro.valor).nome}`} onClick={() => setEditando(registro)}><PencilLine size={16} aria-hidden="true" />Editar</button>
              <button type="button" className="ds-elo" aria-label={`Apagar o registro de ${degrauDe(registro.valor).nome}`} onClick={() => setApagar({ id: registro.id })}><Trash2 size={16} aria-hidden="true" />Apagar</button>
            </div></li>)}</ul>}
        {valorEscolhido !== null && doDia.length > 1 && <p className="mare-dica">O humor do dia, pela média dos registros: {degrauDe(valorEscolhido).nome.toLowerCase()}.</p>}
      </section>

      <section aria-labelledby={`${id}-semana`}>
        <div className="ds-secao"><h2 id={`${id}-semana`}>Semana</h2></div>
        <Semana registros={mares} fim={new Date()} />
      </section>

      <section aria-labelledby={`${id}-mes`}>
        <div className="ds-secao"><h2 id={`${id}-mes`}>Mês</h2></div>
        <MesDaMare registros={mares} selecionado={selecionado} aoEscolher={chave => { const data = dataDaChave(chave); setFimDaFaixa(data); escolher(data); }} />
      </section>

      <section aria-labelledby={`${id}-padroes`}>
        <div className="ds-secao"><h2 id={`${id}-padroes`}>Padrões</h2></div>
        <PadroesDaMare registros={mares} />
      </section>

      {mares.length > 0 && <section aria-labelledby={`${id}-dados`}>
        <h2 id={`${id}-dados`}>Seus dados</h2>
        <p className="mare-dica">Os registros são seus. Nada sai do aparelho sem você pedir.</p>
        <label className="mare-nota-opcao"><input type="checkbox" checked={incluirNota} onChange={event => setIncluirNota(event.target.checked)} /> Incluir as notas no arquivo</label>
        <div className="mare-acoes-linha">
          <button type="button" className="ds-botao" onClick={() => exportar('csv')}>Exportar CSV</button>
          <button type="button" className="ds-elo" onClick={() => exportar('json')}>Exportar JSON</button>
          <button type="button" className="ds-elo" onClick={() => setAviso(IA_DISPONIVEL ? '' : MENSAGEM_IA_INDISPONIVEL)}>Refletir com IA</button>
        </div>
        <p className="mare-mensagem" role="status">{aviso}</p>
        <div className="mare-acoes-linha"><button type="button" className="ds-elo" onClick={() => setApagar('todos')}><Trash2 size={16} aria-hidden="true" />Apagar todos os registros</button></div>
      </section>}
    </div>

    <AlertDialog open={apagar !== null} onOpenChange={aberto => { if (!aberto) setApagar(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{apagar === 'todos' ? 'Apagar todos os registros da Maré?' : 'Apagar este registro?'}</AlertDialogTitle>
          <AlertDialogDescription>{apagar === 'todos'
            ? 'Todos os registros de humor, emoções, motivos e notas saem deste aparelho e da sua conta. Não dá para desfazer.'
            : 'O registro sai deste aparelho e da sua conta. Não dá para desfazer.'}
          {' Se era o último do dia, os pontos do dia saem junto.'}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => {
            if (apagar === 'todos') { removeAllMares(); setMensagem('Todos os registros foram apagados.'); }
            else if (apagar) { removeMare(apagar.id); setMensagem('Registro apagado.'); }
            setApagar(null);
          }}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </AppLayout>;
}

export default Mare;
