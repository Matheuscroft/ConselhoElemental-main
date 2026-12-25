import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { ceuDoDia, mareECeu, NOTA_MAXIMO } from '@/lib/astrologia/diario';
import { SIGNOS } from '@/lib/astrologia/zodiaco';
import { chaveDoDia, dataDaChave } from '@/lib/mare/registros';
import { useAppStore } from '@/stores/appStore';
import { GlifoSigno } from './Glifos';
import { Secao } from './Listas';

const POUCAS = 3;
const faseDe = (data: Date) => lunarSnapshot(data).name;
const diaPorExtenso = (dia: string) => dataDaChave(dia).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const ELEMENTOS: Record<string, string> = { fogo: 'Fogo', terra: 'Terra', ar: 'Ar', agua: 'Água' };

function Resumo({ dia }: { dia: string }) {
  const ceu = useMemo(() => ceuDoDia(dia, faseDe), [dia]);
  return <small className="astro-resumo-do-dia"><GlifoSigno signo={ceu.signoDaLua} size={14} />Lua em {SIGNOS[ceu.signoDaLua]}, {ceu.fase}{ceu.retrogrados.length ? ` · retrógrados: ${ceu.retrogrados.join(', ')}` : ''}</small>;
}

/** Uma nota por dia, ao lado do céu daquele dia. Escrever não dá pontos. */
export function DiarioDoCeu({ hoje }: { hoje: Date }) {
  const id = useId();
  const notas = useAppStore(state => state.diarioDoCeu);
  const diaDeHoje = chaveDoDia(hoje);
  const [dia, setDia] = useState(diaDeHoje);
  const guardada = notas.find(nota => nota.dia === dia)?.texto ?? '';
  const [texto, setTexto] = useState(guardada);
  const [apagando, setApagando] = useState(false);
  const [todas, setTodas] = useState(false);
  const outras = notas.filter(nota => nota.dia !== dia);
  const sujo = texto.trim() !== guardada;

  const abrir = (novo: string) => { setDia(novo); setTexto(notas.find(nota => nota.dia === novo)?.texto ?? ''); };
  const salvar = () => { useAppStore.getState().salvarNotaDoCeu(dia, texto); };

  return <Secao titulo="Diário do céu">
    <div className="astro-diario">
      <label htmlFor={`${id}-nota`}><strong>{dia === diaDeHoje ? 'Hoje' : diaPorExtenso(dia)}</strong><Resumo dia={dia} /></label>
      <textarea id={`${id}-nota`} rows={4} maxLength={NOTA_MAXIMO} value={texto} placeholder="O que você percebeu hoje, em você e em volta?" onChange={event => setTexto(event.target.value)} />
      <div className="astro-acoes">
        <button type="button" data-tipo="secundario" className="ds-botao" disabled={!sujo || !texto.trim()} onClick={salvar}>Guardar nota</button>
        {guardada && <button type="button" className="astro-link" onClick={() => setApagando(true)}>Apagar</button>}
        {dia !== diaDeHoje && <button type="button" className="astro-link" onClick={() => abrir(diaDeHoje)}>Ir para hoje</button>}
      </div>
    </div>

    {outras.length > 0 && <>
      <ul className="astro-lista astro-notas">{(todas ? outras : outras.slice(0, POUCAS)).map(nota => <li key={nota.id}>
        <button type="button" onClick={() => abrir(nota.dia)}>
          <strong>{diaPorExtenso(nota.dia)}</strong>
          <Resumo dia={nota.dia} />
          <span className="astro-nota-texto">{nota.texto}</span>
        </button>
      </li>)}</ul>
      {outras.length > POUCAS && <button type="button" className="astro-link" onClick={() => setTodas(!todas)}>{todas ? 'Mostrar menos' : `Ver todas (${outras.length})`}</button>}
    </>}
    <p className="astro-nota">Suas notas ficam só na sua conta e não vão para serviço externo nem para IA. Escrever aqui não dá pontos.</p>

    <AlertDialog open={apagando} onOpenChange={setApagando}>
      <AlertDialogContent className="elemental-system">
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar a nota de {dia === diaDeHoje ? 'hoje' : diaPorExtenso(dia)}?</AlertDialogTitle>
          <AlertDialogDescription>A nota sai deste aparelho e da sua conta. Não dá para desfazer.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction data-tipo="perigo" onClick={() => { useAppStore.getState().apagarNotaDoCeu(dia); setTexto(''); }}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Secao>;
}

const humor = (media: number) => `${media > 0 ? '+' : ''}${media.toLocaleString('pt-BR')}`;

/** O humor da Maré pelo signo da Lua. Uma curiosidade: coincide com, não causa. Só aparece com dias suficientes. */
export function HumorEALua() {
  const mares = useAppStore(state => state.mares);
  const resultado = useMemo(() => mareECeu(mares), [mares]);
  if (!resultado) return null;
  return <Secao titulo="Seu humor e a Lua">
    <ul className="astro-lista astro-mare">{resultado.porElemento.map(item => <li key={item.elemento}>
      <span>Lua em signos de {ELEMENTOS[item.elemento]}</span><span>{humor(item.media)}<small>{item.dias} dias</small></span>
    </li>)}</ul>
    <details className="astro-detalhes"><summary>Por signo</summary>
      <ul className="astro-lista astro-mare">{resultado.porSigno.map(item => <li key={item.signo}>
        <span><GlifoSigno signo={item.signo} size={14} />{item.nome}</span><span>{humor(item.media)}<small>{item.dias} dias</small></span>
      </li>)}</ul>
    </details>
    <p className="astro-nota">Média do seu humor na Maré (de −3 a +3) nos dias em que a Lua estava em cada signo, ao meio-dia. Só entram grupos com pelo menos 3 dias. Coincide com, não causa: é uma curiosidade, sem efeito no app. <Link to="/mare">Abrir a Maré</Link></p>
  </Secao>;
}
