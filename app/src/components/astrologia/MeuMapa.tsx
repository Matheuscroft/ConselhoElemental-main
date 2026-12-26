import { useMemo, useState } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { textoDoDeslocamento } from '@/lib/astrologia/fuso';
import { calcularMapa, type Mapa } from '@/lib/astrologia/mapa';
import { juntarAspectos, type Aspecto, type CorpoComAspecto } from '@/lib/astrologia/aspectos';
import { mapaPronto } from '@/lib/astrologia/nascimento';
import {
  elementoDoSigno, grauNoSigno, NOME_DA_MODALIDADE, NOME_DO_ELEMENTO, SIGNOS, textoDoGrau, type ElementoDoSigno, type Modalidade,
} from '@/lib/astrologia/zodiaco';
import { CadastroDoNascimento } from './CadastroDoNascimento';
import { GlifoAstro, GlifoSigno } from './Glifos';
import { JornadaDosNodos } from './JornadaDosNodos';
import { itemDaCasa, itemDoAscendente, itemDoAstro, itemDoMeioDoCeu, type Item } from './itens';
import { Leitura } from './Leitura';
import { ListaDeAspectos, ListaDeAstros, Secao } from './Listas';
import { Roda } from './Roda';
import { useAstrologia } from './useAstrologia';

