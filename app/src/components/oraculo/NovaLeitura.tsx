import { useState, type FormEvent } from 'react';
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { ArrowRight } from 'lucide-react';
import { abrirLeitura, LIMITES, type Leitura, type ModoDaLeitura } from '@/lib/oraculo/leitura';
import { IDEIAS_DE_PERGUNTA } from '@/lib/oraculo/ritual';
import type { Tiragem } from '@/lib/oraculo/tiragens';
import { baralhoUsado, type MeuBaralho } from '@/lib/oraculo/meus-baralhos';
import { guardarRitual, lerRitual } from './preferencias';
import { RitualDeAbertura } from './Ritual';

/** `propria`: a tiragem criada pela pessoa vai inteira para a leitura, que não a acharia pelo id. */
/** `ultimo`: o baralho da última leitura física, que já vem escolhido. */
export function NovaLeitura({ hoje, tiragem, propria, baralhos = [], ultimo, aoAbrir }: { hoje: string; tiragem: Tiragem; propria?: boolean; baralhos?: readonly MeuBaralho[]; ultimo?: string; aoAbrir: (leitura: Leitura) => void }) {
  const ativos = baralhos.filter(item => !item.guardado);
  const [qual, setQual] = useState(() => ativos.some(item => item.id === ultimo) ? ultimo! : ''), escolhido = ativos.find(item => item.id === qual);
  const [modo, setModo] = useState<ModoDaLeitura>('virtual'), [versao, setVersao] = useState<string>();
  const [pergunta, setPergunta] = useState(''), [dia, setDia] = useState(hoje), [erro, setErro] = useState('');
  const [ritual, setRitual] = useState(lerRitual), [noRitual, setNoRitual] = useState(false);

  const quando = modo === 'fisica' ? dia : hoje;
  const criar = (texto: string) => {
    try {
      aoAbrir(abrirLeitura({ modo, tiragem: propria ? tiragem : tiragem.id, versao, pergunta: texto, ritual, ...(modo === 'fisica' && escolhido ? { baralho: baralhoUsado(escolhido) } : {}) }, { id: crypto.randomUUID(), dia: quando, registradaEm: new Date().toISOString() }));
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não deu para abrir a leitura.'); setNoRitual(false); }
  };
  const abrir = (event: FormEvent) => {
    event.preventDefault();
    if (!quando || quando > hoje) { setErro('Escolha o dia da leitura, até hoje.'); return; }
    setErro('');
    if (ritual) setNoRitual(true); else criar(pergunta);
  };
  const rotulo = modo === 'virtual' ? 'Ir para o baralho' : 'Registrar as cartas';

  if (noRitual) return <RitualDeAbertura perguntaInicial={pergunta} rotuloFinal={rotulo} aoCancelar={() => setNoRitual(false)} aoTerminar={texto => { setPergunta(texto); criar(texto); }} />;

  const versaoAtual = tiragem.versoes.find(item => item.id === versao) ?? tiragem.versoes[0];
  const resumo = [modo === 'virtual' ? 'Baralho do app' : escolhido?.nome ?? 'Meu baralho', tiragem.versoes.length > 1 && versaoAtual.nome, ritual && 'com ritual'].filter(Boolean).join(' · ');

  return <form className="orac-nova" onSubmit={abrir}>
    {!ritual && <span className="orac-pergunta-moldura"><textarea rows={2} aria-label="Sua pergunta (opcional)" maxLength={LIMITES.pergunta} value={pergunta} onChange={event => setPergunta(event.target.value)} placeholder="Escreva a sua pergunta, se quiser" /></span>}


    {erro && <p className="orac-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao orac-cta" data-tipo="primario">{ritual ? 'Começar o ritual' : rotulo}<ArrowRight size={20} aria-hidden="true" /></button>

    {!ritual && <div className="orac-sugestoes" role="group" aria-label="Ideias de pergunta">
      {IDEIAS_DE_PERGUNTA.map(ideia => <button key={ideia} type="button" onClick={() => setPergunta(ideia)}>{ideia}</button>)}
    </div>}

    <details className="orac-mais" open={erro ? true : undefined}>
      <summary><span>Mais opções</span><small>{resumo}</small></summary>
      <div>
        <fieldset className="orac-sentidos"><legend className="sr-only">Como vai ser a leitura</legend>
          <label><input type="radio" name="modo" checked={modo === 'virtual'} onChange={() => setModo('virtual')} /><span>Com o baralho do app</span></label>
          <label><input type="radio" name="modo" checked={modo === 'fisica'} onChange={() => setModo('fisica')} /><span>Com o meu baralho</span></label>
        </fieldset>

        {tiragem.versoes.length > 1 && <label className="orac-campo ds-campo"><span>O que as cartas mostram</span>
          <Seletor rotulo="O que as cartas mostram" value={versaoAtual.id} onChange={setVersao} opcoes={tiragem.versoes.map(item => ({ valor: item.id, rotulo: item.nome }))} /></label>}

        {modo === 'fisica' && ativos.length > 0 && <label className="orac-campo ds-campo"><span>Com qual baralho</span>
          <Seletor rotulo="Com qual baralho" value={qual} onChange={setQual} opcoes={[...ativos.map(item => ({ valor: item.id, rotulo: item.nome })), { valor: '', rotulo: 'Sem dizer qual' }]} /></label>}

        {modo === 'fisica' && <label className="orac-campo ds-campo"><span>Dia da leitura</span>
          <CampoDeData rotulo="Dia da leitura" required max={hoje} value={dia} onChange={setDia} /></label>}

        <div>
          <label className="orac-marcar"><input type="checkbox" checked={ritual} onChange={event => { setRitual(event.target.checked); guardarRitual(event.target.checked); }} />Fazer com ritual</label>
          <p className="orac-nota">Um passo a passo: respirar, formular a pergunta, embaralhar, abrir, interpretar e encerrar. Qualquer passo pode ser pulado.</p>
        </div>
      </div>
    </details>
  </form>;
}
