import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, BookOpen, Check, ClipboardList, Images, Pencil, Plus, Trash2 } from 'lucide-react';
import { dataCurta } from '@/components/liceu/comum';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { rotinaAberta } from '@/lib/bestiario/rotina';
import { consultasDe, pesoFalado, pesosDe, relogioDoCuidado, vacinasAbertas, vacinasDe } from '@/lib/bestiario/saude';
import { arquivosDosBichos, fotosDoBicho, retratoDoBicho } from '@/lib/bestiario/memoria';
import { cuidadosDoBicho, type Bicho, type Consulta, type CuidadoDoBicho, type FotoGuardada, type ItemDaRotina, type Vacina } from '@/lib/bestiario/tipos';
import { VACINAS } from '@/lib/bestiario/vacinas';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { diaEMes } from '@/lib/lacos/datas';
import { useAppStore } from '@/stores/appStore';
import { descricaoDoBicho } from './Bichos';
import { FolhaDaRotina, nomeDosDias } from './FolhaDaRotina';
import { FolhaDaSaude, type PedidoDeSaude } from './FolhaDaSaude';
import { FolhaDoBicho } from './FolhaDoBicho';
import { FolhaDoCuidadoDoBicho } from './FolhaDoCuidadoDoBicho';
import { FolhaDasVacinas, FolhaDoResumo } from './FolhasDaConsulta';
import { Album, RetratoDoBicho } from './Fotos';
import { GraficoDoPeso } from './GraficoDoPeso';
import { fazer } from './Hoje';
import { LinhaDoTempo } from './LinhaDoTempo';
import { useDescartarFotosDosBichos } from './useDescartarFotos';

const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const POUCOS = 5;

