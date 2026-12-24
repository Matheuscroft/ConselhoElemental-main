import { HandHeart } from 'lucide-react';
import { toast } from 'sonner';
import { idDaDoacaoDe, separadoPara } from '@/lib/listas/doacoes';
import type { OrigemDaDoacao } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';

/** Num bem ou num livro: põe em "Para doar", nas Listas, ou tira. O que é continua no lugar até a entrega. */
export function BotaoParaDoar({ origem, nome, className }: { origem: OrigemDaDoacao; nome: string; className: string }) {
  const registros = useAppStore(state => state.listasItens), loja = useAppStore.getState, separado = !!separadoPara(registros, origem, {});
  const mudar = () => {
    try { if (separado) loja().tirarDaDoacao(idDaDoacaoDe(origem)); else loja().separarParaDoar(nome, origem); } catch (erro) { return void toast.error(erro instanceof Error ? erro.message : 'Não deu para separar.'); }
    toast(separado ? `${nome} saiu de “Para doar”` : `${nome} está em “Para doar”, nas Listas`);
  };
  return <button type="button" className={className} data-tipo="fantasma" onClick={mudar}><HandHeart size={16} aria-hidden="true" />{separado ? 'Não vou mais doar' : 'Separar para doar'}</button>;
}
