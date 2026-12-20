# Estilo do guia de campo

Aprovado por Fábio em 19/12/2026. A referência é o guia de campo de Hogwarts Legacy (capturas em `PRINT/intro-refs/design-system-hogwarts`, fora do repositório): página escura, latão fino, losangos nas pontas e listas como inventário. Vale para toda página de módulo e para todo formulário. As peças estão em `src/styles/elemental-blocos.css`; use-as em vez de criar variações dentro do módulo.

Decisão visual é de Fábio. Uma tela nova que não use estas peças, ou uma peça nova, passa por ele antes de publicar.

## A página de um módulo, de cima para baixo

```tsx
<nav className="ds-trilha" aria-label="Navegação do X">
  <Link className="ds-elo" to={areaHref(elemento, areaId)}><ArrowLeft size={16} aria-hidden="true" />Nome da área</Link>
  {/* opcional, à direita: o botão de ajustes */}
</nav>
<header className="ds-topo-guia">
  <h1>Nome mágico</h1>
  <p>Subtítulo funcional, uma frase.</p>
  <div className="ds-topo-acoes">{/* ações secundárias: Novo item, Novo curso */}</div>
</header>
<Abas ... />                 {/* ou TabsList className="ds-abas-guia" (Radix) */}
<section className="ds-moldura">
  <h2 className="ds-titulo-ornado">Seção</h2>
  ...
</section>
```

- **Volta.** Todo módulo volta para a página da área a que pertence (`areaHref`), e essa área mostra "Abrir <módulo>" nas subáreas dele (`pages/PilarArea.tsx`). Nunca para `/pilares` direto.
- **Topo.** Nome mágico com subtítulo funcional. Sem capa ou medalhão próprio do módulo acima do título.
- **Ações do topo.** Botões secundários (`ds-botao` sem `data-tipo="primario"`) com ícone. O primário fica para a ação principal dentro da seção.

## As peças

| Classe | O que é | Quando usar |
|---|---|---|
| `ds-trilha` | Linha de navegação: volta à esquerda, ajustes à direita. | Topo de toda página de módulo. |
| `ds-topo-guia` | `h1` centrado entre linhas com losango; `p` de até 36 caracteres por linha. | Topo de toda página de módulo. |
| `ds-topo-acoes` | Linha centrada de ações secundárias. | Dentro do `ds-topo-guia`, ou logo abaixo dele. |
| `ds-abas-guia` / `abas-pagina` | Abas de índice: Cinzel em versalete, losango entre abas, ativa em dourado com sublinhado de latão. | Radix `TabsList` / componente `Abas`. |
| `ds-moldura` | Painel com borda de latão fina, linha dupla interna e losangos nos cantos de cima. | Cada seção da página. Não aninhar molduras. |
| `ds-titulo-ornado` | Título em Cinzel maiúsculo pequeno, entre linhas terminadas em losango. | `h2` de cada moldura. |
| `ds-slot` + `ds-slot-selo` | Casa de inventário quadrada (56 px) com selo redondo de latão. | Listas de coisas que se colecionam ou se escolhem: astros, tipos, recipientes. |
| `ds-campo` | Rótulo em Cinzel dourado sobre campo afundado, brilho dourado no foco. | Todo campo de formulário: `<label className="ds-campo"><span>Rótulo</span><input /></label>`. |
| `ds-folha` | Linha dupla de latão na janela (Sheet). | Toda janela que sobe de baixo. |
| `ds-convite` + `ds-convite-medalhao` | Vazio sem caixa: medalhão de 64 px com anel de latão, frase curta e um botão primário. | Todo estado vazio. Um por tela. |
| `ds-fichas` / `ds-fichas--linha` | Escolha em fichas: contêiner em grade de 2 colunas (3 com `data-colunas="3"`); cada botão, filho direto ou dentro de `li`, é quadrado de raio 12 px com fio de latão, ícone opcional em cima e rótulo pequeno que não quebra palavra. O escolhido leva linha dupla dourada e vem de `aria-pressed`, `aria-checked` ou `aria-selected`. | Escolher tipo, categoria ou elemento entre poucas opções curtas. A ficha também pode ser `label` com `input` nativo (radio ou checkbox) por cima, invisível: o escolhido vem de `:checked` e o foco, de `:focus-visible` do input. Em lista longa de rótulos curtos (dias, naturezas, opções), junte `ds-fichas--linha`: casas de 44 px em linha que quebra, ícone ao lado do texto. |

Seletor, campo de data, hora e mês já vêm no estilo (`seletor.css`): use `Seletor`, `CampoDeData` e `CampoDeMes`, nunca o controle nativo.

## O que não fazer

- Cartões arredondados de pedra (`material-pedra`, raios de 16 a 24 px) dentro de uma moldura. Dentro da moldura, os itens são linhas separadas por um fio, ou casas quadradas.
- Rótulos soltos em maiúsculo acima do conteúdo: o título da seção é o `ds-titulo-ornado`.
- `backdrop-filter` (a única exceção do app é a capa de aba), tamanhos de fonte fora de `--ds-text-*`, durações fora de `--ds-duration-*`. O `tests/design/blocos.test.mjs` barra isso nos blocos.

## Exceções aprovadas

As peças de destaque de cada módulo continuam como são e não ganham moldura: a roda do Astrolábio, o relógio do Repouso, a flor da Maré, o copo da Hidratação, a torre de Idiomas, o vitral dos Chakras, a mesa do Oráculo, e nos Ciclos o cartão do ciclo, o carrossel dos dias, a Lua e a Estação. Chakras e Oráculo mantêm o próprio topo.

As abas principais (Ciclos, Encargos, Jornadas, Grandes Obras, Forja e Pilares) mantêm a capa de aba (`CapaDeAba`) como topo, no lugar do `ds-topo-guia`; o corpo abaixo dela segue o guia.
