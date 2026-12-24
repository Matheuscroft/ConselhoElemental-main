/**
 * O que um objeto consagrado faz no dia em que está com a pessoa (ADR-031, fase 3). Tudo acontece aqui dentro: nada vai para recado,
 * painel ou outra tela. Só a prática que a pessoa decidir anotar paga, pela regra de sempre.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Hourglass, Wind } from 'lucide-react';
import { ElementalTimer } from '@/components/elemental/ElementalTimer';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatTime } from '@/constants';
import { encargoQueEspera } from '@/lib/altar/consagrados';
import { praticaPorId, type Pratica } from '@/lib/altar/praticas';
import type { Consagrado } from '@/lib/altar/tipos';
import { situacaoDaMeta } from '@/lib/cofre/metas';
import { fazTempo } from '@/lib/lacos/regras';
import { pessoasDe } from '@/lib/lacos/tipos';
import { useAppStore } from '@/stores/appStore';
import { Tempo } from './FazerRitual';
import { nomeDaLembranca } from './lembranca';

const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const Ir = ({ para, children }: { para: string; children: string }) => <Link className="ds-elo" to={para}>{children}<ArrowRight size={16} aria-hidden="true" /></Link>;

export function PoderDoObjeto({ objeto, hoje, aoAnotar }: { objeto: Consagrado; hoje: string; aoAnotar: (pratica: Pratica) => void }) {
  switch (objeto.poder) {
    case 'compromisso': return <p className="altar-frase">{objeto.frase}</p>;
    case 'protecao': { const hora = new Date().getHours(); return <><small>{hora < 12 ? 'Para abrir o dia' : hora >= 18 ? 'Para fechar o dia' : 'Para o seu dia'}</small><p className="altar-frase">{objeto.frase}</p></>; }
    case 'coragem': return <Coragem hoje={hoje} />;
    case 'foco': return <Foco frase={objeto.frase ?? ''} />;
    case 'calma': return <Calma aoAnotar={aoAnotar} />;
    case 'amor': return <Amor alvoId={objeto.alvoId} hoje={hoje} />;
    case 'fartura': return <Fartura alvoId={objeto.alvoId} hoje={hoje} />;
    case 'sono': return <><p>Hoje, desligar às <strong>{objeto.hora}</strong>.</p><Ir para="/repouso">Abrir o Repouso</Ir></>;
    case 'memoria': return <Memoria alvoId={objeto.alvoId} />;
    default: return null;
  }
}

function Coragem({ hoje }: { hoje: string }) {
  const encargo = encargoQueEspera(useAppStore(state => state.tasks), hoje);
  return encargo ? <><p>Este espera há mais tempo: <strong>{encargo.title}</strong></p><Ir para="/rituais">Abrir os Encargos</Ir></> : <p>Nenhum encargo esperando. Caminho livre.</p>;
}

/** O cronômetro de foco, só como companhia: não conclui nada nem paga. O tempo vem do relógio, e não de um contador. */
function Foco({ frase }: { frase: string }) {
  const [aberto, setAberto] = useState(false), [antes, setAntes] = useState(0), [desde, setDesde] = useState<number | null>(null), [agora, setAgora] = useState(0);
  useEffect(() => { if (desde === null) return; const bater = window.setInterval(() => setAgora(Date.now()), 500); return () => window.clearInterval(bater); }, [desde]);
  const segundos = Math.floor(antes + (desde === null ? 0 : Math.max(0, agora - desde) / 1000));
  const correr = () => { const inicio = Date.now(); setAgora(inicio); setDesde(inicio); };
  const fechar = () => { setAberto(false); setAntes(0); setDesde(null); };
  return <><p className="altar-frase">{frase}</p>
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { setAberto(true); correr(); }}><Hourglass size={16} aria-hidden="true" />Começar o foco</button>
    <Dialog open={aberto} onOpenChange={valor => { if (!valor) fechar(); }}><DialogContent className="foco-dialog" showCloseButton={false}>
      <DialogHeader className="sr-only"><DialogTitle>Foco</DialogTitle><DialogDescription>Um tempo com a sua intenção. Fechar encerra a contagem.</DialogDescription></DialogHeader>
      <ElementalTimer title={frase} element="fogo" time={formatTime(segundos)} elapsedSeconds={segundos} running={desde !== null} celebrar={false}
        onToggle={() => { if (desde === null) correr(); else { setAntes(segundos); setDesde(null); } }} onComplete={fechar} onMinimize={fechar} />
    </DialogContent></Dialog></>;
}

