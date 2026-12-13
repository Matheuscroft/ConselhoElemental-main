import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { Mago } from '@/components/personagem/Mago';
import { ELEMENTS } from '@/constants';
import {
  ELEMENTOS_DO_MAGO, ESCOLHAS_INICIAIS, camadasDoMago, lerPersonagem, novoIdDoPersonagem, personagemDe, type Escolhas,
} from '@/lib/personagem/personagem';
import { useAppStore } from '@/stores/appStore';
import './criar-personagem.css';

function Opcoes<T extends string | boolean>({ rotulo, opcoes, valor, onEscolher }: {
  rotulo: string; opcoes: readonly (readonly [T, string])[]; valor: T; onEscolher: (v: T) => void;
}) {
  return (
    <fieldset className="cp-secao">
      <legend>{rotulo}</legend>
      <div className="cp-segmento" style={{ gridTemplateColumns: `repeat(${opcoes.length}, minmax(0, 1fr))` }}>
        {opcoes.map(([id, nome]) => (
          <label key={String(id)} data-element={ELEMENTOS_DO_MAGO.find((e) => e === id)}>
            <input type="radio" name={rotulo} checked={valor === id} onChange={() => onEscolher(id)} />
            <span>{nome}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * The character creator. It opens on the saved appearance when there is one, and finishing saves it on the profile
 * (`user.personagem`, the name in `user.name`). No XP, Prana or scoring. Leaving without finishing saves nothing.
 */
export default function CriarPersonagem() {
  const navigate = useNavigate();
  const salvo = useAppStore((s) => s.user?.personagem);
  const updateUser = useAppStore((s) => s.updateUser);
  const [escolhas, setEscolhas] = useState<Escolhas>(() => lerPersonagem(salvo) ?? ESCOLHAS_INICIAIS);
  const [nome, setNome] = useState(() => useAppStore.getState().user?.name ?? '');
  const set = <K extends keyof Escolhas>(campo: K, valor: Escolhas[K]) => setEscolhas((e) => ({ ...e, [campo]: valor }));

  const concluir = (evento: FormEvent) => {
    evento.preventDefault();
    if (!nome.trim()) return;
    updateUser({ name: nome.trim(), personagem: personagemDe(escolhas, new Date(), novoIdDoPersonagem()) });
    navigate('/santuario');
  };

  return (
    <main className="cp" data-element={escolhas.elemento}>
      <div className="cp-palco">
        <span className="cp-aura" aria-hidden="true" />
        <Mago key={camadasDoMago(escolhas)[0]} escolhas={escolhas} className="cp-mago" rotulo={`Seu mago de ${ELEMENTS[escolhas.elemento].name}`} />
        <button type="button" className="cp-sair" aria-label="Sair sem salvar" onClick={() => navigate('/santuario')}><X size={20} aria-hidden="true" /></button>
      </div>
      <form className="cp-folha" onSubmit={concluir}>
        <h1>{salvo ? 'O Espelho' : 'O Conselho te chama'}</h1>
        <Opcoes rotulo="Forma" opcoes={[['masculino', 'Mago'], ['feminino', 'Maga']]} valor={escolhas.forma} onEscolher={(v) => set('forma', v)} />
        <Opcoes rotulo="Elemento" opcoes={ELEMENTOS_DO_MAGO.map((id) => [id, ELEMENTS[id].name] as const)} valor={escolhas.elemento} onEscolher={(v) => set('elemento', v)} />
        <div className="cp-dupla">
          <Opcoes rotulo="Chapéu" opcoes={[[true, 'Com'], [false, 'Sem']]} valor={escolhas.chapeu} onEscolher={(v) => set('chapeu', v)} />
          {escolhas.forma === 'masculino' ? <Opcoes rotulo="Barba" opcoes={[[true, 'Com'], [false, 'Sem']]} valor={escolhas.barba} onEscolher={(v) => set('barba', v)} /> : null}
        </div>
        <label className="cp-campo">
          <span>Nome</span>
          <input value={nome} maxLength={40} autoComplete="off" enterKeyHint="done" required onChange={(e) => setNome(e.target.value)} />
        </label>
        <button type="submit" className="cp-dourado" disabled={!nome.trim()}>{salvo ? 'Guardar no Espelho' : 'Entrar no Santuário'}</button>
      </form>
    </main>
  );
}
