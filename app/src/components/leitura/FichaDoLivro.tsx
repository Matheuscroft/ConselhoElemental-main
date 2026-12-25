import { BookOpen, PencilLine, RotateCcw, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { tempoDeAudio } from '@/lib/leitura/extras';
import { GENEROS, emPercentual, type EstadoDoLivro, type Livro } from '@/lib/leitura/livros';
import { BotaoParaDoar } from '@/components/listas/BotaoParaDoar';
import { Aprendizados } from './Aprendizados';
import { Capa } from './Capa';
import { CitacoesEEmprestimo } from './CitacoesEEmprestimo';
import { andamentoDoLivro } from './Estante';

export const ESTADOS: readonly { id: EstadoDoLivro; nome: string }[] = [
  { id: 'lendo', nome: 'Lendo' }, { id: 'quero-ler', nome: 'Quero ler' }, { id: 'lido', nome: 'Lido' }, { id: 'abandonado', nome: 'Abandonado' },
];

interface Props {
  livro: Livro | null;
  daVez: boolean;
  nomeDaAreaSecundaria?: string;
  aoFechar: () => void;
  aoMudarEstado: (livro: Livro, estado: EstadoDoLivro) => void;
  aoColocarNosCiclos: (livro: Livro) => void;
  aoReler: (livro: Livro) => void;
  aoEditar: (livro: Livro) => void;
  aoRemover: (livro: Livro) => void;
}

/** A ficha de um livro da estante: o que se sabe dele e tudo o que se pode fazer com ele. */
export function FichaDoLivro({ livro, daVez, nomeDaAreaSecundaria, aoFechar, aoMudarEstado, aoColocarNosCiclos, aoReler, aoEditar, aoRemover }: Props) {
  const andamento = livro ? andamentoDoLivro(livro) : 0;
  const terminado = !!livro && livro.paginaAtual >= livro.paginas;
  return <Dialog open={!!livro} onOpenChange={aberto => { if (!aberto) aoFechar(); }}>
    <DialogContent className="elemental-system biblioteca biblioteca-janela biblioteca-ficha ds-folha">
      {livro && <>
        <DialogHeader className="ficha-topo">
          <Capa capa={livro.capa} titulo={livro.titulo} autor={livro.autores[0]} />
          <div>
            <DialogTitle className="break-words">{livro.titulo}</DialogTitle>
            <DialogDescription>{livro.autores.length ? livro.autores.join(', ') : 'Autor não informado'}</DialogDescription>
            <small>{GENEROS.find(genero => genero.id === livro.genero)?.nome}</small>
          </div>
        </DialogHeader>

        <div className="vez-andamento">
          <progress aria-label={`Progresso de ${livro.titulo}`} max={livro.paginas} value={livro.estado === 'lido' ? livro.paginas : livro.paginaAtual} />
          <span>{livro.estado === 'lido' ? `${livro.paginas} páginas lidas` : emPercentual(livro) ? `${andamento}% de ${livro.paginas} páginas` : `Página ${livro.paginaAtual} de ${livro.paginas}`}</span>
        </div>

        <fieldset className="ficha-estados">
          <legend>Estado</legend>
          <div role="group" aria-label={`Estado de ${livro.titulo}`} className="ds-fichas ds-fichas--linha">
            {ESTADOS.map(estado => <button key={estado.id} type="button" aria-pressed={livro.estado === estado.id} onClick={() => aoMudarEstado(livro, estado.id)}>{estado.nome}</button>)}
          </div>
        </fieldset>

        {(tempoDeAudio(livro) || livro.emprestimo || nomeDaAreaSecundaria) && <ul className="ficha-notas">
          {tempoDeAudio(livro) && <li>{tempoDeAudio(livro)}</li>}
          {livro.emprestimo && <li>Emprestado para {livro.emprestimo.quem}</li>}
          {nomeDaAreaSecundaria && <li>Também em {nomeDaAreaSecundaria}</li>}
        </ul>}

        <div className="ficha-acoes">
          {!daVez && !terminado && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoColocarNosCiclos(livro)}><BookOpen size={16} aria-hidden="true" />Colocar nos Ciclos</button>}
          {terminado && <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoReler(livro)}><RotateCcw size={16} aria-hidden="true" />Reler</button>}
          <div className="biblioteca-acoes">
            <button type="button" className="ds-elo" onClick={() => aoEditar(livro)}><PencilLine size={16} aria-hidden="true" />Editar</button>
            <button type="button" className="ds-elo" onClick={() => aoRemover(livro)}><Trash2 size={16} aria-hidden="true" />Remover</button>
            {/* E-book e audiolivro não se entregam. */}
            {!emPercentual(livro) && <BotaoParaDoar className="ds-elo" nome={livro.titulo} origem={{ modulo: 'biblioteca', id: livro.id }} />}
          </div>
        </div>

        <Aprendizados key={livro.id} livro={livro} />
        <CitacoesEEmprestimo livro={livro} />
      </>}
    </DialogContent>
  </Dialog>;
}
