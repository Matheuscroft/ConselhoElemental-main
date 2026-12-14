import { useState } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { cartaPorId } from '@/lib/oraculo/cartas';
import { buscarLeituras } from '@/lib/oraculo/diario';
import type { Leitura } from '@/lib/oraculo/leitura';
import type { RegistroMare } from '@/lib/mare/registros';
import { diaPorExtenso } from './datas';
import { CartasNoTempo } from './NoTempo';
import { ExportarOraculo } from './ExportarOraculo';
import type { OraculoParaExportar } from '@/lib/oraculo/exportar';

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

export function Diario({ leituras, mares = [], exportar, hoje, aoAbrir, aoApagarTodas, aoComecar }: { leituras: readonly Leitura[]; mares?: readonly RegistroMare[]; /** O que vai no arquivo; sem isso, a tela não oferece exportar. */ exportar?: OraculoParaExportar; hoje: string; aoAbrir: (id: string) => void; aoApagarTodas: () => void; aoComecar: () => void }) {
  const [termo, setTermo] = useState(''), [quantas, setQuantas] = useState(POR_VEZ);
  if (!leituras.length) return <div className="orac-vazio">
    <p>Seu diário começa na primeira leitura. Aqui ficam as cartas, a pergunta e o que você anotou, para reler com outros olhos.</p>
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoComecar}>Fazer uma leitura</button>
  </div>;
  const achadas = buscarLeituras(leituras, termo);
  return <>
    <CartasNoTempo leituras={leituras} mares={mares} hoje={hoje} />
    <label className="orac-campo">Procurar por carta ou pergunta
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
          <AlertDialogDescription>{leituras.length === 1 ? 'A leitura guardada sai' : `As ${leituras.length} leituras saem`} do diário, com perguntas e anotações, e as fotos da mesa saem deste aparelho. Não dá para desfazer.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Manter o diário</AlertDialogCancel><AlertDialogAction onClick={aoApagarTodas}>Apagar tudo</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}
