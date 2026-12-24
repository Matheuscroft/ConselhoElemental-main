import { useState } from 'react';
import { Check, Footprints, Undo2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { dataCurta, tentar } from '@/components/liceu/comum';
import { daRodada, diaDaRotina, porTarefa, type LinhaDaRotina } from '@/lib/bestiario/rotina';
import { desfazerDaRotina } from '@/lib/bestiario/passeio';
import { FolhaDoPasseio } from './FolhaDoPasseio';
import { EscreverNaLista } from '@/components/listas/PorNaLista';
import { pertoDosBichos, type PertoDoBicho } from '@/lib/bestiario/saude';
import { CICLO_DA_ROTINA, type Bicho } from '@/lib/bestiario/tipos';
import { diaPorExtenso } from '@/lib/temporal/ultima-vez';
import { useAppStore } from '@/stores/appStore';

const loja = useAppStore.getState;
/** Faz e avisa se não deu: a linha muda de lugar, então o erro precisa aparecer em outro. */
export const fazer = (acao: () => unknown) => { const falha = tentar(acao); if (falha) toast.error(falha); };

/** "1 de 2 · você": o que já foi marcado e por quem. */
function resumo({ item, feitos }: LinhaDaRotina): string {
  if (!feitos.length) return item.vezes > 1 ? `${item.vezes} vezes no dia` : '';
  const de = (quem: string) => feitos.some(feito => feito.quem === quem), eu = de('eu'), outra = de('outra');
  return [item.vezes > 1 && `${feitos.length} de ${item.vezes}`, eu && outra ? 'você e outra pessoa' : eu ? 'você' : outra && 'outra pessoa', de('treino') && 'no Treinos'].filter(Boolean).join(' · ');
}
export const quandoVence = ({ dia, emDias }: PertoDoBicho, hoje: string) => emDias === 0 ? 'hoje' : emDias === 1 ? 'amanhã' : emDias > 1 ? diaPorExtenso(dia, hoje) : `era ${diaPorExtenso(dia, hoje)}`;

/** A aba Rotina: tudo o que os bichos precisam no dia, agrupado por tarefa, e o que vence em até uma semana. */
export function Hoje({ bichos, dia, hoje, aoAbrir, aoVoltar }: { bichos: readonly Bicho[]; dia: string; hoje: string; aoAbrir: (id: string) => void; aoVoltar: () => void }) {
  const itens = useAppStore(state => state.bestiarioItens), registros = useAppStore(state => state.bestiarioRegistros), habits = useAppStore(state => state.habits);
  const rotina = diaDaRotina(itens, registros, dia), grupos = porTarefa(rotina, bichos), perto = dia === hoje ? pertoDosBichos(bichos, itens, registros, habits, hoje) : [];
  const pontos = habits.find(habit => habit.id === CICLO_DA_ROTINA)?.completions.find(feita => feita.dateKey === dia)?.xpAwarded ?? 0;
  const presentes = bichos.filter(bicho => !bicho.guardado), [passeio, setPasseio] = useState('');
  const noTreino = grupos.find(grupo => grupo.chave === passeio), peloTreino = rotina.linhas.some(linha => linha.feitos.some(feito => feito.quem === 'treino'));

  return <>
    <section className="ds-moldura" aria-labelledby="bestiario-rotina">
      <h2 id="bestiario-rotina" className="ds-titulo-ornado">{dia === hoje ? 'Rotina de hoje' : `Rotina de ${dataCurta(dia)}`}</h2>
      {dia !== hoje && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-elo" onClick={aoVoltar}>Ver a de hoje</button></div>}
      {grupos.map(grupo => {
        const faltam = daRodada(grupo.linhas);
        return <section key={grupo.chave} className="bestiario-tarefa" aria-label={grupo.titulo}>
          <header><h3>{grupo.titulo}</h3>
            {faltam.length > 1 && <button type="button" className="ds-elo" aria-label={`Fiz para todos: ${grupo.titulo}`} onClick={() => fazer(() => loja().marcarVarios(faltam.map(linha => linha.item.id), 'eu', dia))}><Users size={16} aria-hidden="true" />Fiz para todos ({faltam.length})</button>}
            {grupo.tipo === 'passeio' && dia === hoje && faltam.length > 0 && <button type="button" className="ds-elo" aria-label={`Contar no Treinos: ${grupo.titulo}`} onClick={() => setPasseio(grupo.chave)}><Footprints size={16} aria-hidden="true" />Contar no Treinos</button>}</header>
          <ul className="liceu-lista liceu-fios">{grupo.linhas.map(linha => <li key={linha.item.id} className="bestiario-linha" data-feita={linha.resolvida ? '' : undefined}>
            <div><strong>{linha.bicho.apelido}</strong><small>{resumo(linha)}</small></div>
            <div className="bestiario-respostas">
              {!linha.resolvida && <>
                <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Fiz: ${grupo.titulo}, ${linha.bicho.apelido}`} onClick={() => fazer(() => loja().marcarRotina(linha.item.id, 'eu', dia))}><Check size={16} aria-hidden="true" />Fiz</button>
                <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Outra pessoa fez: ${grupo.titulo}, ${linha.bicho.apelido}`} onClick={() => fazer(() => loja().marcarRotina(linha.item.id, 'outra', dia))}>Outra pessoa</button>
              </>}
              {linha.feitos.length > 0 && <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Desfazer: ${grupo.titulo}, ${linha.bicho.apelido}`} title="Desfazer" onClick={() => fazer(() => desfazerDaRotina(linha.feitos.at(-1)!))}><Undo2 size={16} aria-hidden="true" />{linha.resolvida && 'Desfazer'}</button>}
            </div>
          </li>)}</ul>
        </section>;
      })}
      {!grupos.length && <p className="liceu-nota bestiario-quieto">{dia === hoje ? 'Nada na rotina de hoje.' : 'Nada na rotina deste dia.'}</p>}
      {!grupos.length && dia === hoje && presentes.length > 0 && <div className="liceu-acoes liceu-acoes-centro">{presentes.slice(0, 4).map(bicho => <button key={bicho.id} type="button" className="ds-elo" onClick={() => aoAbrir(bicho.id)}>Montar a rotina de {bicho.apelido}</button>)}</div>}
      {grupos.length > 0 && rotina.faltam === 0 && <p className="liceu-nota bestiario-pontos" role="status">{pontos > 0 ? <>Tudo resolvido. A rotina rendeu <strong>{pontos} pontos</strong> em Água.</> : peloTreino ? 'Tudo resolvido. O passeio rendeu no Treinos; a rotina rende quando você marca "Fiz" em ao menos um item.' : 'Tudo resolvido por outra pessoa. Os pontos vêm quando você faz ao menos um item.'}</p>}
    </section>
    {noTreino && <FolhaDoPasseio linhas={daRodada(noTreino.linhas)} aoFechar={() => setPasseio('')} />}

    {dia === hoje && presentes.length > 0 && <div className="liceu-acoes liceu-acoes-centro"><EscreverNaLista origem={{ modulo: 'bestiario' }} rotulo="Falta comprar algo?" exemplo="Ração, areia, petisco…" /></div>}

    {perto.length > 0 && <section className="ds-moldura" aria-labelledby="bestiario-perto">
      <h2 id="bestiario-perto" className="ds-titulo-ornado">Por perto</h2>
      <ul className="liceu-lista liceu-fios">{perto.map(item => <li key={item.id} className="bestiario-linha">
        <div><strong>{item.titulo}, {item.bicho.apelido}</strong><small>{[item.tipo === 'vacina' ? 'Vacina' : item.tipo === 'consulta' ? 'Consulta' : 'Cuidado', quandoVence(item, hoje)].join(' · ')}</small></div>
        {item.tipo === 'cuidado' ? <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Fiz: ${item.titulo}, ${item.bicho.apelido}`} onClick={() => fazer(() => loja().fazerCuidadoDoBicho(item.id))}><Check size={16} aria-hidden="true" />Fiz</button>
          : <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Abrir ${item.bicho.apelido}`} onClick={() => aoAbrir(item.bicho.id)}>Abrir</button>}
      </li>)}</ul>
    </section>}
  </>;
}
