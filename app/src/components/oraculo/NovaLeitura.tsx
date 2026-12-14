import { useMemo, useState, type FormEvent } from 'react';
import { Moon, PenLine, Plus } from 'lucide-react';
import { abrirLeitura, LIMITES, type Leitura, type ModoDaLeitura } from '@/lib/oraculo/leitura';
import { TIRAGENS, type Posicao } from '@/lib/oraculo/tiragens';
import { comoTiragem } from '@/lib/oraculo/tiragens-proprias';
import type { Tiragens } from './acervo';
import { EditorDeTiragem } from './EditorDeTiragem';
import { tiragemDaLuaEm } from '@/lib/oraculo/lua';
import { desenhoDaMesa, PROPORCAO } from './mesa-geometria';
import { guardarRitual, lerRitual } from './preferencias';
import { RitualDeAbertura } from './Ritual';

/** O desenho da tiragem em miniatura, para escolher pela forma. */
function Miniatura({ tiragem, posicoes }: { tiragem: string; posicoes: readonly Posicao[] }) {
  const desenho = desenhoDaMesa(tiragem, posicoes), { largura, altura } = PROPORCAO;
  return <svg className="orac-miniatura" viewBox={`-1 -1 ${desenho.colunas * largura + 2} ${desenho.linhas * altura + 2}`} aria-hidden="true">
    {Object.entries(desenho.lugares).map(([id, { x, y, deitada }]) => {
      const cx = (x + .5) * largura, cy = (y + .5) * altura;
      return <rect key={id} x={cx - 2.8} y={cy - 4.9} width="5.600" height="9.800" rx=".8" transform={deitada ? `rotate(90 ${cx} ${cy})` : undefined} />;
    })}
  </svg>;
}

export function NovaLeitura({ hoje, aoAbrir, tiragens }: { hoje: string; aoAbrir: (leitura: Leitura) => void; tiragens: Tiragens }) {
  const [modo, setModo] = useState<ModoDaLeitura>('virtual'), [tiragemId, setTiragemId] = useState('tres-cartas'), [versao, setVersao] = useState<string>();
  const [pergunta, setPergunta] = useState(''), [dia, setDia] = useState(hoje), [erro, setErro] = useState('');
  const [ritual, setRitual] = useState(lerRitual), [noRitual, setNoRitual] = useState(false);
  const [editando, setEditando] = useState<string | 'nova' | null>(null);
  const todas = useMemo(() => [...TIRAGENS, ...tiragens.proprias.map(comoTiragem)], [tiragens.proprias]);
  // Uma própria apagada (aqui ou em outro aparelho) devolve a escolha à tiragem padrão.
  const tiragem = todas.find(item => item.id === tiragemId) ?? todas.find(item => item.id === 'tres-cartas')!;
  const propriaEscolhida = tiragens.proprias.find(item => item.id === tiragem.id);
  const daLua = useMemo(() => tiragemDaLuaEm(new Date()), []);
  const escolherTiragem = (id: string) => { setTiragemId(id); setVersao(undefined); };

  const quando = modo === 'fisica' ? dia : hoje;
  const criar = (texto: string) => {
    try {
      aoAbrir(abrirLeitura({ modo, tiragem: propriaEscolhida ? tiragem : tiragem.id, versao, pergunta: texto, ritual }, { id: crypto.randomUUID(), dia: quando, registradaEm: new Date().toISOString() }));
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não deu para abrir a leitura.'); setNoRitual(false); }
  };
  const abrir = (event: FormEvent) => {
    event.preventDefault();
    if (!quando || quando > hoje) { setErro('Escolha o dia da leitura, até hoje.'); return; }
    setErro('');
    if (ritual) setNoRitual(true); else criar(pergunta);
  };
  const rotulo = modo === 'virtual' ? 'Ir para o baralho' : 'Registrar as cartas';

  if (editando) {
    const inicial = editando === 'nova' ? undefined : tiragens.proprias.find(item => item.id === editando);
    return <EditorDeTiragem key={editando} inicial={inicial} aoFechar={() => setEditando(null)}
      aoSalvar={nova => { tiragens.salvar(nova); escolherTiragem(nova.id); setEditando(null); }}
      aoApagar={inicial ? () => { tiragens.apagar(inicial.id); escolherTiragem('tres-cartas'); setEditando(null); } : undefined} />;
  }
  if (noRitual) return <RitualDeAbertura perguntaInicial={pergunta} rotuloFinal={rotulo} aoCancelar={() => setNoRitual(false)} aoTerminar={texto => { setPergunta(texto); criar(texto); }} />;

  return <form className="orac-nova" onSubmit={abrir}>
    <fieldset className="orac-sentidos"><legend className="sr-only">Como vai ser a leitura</legend>
      <label><input type="radio" name="modo" checked={modo === 'virtual'} onChange={() => setModo('virtual')} /><span>Com o baralho do app</span></label>
      <label><input type="radio" name="modo" checked={modo === 'fisica'} onChange={() => setModo('fisica')} /><span>Com o meu baralho</span></label>
    </fieldset>

    {daLua && tiragemId !== daLua && <p className="orac-lua-de-hoje">
      <Moon size={16} aria-hidden="true" />
      <span>{daLua === 'lua-nova' ? 'A Lua está nova por estes dias.' : 'A Lua está cheia por estes dias.'}</span>
      <button type="button" className="ds-elo" onClick={() => escolherTiragem(daLua)}>Usar a tiragem {daLua === 'lua-nova' ? 'Lua nova' : 'Lua cheia'}</button>
    </p>}

    <fieldset className="orac-tiragens"><legend>Tiragem</legend>
      {todas.map(item => <label key={item.id}>
        <input type="radio" name="tiragem" checked={item.id === tiragem.id} onChange={() => escolherTiragem(item.id)} />
        <Miniatura tiragem={item.id} posicoes={item.versoes[0].posicoes} />
        <span><strong>{item.nome}</strong><small>{item.descricao}</small></span>
      </label>)}
    </fieldset>
    <div className="orac-acoes">
      {propriaEscolhida && <button type="button" className="ds-elo" onClick={() => setEditando(propriaEscolhida.id)}><PenLine size={16} aria-hidden="true" />Editar “{propriaEscolhida.nome}”</button>}
      <button type="button" className="ds-elo" onClick={() => setEditando('nova')}><Plus size={16} aria-hidden="true" />Criar uma tiragem</button>
    </div>

    {tiragem.versoes.length > 1 && <label className="orac-campo">O que as cartas mostram
      <select value={versao ?? tiragem.versoes[0].id} onChange={event => setVersao(event.target.value)}>{tiragem.versoes.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>}

    {!ritual && <label className="orac-campo">Sua pergunta (opcional)
      <textarea rows={2} maxLength={LIMITES.pergunta} value={pergunta} onChange={event => setPergunta(event.target.value)} placeholder="O que preciso enxergar sobre…" /></label>}

    {modo === 'fisica' && <label className="orac-campo">Dia da leitura
      <input type="date" max={hoje} value={dia} onChange={event => setDia(event.target.value)} /></label>}

    <div>
      <label className="orac-marcar"><input type="checkbox" checked={ritual} onChange={event => { setRitual(event.target.checked); guardarRitual(event.target.checked); }} />Fazer com ritual</label>
      <p className="orac-nota">Um passo a passo: respirar, formular a pergunta, embaralhar, abrir, interpretar e encerrar. Qualquer passo pode ser pulado.</p>
    </div>

    {erro && <p className="orac-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">{ritual ? 'Começar o ritual' : rotulo}</button>
  </form>;
}
