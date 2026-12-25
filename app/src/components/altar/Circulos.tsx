/** Círculos do Altar (ADR-038): rituais em grupo e egrégora. Mora em `/altar?grupo=…`; vazio é a lista. Só o ritual feito paga, como qualquer ritual. */
import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowLeft, Copy, Play, Plus, Share2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { CampoHora } from '@/components/cycles/CampoHora';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { Seletor } from '@/components/ui/Seletor';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import {
  LIMITES_DO_CIRCULO, ajustarCirculo, codigoLegivel, confirmarPresenca, convidarParaOCirculo, criarCirculo, desmarcarEncontro, egregora, encontrosEmOrdem, entrarNoCirculo, estadoDoEncontro, estive, euNo, marcarEncontro,
  mudarMeuNome, sairDoCirculo, tirarDoCirculo, verConvite, type Circulo, type ContaDoCirculo, type Convite, type Encontro,
} from '@/lib/altar/circulos';
import { elementosDosPassos, rituaisDe } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { SelosDosElementos } from './comum';
import { FazerRitual } from './FazerRitual';
import { quandoEm } from './quando';
import { useCirculos } from './useCirculos';

const para = (id = '') => `/altar?grupo=${id}`;
const quantas = (n: number, uma: string, varias: string) => `${n} ${n === 1 ? uma : varias}`;

/** Faz, espera e devolve a frase do erro; vazia se deu certo. */
const tentarNoServidor = async (acao: () => Promise<unknown>) => { try { await acao(); return ''; } catch (falha) { return falha instanceof Error ? falha.message : 'Não deu certo agora.'; } };

export function Circulos({ aberto, convite }: { aberto: string; convite?: string }) {
  const { conta, circulos, erro, recarregar } = useCirculos(), circulo = circulos?.find(item => item.id === aberto);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [aberto]);
  return <>
    <nav className="ds-trilha" aria-label="Navegação dos círculos"><Link className="ds-elo" to={circulo ? para() : '/altar?aba=rituais'}><ArrowLeft size={16} aria-hidden="true" />{circulo ? 'Círculos' : 'Altar'}</Link></nav>
    {circulo && conta ? <CirculoAberto key={circulo.id} circulo={circulo} conta={conta} recarregar={recarregar} /> : <>
      <header className="ds-topo-guia"><h1>Círculos</h1><p>Rituais em grupo, cada pessoa de onde estiver.</p></header>
      {!conta ? <p className="liceu-nota altar-quieto">Um círculo liga contas de pessoas diferentes. Entre na sua conta para criar um ou aceitar um convite.</p>
        : <Lista conta={conta} circulos={circulos} sumiu={!!aberto && !!circulos} convite={convite} recarregar={recarregar} />}
    </>}
    {erro && <div className="liceu-acoes liceu-acoes-centro"><p className="liceu-erro" role="alert">{erro}</p><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => void recarregar()}>Tentar de novo</button></div>}
  </>;
}

