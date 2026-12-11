import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CeuDeHoje } from '@/components/astrologia/CeuDeHoje';
import { MeuMapa } from '@/components/astrologia/MeuMapa';
import { Relacoes } from '@/components/astrologia/Relacoes';
import { Transitos } from '@/components/astrologia/Transitos';
import { useAstrologia } from '@/components/astrologia/useAstrologia';
import { AppLayout } from '@/components/layout';
import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { mapaPronto } from '@/lib/astrologia/nascimento';
import { APP_ROUTES } from '@/lib/app-routes';
import '@/styles/elemental-design-system.css';
import '@/components/astrologia/astrologia.css';

const rota = APP_ROUTES.find(r => r.id === 'astrolabio')!;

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
    <CapaDeAba capa="astrolabio" variante="difusa" titulo={rota.label} subtitulo="Seu mapa de nascimento e o céu de hoje" />
    <div className="elemental-system astro">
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
      <p className="astro-nota astro-rodape">A astrologia aqui é um convite à reflexão e não dá pontos. Procurando a análise da sua jornada? Ela agora se chama <Link to="/panorama">Panorama</Link>.</p>
    </div>
  </>;
}
