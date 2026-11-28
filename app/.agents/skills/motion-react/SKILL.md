---
name: motion-react
description: Boas práticas de animação para React e CSS (quando usar CSS ou framer-motion, springs, AnimatePresence, layout, movimento reduzido, desempenho por propriedade). Use ao escrever ou revisar animação em componentes React/CSS do app. Material do Motion AI Kit (Matt Perry, MIT), só a parte de boas práticas, sem servidores MCP.
---

# Motion para React e CSS (adaptado ao projeto)

Origem: https://github.com/motiondivision/ai-kit (`plugins/motion/skills/motion/best-practices`), licença MIT declarada em `packages/motion-ai/package.json`. Copiado sem o servidor MCP hospedado e sem os recursos pagos (Motion+).

## Regras do projeto (valem sobre os arquivos desta pasta)

1. **O app usa `framer-motion` (^12), e é ele que fica.** Onde os arquivos dizem "nunca importe de `framer-motion`" ou "use `motion/react`", **ignore**: não migre nem instale o pacote `motion` sem o Fábio pedir. A API é a mesma.
2. **Durações e curvas vêm dos cinco batimentos** do app (`src/styles/elemental-motion.css` e `src/components/motion/motion.ts`): press 120, feedback 160, reveal 240, settle 420, conjure 720 ms. Os números de exemplo destes arquivos são só ilustração.
3. **Não use** servidores MCP (`mcp.motion.dev`), `motion-plus`, nem `npx motion-ai`.
4. Desempenho primeiro: `transform`, `opacity`, `clip-path` e `filter` leve; nada de animar `width`, `height`, `top`, `left` em loop. Preferir CSS para estados simples e framer-motion para gestos, saída do DOM (`AnimatePresence`) e layout.
5. `prefers-reduced-motion` sempre respeitado (o app já tem `useMotionPreference`).

## Onde ler
- `best-practices/index.md`: regras universais (propriedades, velocidade de execução, `will-change`, design, acessibilidade).
- `best-practices/css-or-motion.md`: quando usar CSS ou framer-motion. **Leia primeiro.**
- `best-practices/react.md`: padrões de React (MotionValues, `useTransform`, `AnimatePresence`, layout).
- `best-practices/motion.md`: JS puro (raro neste app).

Para auditoria de movimento no app, use também `../improve-animations/SKILL.md`; para princípios e emoção, `../motion-design/SKILL.md`.
