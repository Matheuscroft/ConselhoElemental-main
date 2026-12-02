> **Conta pessoal —0.1.144:** [conexão integral e revisão do cadastro existente](docs/plans/FECHAMENTO-F6-N10-CONTA-CONECTADA.md). A importação no celular foi confirmada pelo usuário. Configuração Vercel corrigida e beta de progresso owner-bound ativado; cadastro externo ainda depende de SMTP.

> **Testes no celular — 0.1.132:** [ambiente fixo e transferência guiada](docs/plans/TRANSFERENCIA-GUIADA-P04-0.1.132.md). Conta/sincronização ficam para a etapa seguinte; dados pessoais não são enviados pelo deploy.

> **Lote local 0.1.130:** [biblioteca direta de Treinos e plano de evolução](docs/plans/EVOLUCAO-T06-BIBLIOTECA-0.1.130.md). Main permanece na publicação 0.1.129.

<p align="center">

> **Repasse 0.1.129 / main:** [XP/elementos coloridos, superfícies de Treinos e próximos lotes backend](docs/plans/XP-ELEMENTOS-PUBLICACAO-0.1.129.md). Conta/F6 e associação pessoal continuam pendentes, gates fechados.

  <img src="docs/assets/Mago_app.jpeg" width="250" alt="Logo Domínio do Mago - Elemental Arcane UI">
</p>

# 🔮 Domínio do Mago - Elemental Arcane UI

![React](https://img.shields.io/badge/React-19.2-blue?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?style=for-the-badge&logo=typescript)
![Vite](https://img.shields.io/badge/Vite-7.2-purple?style=for-the-badge&logo=vite)
![Zustand](https://img.shields.io/badge/Zustand-State_Management-brown?style=for-the-badge)
![Supabase](https://img.shields.io/badge/Supabase-Backend-green?style=for-the-badge&logo=supabase)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-Glassmorphism-cyan?style=for-the-badge&logo=tailwind-css)
![Three.js](https://img.shields.io/badge/React_Three_Fiber-3D-black?style=for-the-badge&logo=three.js)

O **Domínio do Mago** é uma aplicação de produtividade gamificada (RPG) estruturada numa arquitetura mobile-first. Transforma a gestão de hábitos, rotinas e projetos numa experiência imersiva de evolução mágica e elemental.

## 🏛 Arquitetura Técnica

O projeto utiliza uma stack moderna focada em performance e imersão visual:
*   **Core:** React 19 + TypeScript empacotado via Vite.
*   **State Management:** Zustand para gestão global previsível (Stamina, XP, Prana, Hábitos).
*   **Backend & Auth:** Supabase (PostgreSQL + GoTrue) com sincronização na nuvem.
*   **Engine 3D:** React Three Fiber (R3F) e Drei para renderização procedural do Avatar (Mago) e proteção contra `WebGL Context Lost`.
*   **Design System:** Tailwind CSS com Design Tokens customizados de Glassmorphism Premium (Elemental Arcane UI) e Radix UI (Shadcn) para componentes acessíveis.
*   **Animações:** CSS, SVGs e transições de interface com suporte a movimento reduzido.

## 🗺 Funcionalidades Atuais (Core)

*   **Santuário (Hub):** Dashboard principal no formato HUD de RPG, com métricas vitais (HP, Stamina, Prana) e balanceamento elemental.
*   **Rituais & Hábitos:** Sistema de tracking diário com cálculo de streaks, multiplicadores de XP e recompensas baseadas na assiduidade.
*   **Cassino Arcano (Fase 5):** Roleta de atividades SVG funcional movida a *Stamina* real. O usuário aposta energia para sortear seu destino, tarefas e jackpots de XP.
*   **Domínios & Pilares:** Mapeamento de evolução pessoal (Yoga, Calistenia, Astrolábio, Temporal).
*   **Sistema Temporal:** Gestão de calendários, ciclos, meses e jornadas a longo prazo.
*   **Avatar 3D Dinâmico:** Modelo WebGL que reage aos atributos (Prana) do utilizador no hub principal.

## 🎨 Roadmap de UI/UX (Foco Atual)

A aplicação está a atravessar uma refatoração total para a "Elemental Arcane UI".
- [x] Transição de layout Desktop pesado para App Shell Mobile-First (`MobileBottomNav`).
- [x] Implementação de Design Tokens e Glassmorphism (`.glass-card`) contextual.
- [x] Criação da UI e mecânica do Cassino Arcano.
- [ ] **Fix:** Correção de Props no Radix UI Select nos formulários de invocação (Tratamento de *empty strings*).
- [ ] **Fix & Polimento 3D:** Estabilização do ciclo de vida do Avatar 3D (`useGLTF`) nas rotas do R3F, garantindo transições de abas sem ecrã preto.
- [ ] **Acessibilidade:** Suporte total a teclado e Screen Readers nos modais e menus de navegação inferior.

## 🚀 Como Executar Localmente

1. Clone o repositório:
```bash
git clone https://github.com/Matheuscroft/ConselhoElemental-main.git
cd ConselhoElemental-main/app
```

2. Instale as dependências:
```bash
npm ci
```

3. Inicie o servidor de desenvolvimento:
```bash
npm run dev
```

### Conta pessoal e ambiente de testes

No projeto `conselho-elemental-testes`, URL/chave publicável e flags são Configs de build na Vercel (produção/preview). O cliente de conta pessoal é isolado: mantenha `VITE_ENABLE_SUPABASE_AUTH=false` e `VITE_FORCE_BOOTSTRAP_CLOUD_SYNC=false` para não iniciar o escritor parcial legado. `/?progresso=conta` e o botão Minha conta conduzem cadastro/login e conexão explícita. Não copiar tokens ou progresso para variáveis públicas.

Não executar todas as migrações ou o init antigo em banco já existente. Compatibilidade140 está instalada; candidatos136–139 são históricos locais, não migrações remotas a repetir. Consulte o pacoteF6-N10 para SMTP, aceite real e rollback não destrutivo.

### Referência do Auth legado (implementação anterior)

As instruções abaixo descrevem o caminho anterior. Não são o roteiro de ativação do beta integral com o progresso importado.



1. Copie `.env.example` para `.env`:
```bash
cp .env.example .env
```
2. Configure `VITE_ENABLE_SUPABASE_AUTH=true` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. Execute o SQL de migração em `supabase/migrations/20260319_init_auth_and_user_data.sql`.

## Astro Boy e colaboração

Veja [boas-vindas de Matheus/Fábio](docs/ASTRO-BOY-BOAS-VINDAS.md). `npm run astro:setup -- --name Matheus --role backend` configura apenas esta máquina. Abra a raiz do Git na IDE para carregar as instruções de entrada. Estado e próximos passos em [CONTINUIDADE](docs/CONTINUIDADE.md).
