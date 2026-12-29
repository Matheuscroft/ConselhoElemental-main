import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Mago } from '@/components/personagem/Mago';
import { ELEMENTS } from '@/constants';
import {
  ELEMENTOS_DO_MAGO, ESCOLHAS_INICIAIS, camadasDoMago, detalhesQueFicam, lerPersonagem, novoIdDoPersonagem, personagemDe, temBarba,
  type Escolhas, type Forma, type Linhagem,
} from '@/lib/personagem/personagem';
import { useAppStore } from '@/stores/appStore';
import '@/pages/criar-personagem.css';

const ETAPAS = [
  { id: 'linhagens', nome: 'Linhagens', quadro: 'corpo', sigilo: 'M7 3h10v18H7Z M12 8a2.2 2.2 0 1 1 0 4.4a2.2 2.2 0 1 1 0-4.4Z M9 18c0-4 6-4 6 0' },
  { id: 'adornos', nome: 'Adornos', quadro: 'busto', sigilo: 'M3 18c3 2 15 2 18 0 M6 17l5-12c1-2 4-2 5 0l-3 2 4 10 M8 13c3 1 6 1 8 0' },
  { id: 'juramento', nome: 'Juramento', quadro: 'corpo', sigilo: 'M12 3l8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6Z M12 8l1.3 2.7L16 12l-2.7 1.3L12 16l-1.3-2.7L8 12l2.7-1.3Z' },
] as const;

const FORMAS: readonly (readonly [Forma, string])[] = [['masculino', 'Mago'], ['feminino', 'Maga']];
/** The bust, the same window `Mago` uses; portraits are still images, no animation. */
const BUSTO = '257 40 350 467';

const nomeDa = (elemento: Linhagem) => (elemento === 'tempo' ? 'Tempo' : ELEMENTS[elemento].name);
const deDo = (elemento: Linhagem) => `${elemento === 'tempo' ? 'do' : 'de'} ${nomeDa(elemento)}`;

/** A framed portrait of one appearance: the cards of the lineages and of the adornments. */
function Cartao({ grupo, escolhas, marcado, nome, rotulo, onEscolher }: {
  grupo: string; escolhas: Escolhas; marcado: boolean; nome: string; rotulo: string; onEscolher: () => void;
}) {
  return (
    <label className="cp-cartao" data-element={escolhas.elemento}>
      <input type="radio" name={grupo} checked={marcado} onChange={onEscolher} aria-label={rotulo} />
      <svg viewBox={BUSTO} aria-hidden="true">
        {camadasDoMago(escolhas).map((url) => <image key={url} href={url} width={864} height={1152} />)}
      </svg>
      <span aria-hidden="true">{nome}</span>
    </label>
  );
}

/**
 * The creator drawn with images, for devices that cannot open the 3D one (`CriacaoEm3D`).
 * After the Hogwarts Legacy one: a stage with the mage, a gold title, a row of medallions,
 * framed portraits and a ribbon to finish. It opens on the saved appearance when there is one, and finishing saves it
 * on the profile (`user.personagem`, the name in `user.name`). No XP, Prana or scoring. Leaving saves nothing.
 */
