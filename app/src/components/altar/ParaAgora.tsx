/** O momento sugere (ADR-031, seção 17): uma ideia por vez, com o motivo. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { modeloPorId, type Modelo } from '@/lib/altar/modelos';
import { sugestoesDeAgora, type AcaoDeAgora } from '@/lib/altar/para-agora';
import { praticaPorId, type Pratica } from '@/lib/altar/praticas';
import type { Caminho } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';

/** Guarda só o dia em que a pessoa disse "Hoje não". Nem a sugestão nem o caminho ficam fora da conta. */
const CHAVE = 'altar-para-agora';
const ler = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
const guardar = (dia: string) => { try { localStorage.setItem(CHAVE, dia); } catch { /* sem armazenamento: vale só a tela */ } };
const ROTULO: Record<AcaoDeAgora['tipo'], string> = { pratica: 'Abrir', modelo: 'Usar', ritual: 'Fazer', objeto: 'Ver', roda: 'Ver a festa' };

export function ParaAgora({ hoje, caminhos, aoPraticar, aoUsar, aoFazer, aoAbrir }: { hoje: string; caminhos: readonly Caminho[]; aoPraticar: (pratica: Pratica) => void; aoUsar: (modelo: Modelo) => void; aoFazer: (id: string) => void; aoAbrir: (id: string) => void }) {
  const itens = useAppStore(state => state.altarItens), registros = useAppStore(state => state.altarRegistros), [vez, setVez] = useState(0), [fechado, setFechado] = useState(ler);
  if (fechado === hoje) return null;
  const sugestoes = sugestoesDeAgora({ hoje, hora: new Date().getHours(), caminhos, itens, registros }), sugestao = sugestoes[vez % sugestoes.length];
  if (!sugestao) return null;
  const { acao } = sugestao, rotulo = ROTULO[acao.tipo];
  const seguir = () => {
    if (acao.tipo === 'pratica') { const pratica = praticaPorId(acao.id); if (pratica) aoPraticar(pratica); }
    else if (acao.tipo === 'modelo') { const modelo = modeloPorId(acao.id); if (modelo) aoUsar(modelo); }
    else if (acao.tipo === 'ritual') aoFazer(acao.id);
    else aoAbrir(acao.id);
  };
  return <section className="ds-moldura altar-agora" aria-labelledby="altar-agora">
    <h2 id="altar-agora" className="ds-titulo-ornado">Para agora</h2>
    <div aria-live="polite"><p className="liceu-nota">{sugestao.porque}</p><strong>{sugestao.titulo}</strong><p>{sugestao.resumo}</p></div>
    <div className="liceu-acoes liceu-acoes-centro">
      {acao.tipo === 'roda' ? <Link className="ds-botao" data-tipo="secundario" to={`/altar?roda=${acao.id}`}>{rotulo}</Link>
        : <button type="button" className="ds-botao" data-tipo="secundario" aria-label={`${rotulo}: ${sugestao.titulo}`} onClick={seguir}>{rotulo}</button>}
      {sugestoes.length > 1 && <button type="button" className="ds-elo" onClick={() => setVez(atual => atual + 1)}>Outra ideia</button>}
      <button type="button" className="ds-elo" onClick={() => { guardar(hoje); setFechado(hoje); }}>Hoje não</button>
    </div>
  </section>;
}