const RESPIRO = { id: 'respiro', tipo: 'respiracao', texto: 'Respire no ritmo do círculo, sem prender o ar.', minutos: 3 } as const;
function Calma({ aoAnotar }: { aoAnotar: (pratica: Pratica) => void }) {
  const [aberto, setAberto] = useState(false), respiracao = praticaPorId('respiracao');
  return <><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAberto(true)}><Wind size={16} aria-hidden="true" />Respirar agora</button>
    <Dialog open={aberto} onOpenChange={setAberto}><DialogContent className="elemental-system liceu liceu-janela modulo-altar ds-folha altar-janela" data-element="ar">
      <DialogHeader><DialogTitle>Respirar</DialogTitle><DialogDescription>{RESPIRO.texto}</DialogDescription></DialogHeader>
      <div className="altar-cena"><Tempo passo={RESPIRO} /><p className="liceu-nota">Se der tontura ou desconforto, pare e respire como quiser.</p></div>
      <div className="altar-pe"><button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setAberto(false)}>Fechar</button>
        {respiracao && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => { setAberto(false); aoAnotar(respiracao); }}>Anotar como prática</button>}</div>
    </DialogContent></Dialog></>;
}

function Amor({ alvoId, hoje }: { alvoId?: string; hoje: string }) {
  const itens = useAppStore(state => state.lacosItens), momentos = useAppStore(state => state.lacosMomentos);
  const pessoas = pessoasDe(itens).filter(pessoa => !pessoa.guardada && pessoa.circulo !== 'bichos'), saudade = fazTempo({ itens, momentos }, hoje).flatMap(({ alvo }) => alvo.tipo === 'pessoa' ? [alvo.pessoa.id] : [])[0];
  const pessoa = pessoas.find(item => item.id === alvoId) ?? pessoas.find(item => item.id === saudade) ?? pessoas[0];
  return pessoa ? <><p>Um carinho para <strong>{pessoa.apelido}</strong> hoje?</p><Ir para={`/lacos/pessoa/${pessoa.id}`}>Abrir no Laços</Ir></> : <><p>Quem você quer lembrar?</p><Ir para="/lacos">Abrir o Laços</Ir></>;
}

function Fartura({ alvoId, hoje }: { alvoId?: string; hoje: string }) {
  const itens = useAppStore(state => state.cofreItens), lancamentos = useAppStore(state => state.cofreLancamentos), metas = itens.filter(item => item.kind === 'goal'), meta = metas.find(item => item.id === alvoId) ?? metas[0];
  if (!meta) return <><p>Você ainda não tem uma meta.</p><Ir para="/cofre">Abrir o Cofre</Ir></>;
  const { guardado, falta } = situacaoDaMeta(meta, lancamentos, hoje);
  return <><p><strong>{meta.nome}</strong>: {reais(guardado)} de {reais(meta.valor)}{falta ? '' : '. Você chegou lá'}</p><Ir para="/cofre">Abrir o Cofre</Ir></>;
}

function Memoria({ alvoId }: { alvoId?: string }) {
  const momentos = useAppStore(state => state.lacosMomentos).filter(item => item.situacao === 'aconteceu'), momento = momentos.find(item => item.id === alvoId) ?? [...momentos].sort((a, b) => b.dia.localeCompare(a.dia))[0];
  return momento ? <><p><strong>{nomeDaLembranca(momento)}</strong></p>{momento.nota && <p className="altar-nota">{momento.nota}</p>}<Ir para={`/lacos/momento/${momento.id}`}>Abrir a lembrança</Ir></> : <><p>Guarde uma lembrança no Laços, e ela aparece aqui.</p><Ir para="/lacos">Abrir o Laços</Ir></>;
}
