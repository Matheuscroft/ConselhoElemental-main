import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CeuDeHoje } from '@/components/astrologia/CeuDeHoje';
import { MeuMapa } from '@/components/astrologia/MeuMapa';
import { Relacoes } from '@/components/astrologia/Relacoes';
import { Transitos } from '@/components/astrologia/Transitos';
import { useAstrologia } from '@/components/astrologia/useAstrologia';
import { areaHref } from '@/components/elemental/navigation';
import { AppLayout } from '@/components/layout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { mapaPronto } from '@/lib/astrologia/nascimento';
import '@/styles/elemental-design-system.css';
import '@/components/astrologia/astrologia.css';

export default function Astrolabio() {
  return <AppLayout><Workspace /></AppLayout>;
}

/** Astrologia (ADR-013): o mapa de nascimento, o céu de hoje, os trânsitos e as relações. Não dá pontos. */
function Workspace() {
  const { dados, nascimento } = useAstrologia();
  const [params, setParams] = useSearchParams();
  // Quem já tem o mapa chega nele; quem não tem, chega no céu, que não pede nada.
  const [inicial] = useState(() => mapaPronto(dados, nascimento) ? 'mapa' : 'ceu');
  const pedida = params.get('aba');
  const aba = pedida === 'mapa' || pedida === 'ceu' || pedida === 'transitos' || pedida === 'relacoes' ? pedida : inicial;

  return <>
    <div className="elemental-system astro">
      <nav aria-label="Navegação do Astrolábio"><Link className="ds-elo" to={areaHref('agua', 'area-espiritualidade')}><ArrowLeft size={16} aria-hidden="true" />Espiritualidade</Link></nav>
      <header className="astro-topo">
        <h1>Astrolábio</h1>
        <p>Seu mapa de nascimento e o céu de hoje.</p>
      </header>
      <div className="ds-filete" aria-hidden="true" />
      <Tabs value={aba} onValueChange={valor => setParams({ aba: valor }, { replace: true })}>
        <TabsList className="astro-abas" aria-label="Leituras do Astrolábio">
          <TabsTrigger value="mapa">Meu mapa</TabsTrigger>
          <TabsTrigger value="ceu">Céu de hoje</TabsTrigger>
          <TabsTrigger value="transitos">Trânsitos</TabsTrigger>
          <TabsTrigger value="relacoes">Relações</TabsTrigger>
        </TabsList>
        <TabsContent value="mapa"><MeuMapa /></TabsContent>
        <TabsContent value="ceu"><CeuDeHoje /></TabsContent>
        <TabsContent value="transitos"><Transitos onCadastrar={() => setParams({ aba: 'mapa' }, { replace: true })} /></TabsContent>
        <TabsContent value="relacoes"><Relacoes /></TabsContent>
      </Tabs>
      <p className="astro-nota astro-rodape">A astrologia aqui é um convite à reflexão e não dá pontos.</p>
    </div>
  </>;
}