function Lista({ conta, circulos, sumiu, convite, recarregar }: { conta: ContaDoCirculo; circulos: Circulo[] | null; sumiu: boolean; convite?: string; recarregar: () => Promise<void> }) {
  const [folha, setFolha] = useState<'criar' | 'entrar' | null>(convite ? 'entrar' : null), ir = useNavigate();
  const pronto = async (id: string) => { await recarregar(); setFolha(null); ir(para(id), { replace: true }); };
  return <>
    <section className="ds-moldura" aria-labelledby="circulos-meus">
      <h2 id="circulos-meus" className="ds-titulo-ornado">Seus círculos</h2>
      {sumiu && <p className="liceu-nota" role="status">Este círculo não está mais disponível para você.</p>}
      {!circulos ? <p className="liceu-nota altar-quieto" role="status">Procurando…</p>
        : circulos.length ? <ul className="liceu-lista liceu-fios">{circulos.map(circulo => { const [proximo] = encontrosEmOrdem(circulo, Date.now()).aVir; return <li key={circulo.id}><Link className="altar-pratica" to={para(circulo.id)}><strong>{circulo.nome}</strong><small>{[quantas(circulo.pessoas.length, 'pessoa', 'pessoas'), proximo && `${proximo.ritual.nome}, ${quandoEm(proximo.quando)}`].filter(Boolean).join(' · ')}</small></Link></li>; })}</ul>
          : <p className="liceu-nota altar-quieto">Nenhum ainda. Crie um e convide, ou entre com um código.</p>}
      <div className="liceu-acoes liceu-acoes-centro">
        <button type="button" className="ds-botao" data-tipo={circulos?.length ? 'secundario' : 'primario'} onClick={() => setFolha('criar')}><Plus size={16} aria-hidden="true" />Criar um círculo</button>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setFolha('entrar')}>Tenho um convite</button>
      </div>
    </section>
    <p className="liceu-nota altar-quieto">Um círculo é fechado e só se entra por convite. Os outros veem o nome que você escolher e o que você contar ali. Seu diário, seus caminhos e seus pontos ficam com você.</p>
    {folha === 'criar' && <FolhaDeCriar conta={conta} aoPronto={pronto} aoFechar={() => setFolha(null)} />}
    {folha === 'entrar' && <FolhaDeEntrar conta={conta} inicial={convite} aoPronto={pronto} aoFechar={() => { setFolha(null); if (convite) ir(para(), { replace: true }); }} />}
  </>;
}

