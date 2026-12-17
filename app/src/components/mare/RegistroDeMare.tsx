import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, ChevronLeft, Info, Plus, X, Zap } from 'lucide-react';
import { FlorViva } from './FlorViva';
import { ReguaDoHumor, passarDegrau } from './AguaDoHumor';
import { tocarSelo, vibrarDeLeve } from '@/lib/audio';
import { GRUPOS_DE_MOTIVOS, energiaPorExtenso, gruposDeEmocoes } from '@/lib/mare/leituras';
import { EMOCOES, LIMITES, MOTIVOS, chaveDoDia, degrauDe, nomeDaEnergia, regiaoDe, type EntradaMare, type RegistroMare } from '@/lib/mare/registros';
import { DURATION } from '@/lib/motion/motion';
import { useAppStore } from '@/stores/appStore';

type Passo = 'regua' | 'emocoes' | 'contexto' | 'fim';
const PASSOS = ['regua', 'emocoes', 'contexto'] as const;
/** A régua da energia: do cinza-azulado apagado ao dourado aceso, sem vermelho. */
const CORES_DA_ENERGIA = ['#56627f', '#68789a', '#7d93b3', '#8fb0b8', '#a9c0a0', '#c9c67c', '#e8cf74'];
const erroDe = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível salvar.';
const alternar = (lista: readonly string[], id: string) => lista.includes(id) ? lista.filter(item => item !== id) : [...lista, id];
const nomes = (ids: readonly string[], catalogo: ReadonlyArray<{ id: string; nome: string }>) => ids.map(id => catalogo.find(item => item.id === id)?.nome ?? id).join(', ');
/** O fim: a flor volta ao centro, desfaz-se em luz e a folha sai sozinha. */
const ATE_DESFAZER = DURATION.conjure, ATE_FECHAR = DURATION.conjure * 4;

/**
 * O registro em tela cheia (ADR-007): a flor no centro, depois as emoções, depois o que está por trás e a nota.
 * Um só gesto já basta: "Registrar agora" guarda em qualquer passo. Nada aqui sugere diagnóstico.
 * A flor é também o controle: arrastar para os lados muda o sentimento; para cima e para baixo, a energia.
 */
