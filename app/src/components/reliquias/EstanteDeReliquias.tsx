import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { useChegadaGrimorio } from '@/components/grimorio/useChegadaGrimorio';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { dateOfKey, localDateKey } from '@/lib/domain/day-close';
import { diasAtivos, ofensivaAte } from '@/lib/ofensiva/dia';
import { bausAbertos, estante, fraseDoBau, type ItemDaEstante, type Reliquia } from '@/lib/ofensiva/reliquias';
import { useAppStore } from '@/stores/appStore';
import { imagemDaReliquia, Nicho } from './Nicho';
import type { Vitrine } from './vitrine-cena';

const COLUNAS = [['fogo', 'Fogo'], ['agua', 'Água'], ['ar', 'Ar'], ['terra', 'Terra']] as const;
const NOMES = Object.fromEntries(COLUNAS) as Record<ItemDaEstante['reliquia']['elemento'], string>;
const porExtenso = (chave: string) => dateOfKey(chave).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

/** The relics of the ofensiva, in a cabinet of twelve niches. It only reads: the relics come from the history. */
export function EstanteDeReliquias({ now }: { now: Date }) {
  const habits = useAppStore((s) => s.habits), tasks = useAppStore((s) => s.tasks), actions = useAppStore((s) => s.actions);
  const hoje = localDateKey(now);
  const { itens, frase } = useMemo(() => {
    const dias = diasAtivos({ habits, tasks });
    const d = dateOfKey(hoje), ontem = localDateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12));
    return { itens: estante(bausAbertos({ habits, tasks, actions })), frase: fraseDoBau(ofensivaAte(dias, hoje), ofensivaAte(dias, ontem)) };
  }, [habits, tasks, actions, hoje]);
  const [aberta, setAberta] = useState<ItemDaEstante | null>(null);
  // The sheet keeps what it was showing while it closes.
  const [vista, setVista] = useState<ItemDaEstante | null>(null);
  const secao = useRef<HTMLElement>(null), gatilho = useRef<HTMLButtonElement | null>(null);
  const chegou = useChegadaGrimorio(secao, 'reliquias');
  const tem = itens.filter((i) => i.vezes > 0).length;

  return (
    <section ref={secao} id="grimoire-reliquias" tabIndex={-1} className="rq-estante ds-moldura" data-chegou={chegou || undefined} aria-labelledby="grimoire-reliquias-titulo">
      <h2 id="grimoire-reliquias-titulo" className="ds-titulo-ornado">Relíquias</h2>
      <p className="ds-nota"><span className="ds-contagem rq-contagem">{tem} de {itens.length}</span> A cada sete dias seguidos, o baú da Ofensiva traz uma. {frase}</p>
      <div className="rq-armario">
        {COLUNAS.map(([elemento, nome], coluna) => (
          <div key={elemento} className="rq-coluna" data-element={elemento}>
            <h3><ArcaneIcon name={elemento} size={16} /><span>{nome}</span></h3>
            <ul>
              {itens.filter((i) => i.reliquia.elemento === elemento).map((item, linha) => (
                <li key={item.reliquia.id} style={{ '--i': linha * 2 + coluna } as CSSProperties}>
                  <button type="button" onClick={(e) => { gatilho.current = e.currentTarget; setVista(item); setAberta(item); }}
                    aria-label={item.vezes ? `${item.reliquia.nome}, relíquia de ${nome}` : `Lugar vazio de uma relíquia de ${nome}`}>
                    <Nicho item={item} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <Dialog open={aberta !== null} onOpenChange={(abrir) => { if (!abrir) setAberta(null); }}>
        <DialogContent className="grimoire-dialog rq-folha ds-folha" showCloseButton={false} aria-labelledby="rq-titulo" aria-describedby="rq-descricao" onCloseAutoFocus={(e) => { e.preventDefault(); gatilho.current?.focus(); }}>
          {vista && <FolhaDaReliquia item={vista} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function FolhaDaReliquia({ item: { reliquia, vezes, desde } }: { item: ItemDaEstante }) {
  const elemento = NOMES[reliquia.elemento];
  return (
    <>
      <DialogClose className="grimoire-dialog-close" aria-label="Fechar"><ArcaneIcon name="fechar" size={20} /></DialogClose>
      <ReliquiaViva reliquia={reliquia} tem={vezes > 0} />
      <DialogHeader>
        <span className="rq-kicker" data-element={reliquia.elemento}>Relíquia de {elemento}</span>
        <DialogTitle id="rq-titulo">{vezes ? reliquia.nome : 'Ainda não encontrada'}</DialogTitle>
        <DialogDescription id="rq-descricao">
          {vezes ? reliquia.frase : `Ela sai do baú quando ${elemento} é o elemento que você mais pratica nos seis dias antes de ele abrir.`}
        </DialogDescription>
      </DialogHeader>
      {desde && <p className="rq-data">{vezes > 1 ? `Saiu do baú ${vezes} vezes. A primeira, em ${porExtenso(desde)}.` : `Saiu do baú em ${porExtenso(desde)}.`}</p>}
    </>
  );
}

/** The relic up close. The picture is there at once; the live one takes its place, in the same pose, when it is ready. */
function ReliquiaViva({ reliquia, tem }: { reliquia: Reliquia; tem: boolean }) {
  const reduzido = useMotionPreference();
  const palco = useRef<HTMLDivElement>(null);
  const [viva, setViva] = useState(false);
  useEffect(() => {
    const no = palco.current;
    if (reduzido || !tem || !no) return;
    let montada = true, quadro = 0;
    let cena: Vitrine | null = null;
    const laco = (agora: number) => { cena?.desenhar(agora); quadro = requestAnimationFrame(laco); };
    const parar = () => { cancelAnimationFrame(quadro); quadro = 0; };
    const seguir = () => { if (document.hidden) parar(); else if (!quadro && cena) quadro = requestAnimationFrame(laco); };
    const desistir = () => { parar(); cena?.dispose(); cena = null; if (montada) setViva(false); };
    import('./vitrine-cena').then(({ criarVitrine }) => {
      if (!montada) return;
      const nova = criarVitrine(no, reliquia, desistir);
      return nova?.pronta.then(() => { if (!montada) { nova.dispose(); return; } cena = nova; setViva(true); seguir(); });
    }).catch(desistir);
    document.addEventListener('visibilitychange', seguir);
    return () => { montada = false; parar(); document.removeEventListener('visibilitychange', seguir); cena?.dispose(); cena = null; };
  }, [reduzido, reliquia, tem]);
  return (
    <div ref={palco} className="rq-viva" data-element={reliquia.elemento} data-tem={tem || undefined} data-viva={viva || undefined} aria-hidden="true">
      <img src={imagemDaReliquia(reliquia.id)} alt="" width={320} height={320} draggable={false} />
    </div>
  );
}