export function MeuMapa() {
  const { dados, nascimento, salvar, apagar } = useAstrologia();
  const [editando, setEditando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [tambemAData, setTambemAData] = useState(false);
  const [aberto, setAberto] = useState<Item | null>(null);
  const mapa = useMemo(() => nascimento && mapaPronto(dados, nascimento) ? calcularMapa(nascimento, dados) : null, [dados, nascimento]);

  if (!mapa || editando) {
    return <div className="astro-aba">
      <CadastroDoNascimento
        dados={dados}
        nascimento={nascimento}
        onSalvar={(data, novos) => { salvar(data, novos); setEditando(false); }}
        onCancelar={mapa ? () => setEditando(false) : undefined}
      />
    </div>;
  }

  const [ano, mes, dia] = nascimento!.split('-');
  const aspectos = juntarAspectos<Aspecto<CorpoComAspecto> & { incerto: boolean }>(mapa.aspectos, mapa.aspectosDosPontos);
  return <div className="astro-aba">
    <Destaques mapa={mapa} onAbrir={setAberto} />
    {!mapa.angulos && <p className="astro-aviso">Sem a hora de nascimento, Ascendente, Meio do Céu e casas não aparecem. As posições são as do meio daquele dia, e o que pode ter mudado nele está marcado.</p>}
    {mapa.angulos?.sistema === 'signo-inteiro' && <p className="astro-aviso">Dentro do círculo polar as casas Placidus não existem. Este mapa usa casas de signo inteiro.</p>}

    <section className="astro-heroi" aria-label="A roda do seu mapa">
      <Roda astros={mapa.astros} pontos={mapa.pontos} aspectos={aspectos} angulos={mapa.angulos} onAbrir={setAberto}
        descricao={`Roda do seu mapa${mapa.angulos ? ', com o Ascendente à esquerda' : ', sem casas'}. A mesma informação está nas listas abaixo.`} />
    </section>

    <Secao titulo="Astros e pontos">
      <ListaDeAstros astros={mapa.astros} pontos={mapa.pontos} onAbrir={setAberto} />
      {!mapa.angulos && <p className="astro-nota">Sem a hora, a Parte da Fortuna fica de fora.</p>}
    </Secao>

    <JornadaDosNodos pontos={mapa.pontos} />

    {mapa.angulos && <Secao titulo="Casas">
      <ol className="astro-casas">{mapa.angulos.cuspides.map((cuspide, i) => <li key={i}>
        <button type="button" onClick={() => setAberto(itemDaCasa(i + 1, cuspide))}>
          <span>Casa {i + 1}</span>
          <span><GlifoSigno signo={grauNoSigno(cuspide).signo} size={14} />{textoDoGrau(cuspide)} {grauNoSigno(cuspide).nome}</span>
        </button>
      </li>)}</ol>
      <p className="astro-nota">{mapa.angulos.sistema === 'placidus' ? 'Sistema Placidus. O grau é onde cada casa começa.' : 'Casas de signo inteiro.'}</p>
    </Secao>}

    <Secao titulo="Aspectos"><ListaDeAspectos aspectos={aspectos} onAbrir={setAberto} /></Secao>
    <Equilibrio mapa={mapa} />

    <Secao titulo="Dados do nascimento">
      <p>{dia}/{mes}/{ano}{dados.hora ? ` às ${dados.hora}` : ', hora desconhecida'}{dados.cidade && `, em ${[dados.cidade.nome, dados.cidade.regiao].filter(Boolean).join(', ')}`}</p>
      {mapa.instante && <p className="astro-nota">Fuso daquele dia: {textoDoDeslocamento(mapa.instante.deslocamentoMinutos)}.{mapa.instante.situacao === 'pulada' && ' Essa hora não existiu no relógio local; confira a certidão.'}</p>}
      <div className="astro-acoes">
        <button type="button" data-tipo="secundario" className="ds-botao" onClick={() => setEditando(true)}>Alterar</button>
        <button type="button" className="astro-link astro-perigo" onClick={() => { setTambemAData(false); setConfirmando(true); }}>Apagar meus dados do mapa</button>
      </div>
    </Secao>

    <Leitura item={aberto} onClose={() => setAberto(null)} />
    <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
      <AlertDialogContent className="elemental-system">
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar os dados do mapa?</AlertDialogTitle>
          <AlertDialogDescription>A hora e a cidade de nascimento saem deste aparelho e da sua conta. Não dá para desfazer.</AlertDialogDescription>
        </AlertDialogHeader>
        <label className="astro-marcar"><input type="checkbox" checked={tambemAData} onChange={event => setTambemAData(event.target.checked)} />Apagar também a data de nascimento (o app deixa de saber seu signo e sua idade)</label>
        <AlertDialogFooter>
          <AlertDialogCancel>Manter</AlertDialogCancel>
          <AlertDialogAction data-tipo="perigo" onClick={() => apagar(tambemAData)}>Apagar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}

/** Sol, Lua e Ascendente, o primeiro que se lê num mapa. */
function Destaques({ mapa, onAbrir }: { mapa: Mapa; onAbrir: (item: Item) => void }) {
  const [sol, lua] = mapa.astros;
  const signo = (astro: Mapa['astros'][number]) => astro.signosPossiveis
    ? astro.signosPossiveis.map(s => SIGNOS[s]).join(' ou ')
    : grauNoSigno(astro.longitude).nome;
  return <ul className="astro-destaques" aria-label="Sol, Lua e Ascendente">
    {[sol, lua].map(astro => <li key={astro.id}><button type="button" onClick={() => onAbrir(itemDoAstro(astro))}>
      <i className="astro-medalha" aria-hidden="true"><GlifoAstro astro={astro.id} size={26} /></i><span>{astro.nome}</span><strong>{signo(astro)}</strong>
    </button></li>)}
    <li><button type="button" disabled={!mapa.angulos} onClick={() => mapa.angulos && onAbrir(itemDoAscendente(mapa.angulos.ascendente))}>
      <i className="astro-medalha" aria-hidden="true">{mapa.angulos ? <GlifoSigno signo={grauNoSigno(mapa.angulos.ascendente).signo} size={26} /> : <span className="astro-sem">?</span>}</i>
      <span>Ascendente</span><strong>{mapa.angulos ? grauNoSigno(mapa.angulos.ascendente).nome : 'precisa da hora'}</strong>
    </button></li>
    {mapa.angulos && <li className="astro-mc"><button type="button" onClick={() => onAbrir(itemDoMeioDoCeu(mapa.angulos!.meioDoCeu))}>
      <span>Meio do Céu</span><strong>{grauNoSigno(mapa.angulos.meioDoCeu).nome}</strong>
    </button></li>}
  </ul>;
}

function Equilibrio({ mapa }: { mapa: Mapa }) {
  const total = Object.values(mapa.elementos).reduce((soma, peso) => soma + peso, 0);
  const barra = (chave: string, nome: string, peso: number, elemento?: ElementoDoSigno) => {
    const parte = Math.round(peso * 100 / total);
    return <div key={chave} data-elemento={elemento}><dt>{nome}</dt><dd><i aria-hidden="true"><b style={{ width: `${parte}%` }} /></i>{parte}%</dd></div>;
  };
  const incerto = mapa.astros.some(astro => astro.signosPossiveis);
  return <Secao titulo="Elementos e modalidades do mapa">
    <dl className="astro-equilibrio">{[0, 1, 2, 3].map(elementoDoSigno).map(e => barra(e, NOME_DO_ELEMENTO[e], mapa.elementos[e], e))}</dl>
    <dl className="astro-equilibrio">{(Object.keys(NOME_DA_MODALIDADE) as Modalidade[]).map(m => barra(m, NOME_DA_MODALIDADE[m], mapa.modalidades[m]))}</dl>
    <p className="astro-nota">Como o seu mapa se divide, somando os astros e os pontos. É uma leitura do mapa, sem relação com os pontos elementais do app.{(!mapa.angulos || incerto) && ' Sem a hora, parte dos pontos fica de fora e a divisão é aproximada.'}</p>
  </Secao>;
}
