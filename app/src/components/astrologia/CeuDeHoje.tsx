import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoonDisc } from '@/components/temporal/celestial/MoonDisc';
import { lunarSnapshot, nextLunarQuarters } from '@/components/temporal/celestial/lunar-presentation';
import { useHemisphereView } from '@/components/temporal/celestial/useHemisphereView';
import { useLiveDate } from '@/components/temporal/celestial/useLiveDate';
import { ceuEm, DIAS_DE_MUDANCAS, instanteDoCeu, proximasMudancas } from '@/lib/astrologia/ceu';
import { aspectosDosPontos, juntarAspectos, type Aspecto, type CorpoComAspecto } from '@/lib/astrologia/aspectos';
import type { AstroId } from '@/lib/astrologia/astros';
import { dicasDoCeu } from '@/lib/astrologia/dicas';
import { pontosExtrasEm } from '@/lib/astrologia/pontos';
import { grauNoSigno, textoDaPosicao } from '@/lib/astrologia/zodiaco';
import { Dicas } from './Dicas';
import { DiarioDoCeu, HumorEALua } from './DiarioDoCeu';
import { GlifoSigno } from './Glifos';
import { Leitura } from './Leitura';
import { ListaDeAspectos, ListaDeAstros, Secao } from './Listas';
import { Roda } from './Roda';
import { itemDoAstroNoCeu, type Item } from './itens';

/** As próximas primeiro; o mês inteiro fica a um toque. */
const POUCAS_MUDANCAS = 6;
const diaEHora = (data: Date) => data.toLocaleString('pt-BR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** O céu de agora, sem precisar de cadastro. As posições se refazem a cada hora. */
export function CeuDeHoje() {
  const { now } = useLiveDate();
  const hora = Math.floor(now.getTime() / 3_600_000);
  const agora = useMemo(() => instanteDoCeu(new Date(hora * 3_600_000)), [hora]);
  const ceu = useMemo(() => ceuEm(agora), [agora]);
  const lua = useMemo(() => lunarSnapshot(agora), [agora]);
  const fases = useMemo(() => nextLunarQuarters(agora), [agora]);
  const mudancas = useMemo(() => proximasMudancas(agora), [agora]);
  // Sem lugar não há casas nem Parte da Fortuna: ficam Quíron, Lilith e os Nodos.
  const pontos = useMemo(() => pontosExtrasEm(agora, ceu.posicoes[0].longitude, ceu.posicoes[1].longitude, null), [agora, ceu]);
  const dicas = useMemo(() => dicasDoCeu(ceu, pontos), [ceu, pontos]);
  const aspectos = useMemo(() => juntarAspectos<Aspecto<CorpoComAspecto>>(ceu.aspectos, aspectosDosPontos(ceu.posicoes, pontos)), [ceu, pontos]);
  const [hemisferio] = useHemisphereView();
  const [aberto, setAberto] = useState<Item | null>(null);
  const [todasAsMudancas, setTodasAsMudancas] = useState(false);
  const navigate = useNavigate();
  const verOrbitas = (astro?: AstroId) => {
    // Grava a aba no endereço antes de sair: sem isso, o "voltar" de quem tem mapa cairia em Meu mapa.
    navigate('/astrolabio?aba=ceu', { replace: true });
    navigate(`/astrolabio/orbitas${astro ? `?astro=${astro}` : ''}`, { state: { doCeu: true } });
  };

  const daLua = ceu.posicoes.find(posicao => posicao.id === 'lua')!;
  const signoDaLua = grauNoSigno(daLua.longitude);
  const retrogrados = ceu.posicoes.filter(posicao => posicao.retrogrado).map(posicao => posicao.nome);

  return <div className="astro-aba">
    <section className="astro-lua" aria-label="A Lua agora">
      {/* O selo da Lua: o disco da fase num aro de latão, com o signo num selo embaixo, como a casa de um item. */}
      <div className="astro-lua-selo">
        <MoonDisc phaseAngle={lua.phaseAngle} waxing={lua.waxing} south={hemisferio === 'south'} />
        <span className="ds-slot-selo astro-lua-signo"><GlifoSigno signo={signoDaLua.signo} size={13} /></span>
      </div>
      <div>
        <h2>Lua em {signoDaLua.nome}</h2>
        <p>{lua.name}, {Math.round(lua.illuminated * 100)}% iluminada</p>
        <p className="astro-nota">{fases[0].name} em {diaEHora(fases[0].at)}</p>
      </div>
    </section>

    <section className="astro-heroi" aria-label="O céu agora">
      <Roda astros={ceu.posicoes} pontos={pontos} aspectos={aspectos} angulos={null} itemDe={itemDoAstroNoCeu} onAbrir={setAberto}
        descricao="Roda do céu de agora, com os astros, Quíron, Lilith e os Nodos no zodíaco. A mesma informação está nas listas abaixo." />
      <p className="astro-resumo">{retrogrados.length ? `Em movimento retrógrado: ${retrogrados.join(', ')}.` : 'Nenhum astro retrógrado agora.'}</p>
      <button type="button" data-tipo="secundario" className="ds-botao astro-orbitas" onClick={() => verOrbitas()}>Ver as órbitas</button>
    </section>

    <Secao titulo="Dicas do dia"><Dicas dicas={dicas} /></Secao>

    <Secao titulo="Onde está cada astro"><ListaDeAstros astros={ceu.posicoes} pontos={pontos} itemDe={itemDoAstroNoCeu} onAbrir={setAberto} /></Secao>
    <Secao titulo="Aspectos de hoje"><ListaDeAspectos aspectos={aspectos} onAbrir={setAberto} /></Secao>

    <Secao titulo="Próximas mudanças de signo">
      {mudancas.length ? <ul className="astro-mudancas">{(todasAsMudancas ? mudancas : mudancas.slice(0, POUCAS_MUDANCAS)).map(mudanca => <li key={`${mudanca.name}-${mudanca.date.getTime()}`}>
        <span>{mudanca.name.replace('Entrada de ', '').replace(' em ', ' entra em ')}</span>
        <time dateTime={mudanca.date.toISOString()}>{diaEHora(mudanca.date)}</time>
      </li>)}</ul> : <p className="astro-nota">Nenhuma nos próximos {DIAS_DE_MUDANCAS} dias.</p>}
      {mudancas.length > POUCAS_MUDANCAS && <button type="button" className="astro-link" onClick={() => setTodasAsMudancas(!todasAsMudancas)}>{todasAsMudancas ? 'Mostrar menos' : `Ver todas (${mudancas.length})`}</button>}
      <p className="astro-nota">Próximos {DIAS_DE_MUDANCAS} dias, no relógio deste aparelho. Zodíaco tropical; Sol agora em {textoDaPosicao(ceu.posicoes[0].longitude)}.</p>
    </Secao>

    <DiarioDoCeu hoje={agora} />
    <HumorEALua />

    <Leitura item={aberto} doCeu onClose={() => setAberto(null)} onVerOrbita={verOrbitas} />
  </div>;
}