/** A página de um bicho: rotina, cuidados, vacinas, consultas e peso. Guardado, só mostra a história. */
export function FichaDoBicho({ bicho, aoSair }: { bicho: Bicho; aoSair: () => void }) {
  const itens = useAppStore(state => state.bestiarioItens), registros = useAppStore(state => state.bestiarioRegistros), habits = useAppStore(state => state.habits), [pedir, confirmacao] = useConfirmar(), hoje = dailyDateKey(new Date());
  const [editando, setEditando] = useState(false), [daRotina, setDaRotina] = useState<ItemDaRotina | 'novo' | null>(null), [cuidado, setCuidado] = useState<CuidadoDoBicho | 'novo' | null>(null), [saude, setSaude] = useState<PedidoDeSaude | null>(null), [todos, setTodos] = useState(false), [album, setAlbum] = useState<FotoGuardada['de'] | null>(null), [papel, setPapel] = useState<'resumo' | 'vacinas' | null>(null), descartar = useDescartarFotosDosBichos();
  const { ficha, guardado, apelido } = bicho, rotina = rotinaAberta(itens, bicho.id), cuidados = cuidadosDoBicho(itens, bicho.id), vacinas = vacinasDe(registros, bicho.id), abertas = new Set(vacinasAbertas(registros, bicho.id).map(vacina => vacina.id)), consultas = consultasDe(registros, bicho.id), pesos = pesosDe(registros, bicho.id), nFotos = fotosDoBicho(registros, bicho.id, 'bicho').length, nPaginas = fotosDoBicho(registros, bicho.id, 'carteirinha').length;
  const cortar = <T,>(lista: T[]) => todos ? lista : lista.slice(0, POUCOS), temMais = [vacinas, consultas, pesos].some(lista => lista.length > POUCOS);
  const fatos = [ficha?.sexo && (ficha.sexo === 'femea' ? 'Fêmea' : 'Macho'), ficha?.castrado === true && (ficha.sexo === 'macho' ? 'castrado' : ficha.sexo === 'femea' ? 'castrada' : 'com castração'), bicho.nascimento && `nasceu em ${diaEMes(bicho.nascimento)}`, bicho.chegada && `chegou em ${diaEMes(bicho.chegada)}`, ficha?.ondeFica, ficha?.veterinario && `veterinário: ${ficha.veterinario}`].filter(Boolean);
  const novo = (rotulo: string, aoClicar: () => void) => !guardado && <div className="liceu-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={aoClicar}><Plus size={16} aria-hidden="true" />{rotulo}</button></div>;

  const lancar = (item: Vacina | Consulta, nome: string) => !!item.valor && !!item.dia && !(item.kind === 'consulta' && item.situacao === 'marcada') && (item.noCofre ? <small>No Cofre</small> : <button type="button" className="ds-elo" aria-label={`Lançar no Cofre: ${nome}`} onClick={() => fazer(() => useAppStore.getState().lancarDaSaudeNoCofre(item.id))}>Lançar no Cofre</button>);

  return <>
    <header className="ds-topo-guia">
      <RetratoDoBicho foto={retratoDoBicho(registros, bicho.id)} grande />
      <h1>{apelido}</h1>
      {descricaoDoBicho(bicho, hoje) && <p>{descricaoDoBicho(bicho, hoje)}</p>}
      <div className="ds-topo-acoes"><button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setEditando(true)}><Pencil size={16} aria-hidden="true" />Editar</button>
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setAlbum('bicho')}><Images size={16} aria-hidden="true" />{nFotos ? `Fotos (${nFotos})` : 'Fotos'}</button></div>
    </header>
    {guardado && <p className="liceu-nota bestiario-quieto">Guardado: a rotina, os cuidados e os avisos estão em pausa. A história continua aqui.</p>}
    {(fatos.length > 0 || bicho.lembrar.length > 0) && <section className="ds-moldura" aria-label={`Sobre ${apelido}`}>
      {fatos.length > 0 && <p className="liceu-nota">{fatos.join(' · ')}</p>}
      {bicho.lembrar.length > 0 && <ul className="bestiario-lembrar" aria-label="Para lembrar">{bicho.lembrar.map((linha, indice) => <li key={indice}>{linha}</li>)}</ul>}
    </section>}

    {!guardado && <section className="ds-moldura" aria-labelledby="bicho-rotina">
      <h2 id="bicho-rotina" className="ds-titulo-ornado">Rotina</h2>
      {rotina.length ? <ul className="liceu-lista liceu-fios">{rotina.map(item => <li key={item.id} className="bestiario-linha">
        <div><strong>{item.titulo}</strong><small>{[item.vezes === 1 ? '1 vez ao dia' : `${item.vezes} vezes ao dia`, nomeDosDias(item.dias), item.comeco && item.comeco > hoje && `começa em ${dataCurta(item.comeco)}`, item.fim && (item.fim < hoje ? `terminou em ${dataCurta(item.fim)}` : `até ${dataCurta(item.fim)}`)].filter(Boolean).join(' · ')}</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Editar ${item.titulo}`} onClick={() => setDaRotina(item)}><Pencil size={16} aria-hidden="true" /></button>
      </li>)}</ul> : <p className="liceu-nota">O que {apelido} precisa todo dia? Comida, água, passeio…</p>}
      {novo('Item da rotina', () => setDaRotina('novo'))}
    </section>}

    {(!guardado || cuidados.length > 0) && <section className="ds-moldura" aria-labelledby="bicho-cuidados">
      <h2 id="bicho-cuidados" className="ds-titulo-ornado">Cuidados</h2>
      {cuidados.length ? <ul className="liceu-lista liceu-fios">{cuidados.map(item => { const relogio = relogioDoCuidado(item, habits, hoje); return <li key={item.id} className="bestiario-linha">
        <div><strong>{item.titulo}</strong><small>{guardado ? relogio.ultimo ? `Última vez em ${dataCurta(relogio.ultimo)}` : 'Sem registro' : `A cada ${item.cadaDias === 1 ? 'dia' : `${item.cadaDias} dias`} · ${relogio.texto}`}</small></div>
        <div className="bestiario-respostas">
          {!guardado && relogio.haDias !== 0 && <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Fiz: ${item.titulo}`} onClick={() => fazer(() => useAppStore.getState().fazerCuidadoDoBicho(item.id))}><Check size={16} aria-hidden="true" />Fiz</button>}
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Editar ${item.titulo}`} onClick={() => setCuidado(item)}><Pencil size={16} aria-hidden="true" /></button>
        </div>
      </li>; })}</ul> : <p className="liceu-nota">Antipulgas, vermífugo, banho: o que volta a cada tantos dias.</p>}
      {novo('Cuidado', () => setCuidado('novo'))}
    </section>}

    {(!guardado || vacinas.length > 0 || nPaginas > 0) && <section className="ds-moldura" aria-labelledby="bicho-vacinas">
      <h2 id="bicho-vacinas" className="ds-titulo-ornado">Vacinas</h2>
      {vacinas.length > 0 && <ul className="liceu-lista liceu-fios">{cortar(vacinas).map(item => <li key={item.id} className="bestiario-linha">
        <div><strong>{item.nome}</strong><small>{[item.dia ? `Dose em ${dataCurta(item.dia)}` : 'Ainda não tomou', item.proxima && abertas.has(item.id) && !guardado && `próxima em ${dataCurta(item.proxima)}`, item.lote && `lote ${item.lote}`, item.valor && reais(item.valor), item.nota].filter(Boolean).join(' · ')}</small>{lancar(item, item.nome)}</div>
        <div className="bestiario-respostas">
          {!guardado && abertas.has(item.id) && item.proxima! <= hoje && <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Registrar a dose: ${item.nome}`} onClick={() => setSaude({ tipo: 'vacina', item: null, nome: item.nome })}><Check size={16} aria-hidden="true" />Tomou</button>}
          <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Editar a vacina ${item.nome}`} onClick={() => setSaude({ tipo: 'vacina', item })}><Pencil size={16} aria-hidden="true" /></button>
        </div>
      </li>)}</ul>}
      <div className="liceu-acoes">
        {!guardado && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setSaude({ tipo: 'vacina', item: null })}><Plus size={16} aria-hidden="true" />Vacina</button>}
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setAlbum('carteirinha')}><BookOpen size={16} aria-hidden="true" />{nPaginas ? `Carteirinha (${nPaginas})` : 'Foto da carteirinha'}</button>
      </div>
      {!guardado && ficha?.especie && VACINAS[ficha.especie] && <div className="liceu-acoes"><button type="button" className="ds-elo" onClick={() => setPapel('vacinas')}>Quais vacinas existem?</button></div>}
    </section>}

    {(!guardado || consultas.length > 0) && <section className="ds-moldura" aria-labelledby="bicho-consultas">
      <h2 id="bicho-consultas" className="ds-titulo-ornado">Consultas</h2>
      {consultas.length > 0 && <ul className="liceu-lista liceu-fios">{cortar(consultas).map(item => <li key={item.id} className="bestiario-linha">
        <div><strong>{item.motivo}</strong><small>{[item.situacao === 'marcada' ? `Marcada para ${dataCurta(item.dia)}` : dataCurta(item.dia), item.valor && reais(item.valor), item.nota].filter(Boolean).join(' · ')}</small>{lancar(item, item.motivo)}</div>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Editar a consulta ${item.motivo}`} onClick={() => setSaude({ tipo: 'consulta', item })}><Pencil size={16} aria-hidden="true" /></button>
      </li>)}</ul>}
      {!guardado && <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => setSaude({ tipo: 'consulta', item: null })}><Plus size={16} aria-hidden="true" />Consulta</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setPapel('resumo')}><ClipboardList size={16} aria-hidden="true" />Resumo para levar</button>
      </div>}
    </section>}

    {(!guardado || pesos.length > 0) && <section className="ds-moldura" aria-labelledby="bicho-peso">
      <h2 id="bicho-peso" className="ds-titulo-ornado">Peso</h2>
      <GraficoDoPeso pesos={pesos} />
      {pesos.length > 0 && <ul className="liceu-lista liceu-fios">{cortar(pesos).map(item => <li key={item.id} className="bestiario-linha">
        <div><strong>{pesoFalado(item.gramas)}</strong><small>{dataCurta(item.dia)}</small></div>
        <button type="button" className="ds-botao" data-tipo="fantasma" aria-label={`Editar o peso de ${dataCurta(item.dia)}`} onClick={() => setSaude({ tipo: 'peso', item })}><Pencil size={16} aria-hidden="true" /></button>
      </li>)}</ul>}
      {novo('Peso', () => setSaude({ tipo: 'peso', item: null }))}
    </section>}
    {temMais && <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-elo" aria-expanded={todos} onClick={() => setTodos(!todos)}>{todos ? 'Mostrar menos' : 'Ver o histórico inteiro'}</button></div>}
    <LinhaDoTempo bicho={bicho} hoje={hoje} />

    <div className="liceu-acoes liceu-acoes-centro">
      {bicho.noLacos && <Link className="ds-elo" to={`/lacos/pessoa/${bicho.id}`}>Abrir no Laços</Link>}
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => useAppStore.getState().guardarBicho(bicho.id, !guardado)}><Archive size={16} aria-hidden="true" />{guardado ? 'Tirar do guardado' : 'Guardar'}</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => pedir({
        titulo: `Apagar ${apelido}?`, texto: `Sai do Bestiário${bicho.noLacos ? ' e do Laços, com os momentos que eram só com ele' : ''}: a ficha, os cuidados, as vacinas, as consultas, o peso e as fotos. Não dá para desfazer. Os pontos já ganhos ficam. Para só pausar, use Guardar.`, acao: 'Apagar',
        aoConfirmar: () => { const fotos = arquivosDosBichos(registros, bicho.id); aoSair(); useAppStore.getState().removerBicho(bicho.id); descartar(fotos); },
      })}><Trash2 size={16} aria-hidden="true" />Apagar</button>
    </div>
    {!guardado && <p className="liceu-nota bestiario-quieto">Guardar pausa a rotina, os cuidados e os avisos, sem apagar nada.</p>}

    {editando && <FolhaDoBicho bicho={bicho} aoFechar={() => setEditando(false)} />}
    {daRotina && <FolhaDaRotina bicho={bicho} item={daRotina === 'novo' ? null : daRotina} aoFechar={() => setDaRotina(null)} />}
    {cuidado && <FolhaDoCuidadoDoBicho bicho={bicho} cuidado={cuidado === 'novo' ? null : cuidado} aoFechar={() => setCuidado(null)} />}
    {saude && <FolhaDaSaude bicho={bicho} pedido={saude} aoFechar={() => setSaude(null)} />}
    {papel === 'resumo' && <FolhaDoResumo bicho={bicho} hoje={hoje} aoFechar={() => setPapel(null)} />}
    {papel === 'vacinas' && <FolhaDasVacinas bicho={bicho} aoFechar={() => setPapel(null)} />}
    {album && <Album bicho={bicho} de={album} aoFechar={() => setAlbum(null)} />}
    {confirmacao}
  </>;
}
