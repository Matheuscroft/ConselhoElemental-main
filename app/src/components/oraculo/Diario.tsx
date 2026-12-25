import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { Seletor } from '@/components/ui/Seletor';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { cartaPorId } from '@/lib/oraculo/cartas';
import { buscarLeituras } from '@/lib/oraculo/diario';
import type { Leitura } from '@/lib/oraculo/leitura';
import type { RegistroMare } from '@/lib/mare/registros';
import { diaPorExtenso } from './datas';
import { CartasNoTempo } from './NoTempo';
import { ExportarOraculo } from './ExportarOraculo';
import type { OraculoParaExportar } from '@/lib/oraculo/exportar';
import { filtrarPorBaralho, nomeDoBaralho, type MeuBaralho } from '@/lib/oraculo/meus-baralhos';

const POR_VEZ = 30;

const revisitaEmTexto = (leitura: Leitura, hoje: string): string => {
  const revisita = leitura.revisita;
  if (!revisita) return '';
  if (revisita.resposta) return '. Revisitada';
  return revisita.dia <= hoje ? '. Pede revisita' : `. Revisitar em ${diaPorExtenso(revisita.dia, hoje).toLowerCase()}`;
};

/** Uma leitura numa linha: quando, o que se perguntou e as cartas já abertas. */
export function LinhaDaLeitura({ leitura, hoje, aoAbrir }: { leitura: Leitura; hoje: string; aoAbrir: () => void }) {
  const cartas = leitura.mesa.filter(item => item.virada).map(item => `${cartaPorId(item.carta)?.nome}${item.invertida ? ' (invertida)' : ''}`);
  return <li><button type="button" className="orac-linha" onClick={aoAbrir}>
    <span className="orac-linha-topo"><strong>{leitura.cartaDoDia ? 'Carta do dia' : leitura.tiragem.nome}</strong><time dateTime={leitura.dia}>{diaPorExtenso(leitura.dia, hoje)}</time></span>
    {leitura.pergunta && <span className="orac-pergunta">{leitura.pergunta}</span>}
    <small>{cartas.length ? cartas.join(', ') : 'Nenhuma carta aberta ainda'}{leitura.estado === 'aberta' ? '. Em andamento' : leitura.estado === 'nao-terminada' ? '. Não terminada' : ''}{revisitaEmTexto(leitura, hoje)}</small>
  </button></li>;
}

export function Diario({ leituras: todas, mares = [], baralhos = [], exportar, hoje, aoAbrir, aoApagarTodas, aoComecar }: { leituras: readonly Leitura[]; mares?: readonly RegistroMare[]; /** Meus baralhos (fase 4), para filtrar. */ baralhos?: readonly MeuBaralho[]; /** O que vai no arquivo; sem isso, a tela não oferece exportar. */ exportar?: OraculoParaExportar; hoje: string; aoAbrir: (id: string) => void; aoApagarTodas: () => void; aoComecar: () => void }) {
  const [termo, setTermo] = useState(''), [quantas, setQuantas] = useState(POR_VEZ), [filtro, setFiltro] = useState('todos');
  // As escolhas do filtro: só os baralhos que aparecem nas leituras ou estão cadastrados.
  const usados = new Map<string, string>();
  for (const item of baralhos) usados.set(item.id, item.nome);
  for (const item of todas) if (item.baralho && !usados.has(item.baralho.id)) usados.set(item.baralho.id, nomeDoBaralho(item.baralho, baralhos));
  const temApp = todas.some(item => item.modo === 'virtual'), semNome = todas.some(item => item.modo === 'fisica' && !item.baralho);
  const leituras = filtrarPorBaralho(todas, usados.has(filtro) || ['app', 'sem-nome'].includes(filtro) ? filtro : 'todos');
  if (!todas.length) return <div className="ds-convite">
    <i className="ds-convite-medalhao" aria-hidden="true"><BookOpen size={26} /></i>
    <p>Seu diário começa na primeira leitura. Aqui ficam as cartas, a pergunta e o que você anotou, para reler com outros olhos.</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={aoComecar}>Fazer uma leitura</button>
  </div>;
  const achadas = buscarLeituras(leituras, termo);
  return <>
    {usados.size > 0 && <label className="orac-campo ds-campo"><span>Baralho</span>
      <Seletor rotulo="Baralho" value={filtro} onChange={valor => { setFiltro(valor); setQuantas(POR_VEZ); }}
        opcoes={[{ valor: 'todos', rotulo: 'Todos' }, ...(temApp ? [{ valor: 'app', rotulo: 'O baralho do app' }] : []),
          ...[...usados].map(([idDoBaralho, nome]) => ({ valor: idDoBaralho, rotulo: nome })), ...(semNome ? [{ valor: 'sem-nome', rotulo: 'Meu baralho, sem dizer qual' }] : [])]} /></label>}
    {leituras.length ? <CartasNoTempo key={filtro} leituras={leituras} mares={mares} hoje={hoje} /> : <p className="orac-nota">Nenhuma leitura com esse baralho.</p>}
    <label className="orac-campo ds-campo"><span>Procurar por carta ou pergunta</span>
      <input type="search" value={termo} onChange={event => { setTermo(event.target.value); setQuantas(POR_VEZ); }} /></label>
    <p className="orac-nota" role="status">{termo ? (achadas.length ? `${achadas.length} de ${leituras.length} leituras` : 'Nenhuma leitura com esse nome.') : ''}</p>
    <ul className="orac-linhas">{achadas.slice(0, quantas).map(leitura => <LinhaDaLeitura key={leitura.id} leitura={leitura} hoje={hoje} aoAbrir={() => aoAbrir(leitura.id)} />)}</ul>
    {achadas.length > quantas && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setQuantas(atual => atual + POR_VEZ)}>Mostrar mais</button>}
    {exportar && <ExportarOraculo oraculo={exportar} hoje={hoje} />}
    <AlertDialog>
      <AlertDialogTrigger asChild><button type="button" className="ds-elo orac-apagar-tudo">Apagar todo o diário</button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar todo o diário?</AlertDialogTitle>
          <AlertDialogDescription>{todas.length === 1 ? 'A leitura guardada sai' : `As ${todas.length} leituras saem`} do diário, com perguntas e anotações, e as fotos da mesa saem deste aparelho. Não dá para desfazer.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Manter o diário</AlertDialogCancel><AlertDialogAction data-tipo="perigo" onClick={aoApagarTodas}>Apagar tudo</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}