export function RegistroDeMare({ dia, editando, aoFechar }: { dia: Date; editando?: RegistroMare; aoFechar: (registro?: RegistroMare) => void }) {
  const id = useId();
  const mares = useAppStore(state => state.mares);
  const folha = useRef<HTMLDivElement>(null), rolo = useRef<HTMLDivElement>(null);
  const [passo, setPasso] = useState<Passo>('regua'), [volta, setVolta] = useState(false);
  // Uma só avaliação, que vale para o dia inteiro: os registros antigos de "agora" continuam como estão.
  const tipo: EntradaMare['tipo'] = editando?.tipo ?? 'dia';
  const [valor, setValor] = useState(editando?.valor ?? 0), [solto, setSolto] = useState<number | null>(null);
  const [energia, setEnergia] = useState<number | null>(editando?.energia ?? null), [energiaSolta, setEnergiaSolta] = useState<number | null>(null);
  const [emocoes, setEmocoes] = useState<string[]>(editando?.emocoes ?? []);
  const [motivos, setMotivos] = useState<string[]>(editando?.motivos ?? []);
  const [nota, setNota] = useState(editando?.nota ?? '');
  const [todas, setTodas] = useState(() => (editando?.emocoes ?? []).some(item => EMOCOES.find(e => e.id === item)?.regiao !== regiaoDe(editando?.valor ?? 0)));
  const [explicar, setExplicar] = useState(false), [erro, setErro] = useState(''), [salvo, setSalvo] = useState<RegistroMare | null>(null), [desfeita, setDesfeita] = useState(false);
  const gesto = useRef<{ x: number; y: number; valor: number; energia: number; eixo: 'x' | 'y' | null } | null>(null);
  const indice = PASSOS.indexOf(passo as typeof PASSOS[number]);
  const hoje = chaveDoDia(dia) === chaveDoDia(new Date());
  const grupos = useMemo(() => gruposDeEmocoes(valor, { energia, todas, registros: mares }), [valor, energia, todas, mares]);

  const aoMudarValor = (novo: number) => {
    setValor(novo);
    // Quem mudou de lado da régua escolhe de novo: uma emoção do outro lado não fica marcada sem ser vista.
    if (regiaoDe(novo) !== regiaoDe(valor)) { setEmocoes([]); setTodas(false); }
  };
  const ir = (proximo: Passo, paraTras = false) => { setErro(''); setExplicar(false); setVolta(paraTras); setPasso(proximo); rolo.current?.scrollTo({ top: 0 }); };
  const salvar = () => {
    try {
      const { addMare, updateMare } = useAppStore.getState(), entrada: EntradaMare = { tipo, valor, energia, emocoes, motivos, nota };
      setSalvo(editando ? updateMare(editando.id, entrada) : addMare(entrada, dia));
      tocarSelo(); ir('fim');
    } catch (error) { setErro(erroDe(error)); }
  };
  // Fechar tem saída: a folha desce e só então a tela de baixo volta, com o foco em quem abriu.
  const [fechando, setFechando] = useState(false), [quemAbriu] = useState(() => document.activeElement);
  const avisar = useRef(aoFechar);
  useEffect(() => { avisar.current = aoFechar; });
  useEffect(() => { if (!fechando) return; const relogio = setTimeout(() => avisar.current(salvo ?? undefined), DURATION.reveal); return () => clearTimeout(relogio); }, [fechando, salvo]);
  useEffect(() => {
    if (!salvo) return;
    const desfaz = setTimeout(() => setDesfeita(true), ATE_DESFAZER), fecha = setTimeout(() => setFechando(true), ATE_FECHAR);
    return () => { clearTimeout(desfaz); clearTimeout(fecha); };
  }, [salvo]);

  const pegar = (evento: PointerEvent) => { if (passo !== 'regua') return; evento.currentTarget.setPointerCapture(evento.pointerId); gesto.current = { x: evento.clientX, y: evento.clientY, valor, energia: energia ?? 0, eixo: null }; };
  const puxar = (evento: PointerEvent) => {
    const g = gesto.current;
    if (!g) return;
    const dx = evento.clientX - g.x, dy = g.y - evento.clientY;
    if (!g.eixo) { if (Math.hypot(dx, dy) < 8) return; g.eixo = Math.abs(dy) > Math.abs(dx) * 1.2 ? 'y' : 'x'; }
    const curso = evento.currentTarget.clientWidth * .85, livre = (de: number, anda: number) => Math.max(-3, Math.min(3, de + anda / curso * 6));
    if (g.eixo === 'x') { const novo = livre(g.valor, dx), degrau = Math.round(novo); setSolto(novo); if (degrau !== valor) { passarDegrau(degrau); aoMudarValor(degrau); } }
    else { const novo = livre(g.energia, dy), degrau = Math.round(novo); setEnergiaSolta(novo); if (degrau !== energia) { passarDegrau(degrau); setEnergia(degrau); } }
  };
  const largar = () => { gesto.current = null; setSolto(null); setEnergiaSolta(null); };

  const marcados = (total: number, limite: number) => total >= limite;
  const chips = (itens: ReadonlyArray<{ id: string; nome: string }>, escolhidos: readonly string[], mudar: (id: string) => void, limite: number) => <ul className="mare-chips">
    {itens.map(item => { const ligado = escolhidos.includes(item.id); return <li key={item.id}><button type="button" aria-pressed={ligado} disabled={!ligado && marcados(escolhidos.length, limite)} onClick={() => { vibrarDeLeve(); mudar(item.id); }}>
      {ligado && <Check size={16} aria-hidden="true" />}{item.nome}</button></li>; })}</ul>;

  const resumo = passo === 'contexto' && emocoes.length > 0 ? nomes(emocoes, EMOCOES) : energia !== null ? energiaPorExtenso(energia) : '';
  return <Dialog.Root open={!fechando} onOpenChange={aberto => { if (!aberto) setFechando(true); }}>
    <Dialog.Portal>
      <Dialog.Content ref={folha} className="elemental-system mare mare-fluxo" data-passo={passo} data-sentido={volta ? 'volta' : 'vai'} aria-describedby={undefined}
        onOpenAutoFocus={evento => { evento.preventDefault(); folha.current?.focus({ preventScroll: true }); }}
        onCloseAutoFocus={evento => { evento.preventDefault(); const volta = quemAbriu instanceof HTMLElement && quemAbriu !== document.body && quemAbriu.isConnected ? quemAbriu : document.querySelector<HTMLElement>('.mare-resumo .ds-botao'); volta?.focus({ preventScroll: true }); }}
        onEscapeKeyDown={evento => { if (passo === 'emocoes' || passo === 'contexto') { evento.preventDefault(); ir(PASSOS[indice - 1], true); } }}>
        <header className="mare-fluxo-topo">
          {indice > 0 ? <button type="button" className="mare-redondo" aria-label="Voltar" onClick={() => ir(PASSOS[indice - 1], true)}><ChevronLeft size={20} aria-hidden="true" /></button> : <span />}
          <p>{editando ? 'Corrigir registro' : hoje ? 'Hoje' : dia.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
            {passo !== 'fim' && <span className="mare-passos" aria-label={`Passo ${indice + 1} de ${PASSOS.length}`}>{PASSOS.map((item, i) => <i key={item} data-feito={i <= indice ? '' : undefined} />)}</span>}</p>
          <Dialog.Close className="mare-redondo" aria-label="Fechar"><X size={20} aria-hidden="true" /></Dialog.Close>
        </header>

        <div className="mare-fluxo-flor" onPointerDown={pegar} onPointerMove={puxar} onPointerUp={largar} onPointerCancel={largar}>
          <FlorViva valor={solto ?? valor} energia={energiaSolta ?? energia} desfeita={desfeita} tinge={folha} rotulo={`Água: ${degrauDe(valor).nome}`} />
        </div>

        <div ref={rolo} className="mare-fluxo-rolo">
          {passo === 'regua' && <section key="regua" className="mare-passo">
            <div className="mare-passo-titulo"><Dialog.Title>{hoje ? 'Como você está?' : 'Como foi esse dia?'}</Dialog.Title></div>
            <span className="mare-fluxo-vao" aria-hidden="true" />
            <p className="mare-degrau"><strong key={valor}>{degrauDe(valor).nome}</strong></p>
            <ReguaDoHumor valor={valor} solto={solto} aoArrastar={setSolto} aoMudar={aoMudarValor} />
            {energia === null
              ? <button type="button" className="mare-energia-ficha" onClick={() => setEnergia(0)}><Plus size={16} aria-hidden="true" />Energia</button>
              : <div className="mare-energia">
                <p><Zap size={16} aria-hidden="true" /><span>{energiaPorExtenso(energia)}</span>
                  <button type="button" aria-label="Não informar a energia" onClick={() => setEnergia(null)}><X size={16} aria-hidden="true" /></button></p>
                <ReguaDoHumor valor={energia} solto={energiaSolta} aoArrastar={setEnergiaSolta} aoMudar={setEnergia} rotulo="Energia" nomeDe={nomeDaEnergia} cores={CORES_DA_ENERGIA} pontas={['Sem energia', 'Muita energia']} />
              </div>}
            {energia === null && <p className="mare-guia">Arraste a própria flor: para os lados muda o humor, para cima e para baixo a energia.</p>}
          </section>}

          {(passo === 'emocoes' || passo === 'contexto') && <section key={passo} className="mare-passo">
            <div className="mare-fluxo-resumo"><strong>{degrauDe(valor).nome}</strong>{resumo && <span>{resumo}</span>}</div>
            {passo === 'emocoes' ? <>
              <div className="mare-passo-titulo"><Dialog.Title>O que descreve melhor?</Dialog.Title>
                <button type="button" className="mare-redondo" data-quieto="" aria-label="Humor e emoção, qual a diferença?" aria-expanded={explicar} aria-controls={`${id}-info`} onClick={() => setExplicar(v => !v)}><Info size={20} aria-hidden="true" /></button></div>
              {explicar && <div id={`${id}-info`} className="mare-explica" role="note">
                <p><strong>Humor</strong> é o tom de fundo: dura de horas a dias e não precisa de um motivo. É a flor.</p>
                <p><strong>Emoção</strong> é a reação a algo: dura de segundos a minutos. São as palavras daqui. Não há certo nem errado.</p></div>}
              {grupos.map(grupo => <div key={grupo.id} className="mare-grupo" role="group" aria-label={grupo.nome || 'Emoções'}>
                {grupo.nome && <h3>{grupo.nome}</h3>}{chips(grupo.itens, emocoes, item => setEmocoes(atual => alternar(atual, item)), LIMITES.emocoes)}</div>)}
              <button type="button" className="ds-elo mare-todas" aria-expanded={todas} onClick={() => setTodas(v => !v)}>{todas ? 'Mostrar só as deste lado' : 'Ver todas as emoções'}</button>
            </> : <>
              <div className="mare-passo-titulo"><Dialog.Title>O que está por trás disso?</Dialog.Title></div>
              {GRUPOS_DE_MOTIVOS.map(grupo => <div key={grupo.id} className="mare-grupo" role="group" aria-label={grupo.nome}>
                <h3>{grupo.nome}</h3>{chips(grupo.itens, motivos, item => setMotivos(atual => alternar(atual, item)), LIMITES.motivos)}</div>)}
              <label className="mare-nota"><span>Quer contar mais?</span>
                <textarea rows={3} maxLength={LIMITES.nota} value={nota} onChange={evento => setNota(evento.target.value)} placeholder="O que aconteceu, o que você percebeu…" />
                <small>A nota fica só com você: não aparece em notificações nem em outras telas.</small></label>
            </>}
          </section>}
        </div>

        {passo === 'fim' && salvo ? <div className="mare-fim" role="status">
          <Dialog.Title><Check size={24} aria-hidden="true" />{editando ? 'Registro atualizado' : 'Registrado'}</Dialog.Title>
          <p>{degrauDe(salvo.valor).nome}{salvo.motivos.length > 0 && ` · ${nomes(salvo.motivos.slice(0, 2), MOTIVOS)}`}</p></div>
          : <footer className="mare-fluxo-pe">
            {erro && <p className="mare-erro" role="alert">{erro}</p>}
            {passo === 'contexto'
              ? <button type="button" className="ds-botao" data-tipo="primario" onClick={salvar}>{editando ? 'Salvar' : 'Registrar'}</button>
              : <><button type="button" className="ds-botao" data-tipo="fantasma" onClick={salvar}>{editando ? 'Salvar assim' : 'Registrar agora'}</button>
                <button type="button" className="ds-botao" data-tipo="primario" onClick={() => ir(PASSOS[indice + 1])}>{passo === 'emocoes' && emocoes.length === 0 ? 'Pular' : 'Continuar'}</button></>}
          </footer>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