export function CriacaoPorImagem() {
  const navigate = useNavigate();
  const salvo = useAppStore((s) => s.user?.personagem);
  const updateUser = useAppStore((s) => s.updateUser);
  const [escolhas, setEscolhas] = useState<Escolhas>(() => {
    const { forma, elemento, chapeu, barba } = lerPersonagem(salvo) ?? ESCOLHAS_INICIAIS;
    return { forma, elemento, chapeu, barba };
  });
  const [nome, setNome] = useState(() => useAppStore.getState().user?.name ?? '');
  // A first mage is called by letter; whoever already has one goes straight to the Mirror.
  const [etapa, setEtapa] = useState(() => (lerPersonagem(salvo) ? 0 : -1));
  const set = <K extends keyof Escolhas>(campo: K, valor: Escolhas[K]) => setEscolhas((e) => ({ ...e, [campo]: valor }));
  const carta = etapa < 0;
  const atual = ETAPAS[Math.max(0, etapa)];
  const proxima = ETAPAS[etapa + 1];

  const concluir = (evento: FormEvent) => {
    evento.preventDefault();
    if (!nome.trim() || proxima) return;
    updateUser({ name: nome.trim(), personagem: personagemDe(escolhas, new Date(), novoIdDoPersonagem(), detalhesQueFicam(salvo, escolhas)) });
    navigate('/santuario');
  };

  return (
    <main className="cp" data-element={escolhas.elemento} data-etapa={carta ? 'carta' : atual.id}>
      <div className="cp-palco">
        <span className="cp-aura" aria-hidden="true" />
        <span className="cp-poeira" aria-hidden="true" />
        <Mago key={`${camadasDoMago(escolhas).join()}-${atual.quadro}`} escolhas={escolhas} quadro={atual.quadro} giro="amplo" className="cp-mago" rotulo={`Seu mago ${deDo(escolhas.elemento)}`} />
        <span key={etapa} className="cp-veu" aria-hidden="true" />
        {!carta && <span className="cp-dica" aria-hidden="true">arraste para girar</span>}
        <button type="button" className="cp-sair" aria-label="Sair sem salvar" onClick={() => navigate('/santuario')}><X size={20} aria-hidden="true" /></button>
      </div>

      {carta ? (
        <section className="cp-carta" aria-labelledby="cp-titulo">
          <p className="cp-remetente">Uma carta do Conselho</p>
          <h1 id="cp-titulo">O Conselho te chama</h1>
          <p>Antes de entrar no Santuário, mostre quem você é: linhagem, adornos e nome. Tudo pode mudar depois, no Camarim.</p>
          <button type="button" className="cp-fita" onClick={() => setEtapa(0)}>Abrir o chamado</button>
        </section>
      ) : (
        <form className="cp-folha" onSubmit={concluir}>
          <h1 className="cp-titulo">{atual.nome}</h1>

          <nav className="cp-medalhoes" aria-label="Etapas da criação">
            <button type="button" className="cp-seta" aria-label="Etapa anterior" disabled={etapa === 0} onClick={() => setEtapa(etapa - 1)}><ChevronLeft size={18} aria-hidden="true" /></button>
            {ETAPAS.map((e, i) => (
              <button key={e.id} type="button" className="cp-medalhao" aria-label={e.nome} aria-current={i === etapa ? 'step' : undefined} onClick={() => setEtapa(i)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={e.sigilo} /></svg>
              </button>
            ))}
            <button type="button" className="cp-seta" aria-label="Próxima etapa" disabled={!proxima} onClick={() => setEtapa(etapa + 1)}><ChevronRight size={18} aria-hidden="true" /></button>
          </nav>

          <div key={atual.id} className="cp-conteudo">
            {atual.id === 'linhagens' && FORMAS.map(([forma, nomeDaForma]) => (
              <fieldset key={forma} className="cp-secao">
                <legend>{forma === 'masculino' ? 'Magos' : 'Magas'}</legend>
                <div className="cp-grade" data-colunas="5">
                  {ELEMENTOS_DO_MAGO.map((elemento) => (
                    <Cartao key={elemento} grupo="linhagem" nome={nomeDa(elemento)} rotulo={`${nomeDaForma} ${deDo(elemento)}`}
                      escolhas={{ ...escolhas, forma, elemento }} marcado={escolhas.forma === forma && escolhas.elemento === elemento}
                      onEscolher={() => setEscolhas((e) => ({ ...e, forma, elemento }))} />
                  ))}
                </div>
              </fieldset>
            ))}

            {atual.id === 'adornos' && <div className="cp-par">
              <fieldset className="cp-secao">
                <legend>Chapéu</legend>
                <div className="cp-grade">
                  {([true, false] as const).map((chapeu) => (
                    <Cartao key={String(chapeu)} grupo="chapeu" nome={chapeu ? 'Com' : 'Sem'} rotulo={chapeu ? 'Com chapéu' : 'Sem chapéu'}
                      escolhas={{ ...escolhas, chapeu }} marcado={escolhas.chapeu === chapeu} onEscolher={() => set('chapeu', chapeu)} />
                  ))}
                </div>
              </fieldset>
              {temBarba(escolhas) && <fieldset className="cp-secao">
                <legend>Barba</legend>
                <div className="cp-grade">
                  {([true, false] as const).map((barba) => (
                    <Cartao key={String(barba)} grupo="barba" nome={barba ? 'Com' : 'Sem'} rotulo={barba ? 'Com barba' : 'Sem barba'}
                      escolhas={{ ...escolhas, barba }} marcado={escolhas.barba === barba} onEscolher={() => set('barba', barba)} />
                  ))}
                </div>
              </fieldset>}
            </div>}

            {atual.id === 'juramento' && <>
              <fieldset className="cp-secao">
                <legend>Dê nome ao seu mago</legend>
                <input className="cp-nome" aria-label="Nome" aria-describedby={nome.trim() ? undefined : 'cp-aviso'} value={nome} maxLength={40} autoComplete="off" enterKeyHint="done" placeholder="Nome" onChange={(e) => setNome(e.target.value)} />
                {!nome.trim() && <p id="cp-aviso" className="cp-aviso">Dê um nome ao seu mago para continuar.</p>}
              </fieldset>
              <p className="cp-resumo">{escolhas.forma === 'feminino' ? 'Maga' : 'Mago'} {deDo(escolhas.elemento)}. Tudo pode mudar depois, no Camarim.</p>
            </>}
          </div>

          {proxima
            ? <button key="proximo" type="button" className="cp-proximo" onClick={() => setEtapa(etapa + 1)}>Próximo · {proxima.nome}</button>
            : <button key="fita" type="submit" className="cp-fita" disabled={!nome.trim()}>{salvo ? 'Guardar no Camarim' : 'Entrar no Santuário'}</button>}
        </form>
      )}
    </main>
  );
}
