import { useState, type FormEvent } from 'react';
import { abrirLeitura, LIMITES, type Leitura, type ModoDaLeitura } from '@/lib/oraculo/leitura';
import { TIRAGENS, tiragemPorId } from '@/lib/oraculo/tiragens';
import { desenhoDaMesa, PROPORCAO } from './mesa-geometria';

/** O desenho da tiragem em miniatura, para escolher pela forma. */
function Miniatura({ tiragem }: { tiragem: string }) {
  const desenho = desenhoDaMesa(tiragem, tiragemPorId(tiragem)?.versoes[0].posicoes ?? []), { largura, altura } = PROPORCAO;
  return <svg className="orac-miniatura" viewBox={`-1 -1 ${desenho.colunas * largura + 2} ${desenho.linhas * altura + 2}`} aria-hidden="true">
    {Object.entries(desenho.lugares).map(([id, { x, y, deitada }]) => {
      const cx = (x + .5) * largura, cy = (y + .5) * altura;
      return <rect key={id} x={cx - 2.8} y={cy - 4.9} width="5.600" height="9.800" rx=".8" transform={deitada ? `rotate(90 ${cx} ${cy})` : undefined} />;
    })}
  </svg>;
}

export function NovaLeitura({ hoje, aoAbrir }: { hoje: string; aoAbrir: (leitura: Leitura) => void }) {
  const [modo, setModo] = useState<ModoDaLeitura>('virtual'), [tiragemId, setTiragemId] = useState('tres-cartas'), [versao, setVersao] = useState<string>();
  const [pergunta, setPergunta] = useState(''), [dia, setDia] = useState(hoje), [erro, setErro] = useState('');
  const tiragem = tiragemPorId(tiragemId)!;

  const abrir = (event: FormEvent) => {
    event.preventDefault();
    const quando = modo === 'fisica' ? dia : hoje;
    if (!quando || quando > hoje) { setErro('Escolha o dia da leitura, até hoje.'); return; }
    try {
      aoAbrir(abrirLeitura({ modo, tiragem: tiragemId, versao, pergunta }, { id: crypto.randomUUID(), dia: quando, registradaEm: new Date().toISOString() }));
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não deu para abrir a leitura.'); }
  };

  return <form className="orac-nova" onSubmit={abrir}>
    <fieldset className="orac-sentidos"><legend className="sr-only">Como vai ser a leitura</legend>
      <label><input type="radio" name="modo" checked={modo === 'virtual'} onChange={() => setModo('virtual')} /><span>Com o baralho do app</span></label>
      <label><input type="radio" name="modo" checked={modo === 'fisica'} onChange={() => setModo('fisica')} /><span>Com o meu baralho</span></label>
    </fieldset>

    <fieldset className="orac-tiragens"><legend>Tiragem</legend>
      {TIRAGENS.map(item => <label key={item.id}>
        <input type="radio" name="tiragem" checked={item.id === tiragemId} onChange={() => { setTiragemId(item.id); setVersao(undefined); }} />
        <Miniatura tiragem={item.id} />
        <span><strong>{item.nome}</strong><small>{item.descricao}</small></span>
      </label>)}
    </fieldset>

    {tiragem.versoes.length > 1 && <label className="orac-campo">O que as cartas mostram
      <select value={versao ?? tiragem.versoes[0].id} onChange={event => setVersao(event.target.value)}>{tiragem.versoes.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label>}

    <label className="orac-campo">Sua pergunta (opcional)
      <textarea rows={2} maxLength={LIMITES.pergunta} value={pergunta} onChange={event => setPergunta(event.target.value)} placeholder="O que preciso enxergar sobre…" /></label>

    {modo === 'fisica' && <label className="orac-campo">Dia da leitura
      <input type="date" max={hoje} value={dia} onChange={event => setDia(event.target.value)} /></label>}

    {erro && <p className="orac-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">{modo === 'virtual' ? 'Ir para o baralho' : 'Registrar as cartas'}</button>
  </form>;
}