/** O molde das folhas: envia, mostra o erro e não deixa enviar duas vezes. */
function Folha({ titulo, texto, acao, aoEnviar, aoFechar, children }: { titulo: string; texto: string; acao: string; aoEnviar: () => Promise<unknown>; aoFechar: () => void; children: React.ReactNode }) {
  const [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  const enviar = async (evento: FormEvent) => { evento.preventDefault(); if (indo) return; setIndo(true); const falha = await tentarNoServidor(aoEnviar); setIndo(false); setErro(falha); };
  return <Sheet open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu modulo-altar ds-folha altar-folha">
      <SheetHeader><SheetTitle>{titulo}</SheetTitle><SheetDescription>{texto}</SheetDescription></SheetHeader>
      <form className="liceu-form altar-folha-corpo" noValidate onSubmit={evento => void enviar(evento)}>
        {children}
        {erro && <p className="liceu-erro" role="alert">{erro}</p>}
        <div className="liceu-acoes"><button type="submit" className="ds-botao" data-tipo="primario" disabled={indo}>{indo ? 'Um instante…' : acao}</button></div>
      </form>
    </SheetContent>
  </Sheet>;
}

const CampoDoMeuNome = ({ valor, aoMudar }: { valor: string; aoMudar: (valor: string) => void }) =>
  <label className="ds-campo"><span>Seu nome no círculo</span><input value={valor} maxLength={LIMITES_DO_CIRCULO.meuNome} autoComplete="off" onChange={e => aoMudar(e.target.value)} /><small>É só o que os outros veem de você. Pode ser um apelido.</small></label>;

function CamposDoCirculo({ nome, intencao, aoNome, aoIntencao }: { nome: string; intencao: string; aoNome: (valor: string) => void; aoIntencao: (valor: string) => void }) {
  return <>
    <label className="ds-campo"><span>Nome do círculo</span><input value={nome} maxLength={LIMITES_DO_CIRCULO.nome} onChange={e => aoNome(e.target.value)} /></label>
    <label className="ds-campo"><span>Intenção em comum (opcional)</span><textarea rows={2} value={intencao} maxLength={LIMITES_DO_CIRCULO.intencao} onChange={e => aoIntencao(e.target.value)} placeholder="Cuidar uns dos outros" /></label>
  </>;
}

function FolhaDeCriar({ conta, aoPronto, aoFechar }: { conta: ContaDoCirculo; aoPronto: (id: string) => Promise<void>; aoFechar: () => void }) {
  const [nome, setNome] = useState(''), [intencao, setIntencao] = useState(''), [meuNome, setMeuNome] = useState('');
  return <Folha titulo="Criar um círculo" texto="Você cuida dele: convida, e pode tirar alguém." acao="Criar" aoFechar={aoFechar} aoEnviar={async () => aoPronto(await criarCirculo(conta, nome, intencao, meuNome))}>
    <CamposDoCirculo nome={nome} intencao={intencao} aoNome={setNome} aoIntencao={setIntencao} />
    <CampoDoMeuNome valor={meuNome} aoMudar={setMeuNome} />
  </Folha>;
}

/** Em dois tempos: primeiro a pessoa vê de quem é o convite, depois decide entrar. */
function FolhaDeEntrar({ conta, inicial = '', aoPronto, aoFechar }: { conta: ContaDoCirculo; inicial?: string; aoPronto: (id: string) => Promise<void>; aoFechar: () => void }) {
  const [codigo, setCodigo] = useState(inicial), [convite, setConvite] = useState<Convite | null>(null), [meuNome, setMeuNome] = useState('');
  const seguir = async () => { if (!convite) { setConvite(await verConvite(conta, codigo)); return; } await aoPronto(await entrarNoCirculo(conta, codigo, meuNome)); };
  return <Folha titulo={convite ? convite.nome : 'Tenho um convite'} texto={convite ? 'Veja antes de entrar.' : 'Escreva o código que você recebeu.'} acao={!convite ? 'Ver o convite' : convite.jaParticipo ? 'Abrir' : 'Entrar no círculo'} aoFechar={aoFechar} aoEnviar={seguir}>
    {!convite ? <label className="ds-campo"><span>Código</span><input value={codigo} maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXX-XXXX-XXXX" onChange={e => setCodigo(e.target.value)} /></label> : <>
      {convite.intencao && <p className="altar-frase">{convite.intencao}</p>}
      <p className="liceu-nota">{[convite.quemCuida && `Quem cuida: ${convite.quemCuida}`, quantas(convite.pessoas, 'pessoa', 'pessoas')].filter(Boolean).join(' · ')}</p>
      {!convite.jaParticipo && <><CampoDoMeuNome valor={meuNome} aoMudar={setMeuNome} /><p className="liceu-nota">Quem está no círculo vê os encontros que você marcar e as presenças que você confirmar. Você pode sair quando quiser.</p></>}
    </>}
  </Folha>;
}

/** A luz do grupo no centro e uma ponta por pessoa. Todas iguais: a egrégora não mostra quem faltou. */
function Egregora({ circulo }: { circulo: Circulo }) {
  const { presencas, pessoas, luz } = egregora(circulo, Date.now()), total = circulo.pessoas.length;
  return <section className="ds-moldura circulo-egregora" aria-labelledby="circulo-egregora">
    <h2 id="circulo-egregora" className="ds-titulo-ornado">Egrégora</h2>
    <svg viewBox="-60 -60 120 120" aria-hidden="true" style={{ '--luz': luz } as CSSProperties}>
      <defs><radialGradient id="circulo-luz"><stop offset="0" stopColor="rgb(var(--el-gold))" /><stop offset="1" stopColor="rgb(var(--el-gold))" stopOpacity="0" /></radialGradient></defs>
      <circle className="circulo-halo" r="44" fill="url(#circulo-luz)" /><circle className="circulo-anel" r="46" /><circle className="circulo-chama" r="5" />
      {circulo.pessoas.map((pessoa, i) => { const giro = (i / total) * 2 * Math.PI - Math.PI / 2; return <circle key={pessoa.id} className="circulo-ponta" r="3.2" cx={46 * Math.cos(giro)} cy={46 * Math.sin(giro)} />; })}
    </svg>
    <p className="liceu-nota altar-quieto">{presencas ? `Nas últimas quatro semanas, ${quantas(presencas, 'presença', 'presenças')} de ${quantas(pessoas, 'pessoa', 'pessoas')}.` : 'A luz acende quando vocês fazem um ritual juntos.'}</p>
  </section>;
}

function CirculoAberto({ circulo, conta, recarregar }: { circulo: Circulo; conta: ContaDoCirculo; recarregar: () => Promise<void> }) {
  const [folha, setFolha] = useState<'marcar' | 'ajustar' | 'nome' | null>(null), [fazendo, setFazendo] = useState<Encontro | null>(null), [pedir, confirmacao] = useConfirmar(), ir = useNavigate();
  const agora = Date.now(), { aVir, passados } = encontrosEmOrdem(circulo, agora), eu = euNo(circulo);
  const rodar = async (acao: () => Promise<unknown>, aviso?: string) => { const falha = await tentarNoServidor(acao); if (falha) toast.error(falha); else if (aviso) toast(aviso); await recarregar(); return !falha; };
  const fechar = async () => { await recarregar(); setFolha(null); };
  const desmarcar = (encontro: Encontro) => pedir({ titulo: `Desmarcar "${encontro.ritual.nome}"?`, texto: 'O encontro sai para todo mundo, com as presenças. O diário de cada pessoa não muda.', acao: 'Desmarcar', aoConfirmar: () => void rodar(() => desmarcarEncontro(conta, encontro.id), 'Encontro desmarcado.') });
  const cartao = (encontro: Encontro) => <CartaoDoEncontro key={encontro.id} circulo={circulo} encontro={encontro} agora={agora} aoFazer={() => setFazendo(encontro)} aoDesmarcar={() => desmarcar(encontro)}
    aoEstive={sim => void rodar(() => confirmarPresenca(conta, encontro.id, sim), sim ? 'O círculo sabe que você esteve.' : 'Presença tirada.')} />;
  return <>
    <header className="ds-topo-guia"><h1>{circulo.nome}</h1>{circulo.intencao && <p>{circulo.intencao}</p>}
      <div className="ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => setFolha('marcar')}><Plus size={16} aria-hidden="true" />Marcar um encontro</button></div></header>
    <Egregora circulo={circulo} />
    <section className="ds-moldura" aria-labelledby="circulo-encontros">
      <h2 id="circulo-encontros" className="ds-titulo-ornado">Encontros</h2>
      {aVir.length ? <ul className="liceu-lista liceu-fios">{aVir.map(cartao)}</ul> : <p className="liceu-nota altar-quieto">Nada marcado. Escolha um ritual, um dia e uma hora.</p>}
      {passados.length > 0 && <details className="altar-grupo"><summary>Já aconteceram <small>{passados.length}</small></summary><ul className="liceu-lista liceu-fios">{passados.map(cartao)}</ul></details>}
    </section>
    <section className="ds-moldura" aria-labelledby="circulo-pessoas">
      <h2 id="circulo-pessoas" className="ds-titulo-ornado">Pessoas</h2>
      <ul className="liceu-lista liceu-fios">{circulo.pessoas.map(pessoa => <li key={pessoa.id} className="altar-linha">
        <div><strong>{pessoa.nome}</strong><small>{[pessoa.eu && 'você', pessoa.cuida && 'cuida do círculo'].filter(Boolean).join(' · ')}</small></div>
        {pessoa.eu ? <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setFolha('nome')}>Mudar meu nome</button>
          : circulo.cuido && <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Tirar ${pessoa.nome} do círculo`} onClick={() => pedir({ titulo: `Tirar ${pessoa.nome}?`, texto: 'Saem também as presenças e as palavras dessa pessoa. O convite aberto deixa de valer.', acao: 'Tirar', aoConfirmar: () => void rodar(() => tirarDoCirculo(conta, circulo.id, pessoa.id)) })}>Tirar</button>}
      </li>)}</ul>
      {circulo.cuido && <ConviteDoCirculo circulo={circulo} aoMudar={abrir => void rodar(() => convidarParaOCirculo(conta, circulo.id, abrir))} />}
    </section>
    <div className="liceu-acoes liceu-acoes-centro">
      {circulo.cuido && <button type="button" className="ds-elo" onClick={() => setFolha('ajustar')}>Ajustar o círculo</button>}
      <button type="button" className="ds-elo" onClick={() => pedir({ titulo: `Sair de "${circulo.nome}"?`, texto: `Suas presenças e palavras saem do círculo. ${circulo.pessoas.length === 1 ? 'Como só tem você, ele deixa de existir.' : circulo.cuido ? 'Quem está há mais tempo passa a cuidar.' : 'Para voltar, só com outro convite.'} O seu diário não muda.`, acao: 'Sair', aoConfirmar: () => void rodar(() => sairDoCirculo(conta, circulo.id), 'Você saiu do círculo.').then(saiu => { if (saiu) ir(para(), { replace: true }); }) })}>Sair do círculo</button>
    </div>
    {folha === 'marcar' && <FolhaDeMarcar conta={conta} circulo={circulo} aoPronto={fechar} aoFechar={() => setFolha(null)} />}
    {folha === 'ajustar' && <FolhaDeAjustar conta={conta} circulo={circulo} aoPronto={fechar} aoFechar={() => setFolha(null)} />}
    {folha === 'nome' && <FolhaDoNome conta={conta} circulo={circulo} atual={eu?.nome ?? ''} aoPronto={fechar} aoFechar={() => setFolha(null)} />}
    {fazendo && <FazerRitual key={fazendo.id} ritual={fazendo.ritual} grupo={{ nome: circulo.nome, aoContar: async palavra => { const deu = await rodar(() => confirmarPresenca(conta, fazendo.id, true, palavra), 'Anotado no diário, e o círculo sabe que você esteve.'); if (!deu) toast('No seu diário já está anotado. Para contar ao círculo, use "Estive presente".'); } }} aoFechar={() => setFazendo(null)} />}
    {confirmacao}
  </>;
}

function CartaoDoEncontro({ circulo, encontro, agora, aoFazer, aoEstive, aoDesmarcar }: { circulo: Circulo; encontro: Encontro; agora: number; aoFazer: () => void; aoEstive: (sim: boolean) => void; aoDesmarcar: () => void }) {
  const estado = estadoDoEncontro(encontro, agora), minha = estive(circulo, encontro), nomes = new Map(circulo.pessoas.map(pessoa => [pessoa.id, pessoa])), quem = nomes.get(encontro.marcadoPor ?? '');
  const palavras = encontro.presencas.filter(presenca => presenca.palavra && nomes.has(presenca.pessoa));
  return <li className="altar-presenca">
    <div className="altar-linha circulo-cabeca"><div><strong>{encontro.ritual.nome}</strong><small>{[quandoEm(encontro.quando), quem && `marcado por ${quem.eu ? 'você' : quem.nome}`].filter(Boolean).join(' · ')}</small></div><SelosDosElementos elementos={elementosDosPassos(encontro.ritual.passos)} /></div>
    {encontro.ritual.intencao && <p className="liceu-nota">{encontro.ritual.intencao}</p>}
    {encontro.presencas.length > 0 && <p className="liceu-nota">{quantas(encontro.presencas.length, 'pessoa esteve', 'pessoas estiveram')} presente{encontro.presencas.length === 1 ? '' : 's'}.</p>}
    {palavras.length > 0 && <ul className="circulo-palavras">{palavras.map(presenca => <li key={presenca.pessoa}><q>{presenca.palavra}</q> <small>{nomes.get(presenca.pessoa)!.nome}</small></li>)}</ul>}
    <details className="altar-grupo circulo-passos"><summary>Ver os passos <small>{encontro.ritual.passos.length}</small></summary><ol>{encontro.ritual.passos.map(passo => <li key={passo.id}>{passo.texto}</li>)}</ol></details>
    <div className="altar-botoes">
      {estado === 'aberto' && !minha && <><button type="button" className="ds-botao" data-tipo="primario" onClick={aoFazer}><Play size={16} aria-hidden="true" />Fazer</button><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoEstive(true)}>Estive presente</button></>}
      {estado === 'aberto' && minha && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoEstive(false)}>Tirar minha presença</button>}
      {(circulo.cuido || quem?.eu) && <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Desmarcar: ${encontro.ritual.nome}`} onClick={aoDesmarcar}>Desmarcar</button>}
    </div>
  </li>;
}

function ConviteDoCirculo({ circulo, aoMudar }: { circulo: Circulo; aoMudar: (abrir: boolean) => void }) {
  if (!circulo.convite) return <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoMudar(true)}>Convidar alguém</button></div>;
  const codigo = codigoLegivel(circulo.convite), convite = `Convite para o círculo "${circulo.nome}", no Domínio do Mago. Código: ${codigo}`, link = `${window.location.origin}/altar?grupo=&convite=${circulo.convite}`;
  const copiar = async () => { try { await navigator.clipboard.writeText(`${convite}\n${link}`); toast('Convite copiado.'); } catch { toast.error('Não consegui copiar. Anote o código.'); } };
  const mandar = async () => { if (!navigator.share) { await copiar(); return; } try { await navigator.share({ text: convite, url: link }); } catch { /* a pessoa desistiu */ } };
  return <div className="circulo-convite">
    <p className="liceu-nota">Quem tiver este código pode entrar. {circulo.conviteVence && `Vale até ${quandoEm(circulo.conviteVence)}.`}</p>
    <p className="circulo-codigo">{codigo}</p>
    <div className="liceu-acoes liceu-acoes-centro">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => void mandar()}><Share2 size={16} aria-hidden="true" />Mandar</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => void copiar()}><Copy size={16} aria-hidden="true" />Copiar</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => aoMudar(false)}>Cancelar o convite</button>
    </div>
  </div>;
}

