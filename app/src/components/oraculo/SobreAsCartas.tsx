import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const CONJUNTO = 'https://commons.wikimedia.org/wiki/Category:Rider-Waite_tarot_deck_(Roses_%26_Lilies)';

/** De onde vem a arte (ADR-014): crédito de quem desenhou e de quem digitalizou. */
export function SobreAsCartas() {
  return <Dialog>
    <DialogTrigger asChild><button type="button" className="ds-elo orac-sobre">Sobre as cartas</button></DialogTrigger>
    <DialogContent className="elemental-system orac orac-ficha ds-glass-float">
      <DialogHeader>
        <DialogTitle className="orac-ficha-titulo">Sobre as cartas</DialogTitle>
        <DialogDescription>A arte é da edição de 1909.</DialogDescription>
      </DialogHeader>
      <p>As 78 cartas foram desenhadas por <strong>Pamela Colman Smith</strong> e publicadas em Londres em 1909, num projeto com Arthur Edward Waite. Os desenhos estão em domínio público.</p>
      <p>As imagens são do baralho da coleção de <strong>Saskia Jansen</strong>, digitalizado por ela e disponível no <a href={CONJUNTO} target="_blank" rel="noreferrer">Wikimedia Commons</a>. Aqui elas foram reduzidas e aparadas para caber na tela.</p>
      <p>O verso e os textos são do Domínio do Mago.</p>
    </DialogContent>
  </Dialog>;
}