interface DaFolha { conta: ContaDoCirculo; circulo: Circulo; aoPronto: () => Promise<void>; aoFechar: () => void }
function FolhaDeAjustar({ conta, circulo, aoPronto, aoFechar }: DaFolha) {
  const [nome, setNome] = useState(circulo.nome), [intencao, setIntencao] = useState(circulo.intencao ?? '');
  return <Folha titulo="Ajustar o círculo" texto="A mudança aparece para todo mundo." acao="Salvar" aoFechar={aoFechar} aoEnviar={async () => { await ajustarCirculo(conta, circulo.id, nome, intencao); await aoPronto(); }}><CamposDoCirculo nome={nome} intencao={intencao} aoNome={setNome} aoIntencao={setIntencao} /></Folha>;
}
function FolhaDoNome({ conta, circulo, atual, aoPronto, aoFechar }: DaFolha & { atual: string }) {
  const [nome, setNome] = useState(atual);
  return <Folha titulo="Seu nome no círculo" texto="Muda só aqui, neste círculo." acao="Salvar" aoFechar={aoFechar} aoEnviar={async () => { await mudarMeuNome(conta, circulo.id, nome); await aoPronto(); }}><CampoDoMeuNome valor={nome} aoMudar={setNome} /></Folha>;
}
function FolhaDeMarcar({ conta, circulo, aoPronto, aoFechar }: DaFolha) {
  const rituais = rituaisDe(useAppStore(state => state.altarItens)).filter(ritual => !ritual.guardado), hoje = dailyDateKey(new Date());
  const [qual, setQual] = useState(''), [dia, setDia] = useState(hoje), [hora, setHora] = useState(''), ritual = rituais.find(item => item.id === qual);
  const marcar = async () => {
    if (!ritual) throw new Error('Escolha o ritual.');
    if (!dia || !hora) throw new Error('Escolha o dia e a hora.');
    await marcarEncontro(conta, circulo.id, ritual, new Date(`${dia}T${hora}:00`));
    await aoPronto();
  };
  return <Folha titulo="Marcar um encontro" texto="Cada pessoa faz de onde estiver, na mesma hora." acao="Marcar" aoFechar={aoFechar} aoEnviar={marcar}>
    {rituais.length ? <div className="ds-campo"><span>Ritual</span><Seletor rotulo="Ritual" vazio="Escolha" opcoes={rituais.map(item => ({ valor: item.id, rotulo: item.nome }))} value={qual} onChange={setQual} /></div>
      : <p className="liceu-nota">Você ainda não tem rituais. <Link className="ds-elo" to="/altar?aba=rituais">Criar um ou usar um modelo</Link></p>}
    <label className="ds-campo"><span>Dia</span><CampoDeData rotulo="Dia" required min={hoje} value={dia} onChange={setDia} /></label>
    <div className="ds-campo"><span>Hora</span><CampoHora rotulo="Hora" obrigatorio value={hora} onChange={setHora} /></div>
    {ritual && <details className="altar-grupo circulo-passos" open><summary>O círculo vai ver</summary><p><strong>{ritual.nome}</strong>{ritual.intencao && `, ${ritual.intencao}`}</p><ol>{ritual.passos.map(passo => <li key={passo.id}>{passo.texto}</li>)}</ol></details>}
    <p className="liceu-nota">Só o nome, a intenção e os passos vão para o círculo.</p>
  </Folha>;
}

export default Circulos;
