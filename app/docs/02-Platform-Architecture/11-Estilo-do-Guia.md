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
| `ds-abas-guia` / `abas-pagina` | Abas de índice: Cinzel em versalete, losango entre abas, ativa em dourado com sublinhado de latão. | Radix `TabsList` / componente `Abas`. Entre páginas irmãs (Lua e Estações), `nav.abas-pagina` com `NavLink`: a ativa vem de `aria-current`. |
| `ds-moldura` | Painel com borda de latão fina, linha dupla interna e losangos nos cantos de cima. | Cada seção da página. Não aninhar molduras. |
| `ds-titulo-ornado` | Título em Cinzel maiúsculo pequeno, entre linhas terminadas em losango. | `h2` de cada moldura. |
| `ds-slot` + `ds-slot-selo` | Casa de inventário quadrada (56 px) com selo redondo de latão. | Listas de coisas que se colecionam ou se escolhem: astros, tipos, recipientes. |
| `ds-campo` | Rótulo em Cinzel dourado sobre campo afundado, brilho dourado no foco. | Todo campo de formulário: `<label className="ds-campo"><span>Rótulo</span><input /></label>`. |
| `ds-folha` | Linha dupla de latão na janela: o fio de dentro é a borda, o de fora é sombra, e o que rola para no fio. O módulo não redesenha a moldura. | Toda janela que sobe de baixo ou abre no meio. Em tela nova, use o componente `Folha` (`components/ui/Folha`): já vem presa ao pé, acima do teclado, com título, descrição e corpo. |
| `ds-convite` + `ds-convite-medalhao` | Vazio sem caixa: medalhão de 64 px com anel de latão, frase curta e um botão primário. | Todo estado vazio. Um por tela. |
| `ds-fichas` / `ds-fichas--linha` | Escolha em fichas: contêiner em grade de 2 colunas (3 com `data-colunas="3"`); cada botão, filho direto ou dentro de `li`, é quadrado de raio 12 px com fio de latão, ícone opcional em cima e rótulo pequeno que não quebra palavra. O escolhido acende com o céu do botão, com linha dupla dourada, e vem de `aria-pressed`, `aria-checked` ou `aria-selected`. | Escolher tipo, categoria ou elemento entre poucas opções curtas. A ficha também pode ser `label` com `input` nativo (radio ou checkbox) por cima, invisível: o escolhido vem de `:checked` e o foco, de `:focus-visible` do input. Em lista longa de rótulos curtos (dias, naturezas, opções), junte `ds-fichas--linha`: casas de 44 px em linha que quebra, ícone ao lado do texto. |
| `ds-pe-fixo` | Prende o botão da página logo acima do menu, com um véu que esconde o que passa por trás. | Formulário longo que é uma página, não uma folha. |
| `ds-gesto` | "‹ arraste para girar ›": chega depois da cena e some no primeiro toque. | Cena que se arrasta. Use `DicaDeGesto` com `useDicaDeGesto(nome)`: aparece uma vez por abertura do app e não é lida em voz alta, porque o controle deslizante já diz o que faz. |
| `LuaMini`, `JoiaMini` | A Lua na fase certa, para o hemisfério certo, e a joia da estação na cor do elemento. O tamanho vem de `--lm-lado` e `--jm-lado`. | Sempre que uma fase ou uma estação aparece em botão, linha ou selo. Nunca emoji nem ícone genérico. |

Seletor, campo de data, hora e mês já vêm no estilo (`seletor.css`): use `Seletor`, `CampoDeData` e `CampoDeMes`, nunca o controle nativo.

## Os botões

Decididos por Fábio em 24/12/2026 e harmonizados em 29/12/2026: tinta da noite no lugar do azul vivo, luz mais baixa e três vozes. **Acesa** é a ação principal; **vidro** são as outras ações; **palavra em ouro** (`ds-elo`, 14 px) leva a algum lugar. A receita é uma só, em `src/styles/botao-ceu.css` e `src/styles/botao-fita.css`: a página diz qual é o botão e onde ele fica, nunca como ele se parece. O `tests/design/botao.test.mjs` barra quem pintar por cima.

| Botão | Como se escreve | Quando usar |
|---|---|---|
| **Janela do céu** | `ds-botao` com `data-tipo="primario"` | A ação principal, uma por tela. |
| Janela em vidro | `data-tipo="secundario"`, ou sem tipo | As outras ações. Vidro escuro com fio fino, sem losangos: pega o tom do cartão onde está. Com `aria-pressed` ou `aria-checked`, o fio acende: serve para ligar e desligar. |
| Janela em brasa | `data-tipo="perigo"` | Só a resposta que apaga de verdade, dentro da pergunta. |
| Fantasma | `data-tipo="fantasma"` | A saída: "Cancelar", "Voltar" um passo, "Agora não", "Ir para hoje". Também o pedido de apagar dentro de um formulário ou de uma ficha, com a lixeira (`Trash2`, 16 px). |
| **Fita do Conselho** | `data-tipo="primario" data-forma="fita"`, com `data-curta` em espaço pequeno | Só quando se abre um caminho novo (ciclo, encargo, jornada, personagem) ou se festeja (nível, relíquia, conclusão). As pontas pedem 9 px livres de cada lado e 17 px embaixo. |
| Redondo | `data-forma="roda"` | Só a pausa dos cronômetros. |

- **A luz do horizonte** é a do elemento: o da peça (`data-element` no botão ou em volta) ou, sem ele, o do módulo aberto (`src/lib/horizonte.ts`, o mesmo do mapa de páginas). Treinos é a exceção: acende em fogo, e cada modalidade traz o elemento dela. As telas gerais, como Santuário, Ciclos e Encargos, ficam na luz de vela da casa; o Oráculo e o Cassino têm luz própria. O que se escolhe segue a mesma luz.
- **Tamanhos.** 50 px por padrão. `data-curto` dá 44 px e letra pequena, e já vale sozinho em linhas, pés de cartão e topo; `data-alto` dá 60 px, para o meio do treino; `data-longo` é para a palavra comprida num par; `data-icone` é só o desenho, em 44 × 44 px, sempre com `aria-label`. O resto se ajusta pelas variáveis `--botao-…` descritas no alto da folha.
- **Trabalhando.** `data-ocupado` faz o sol atravessar o horizonte até terminar.
- **De segurar.** `ds-botao-brasa` é a camada que enche o botão e acompanha os cantos recortados.
- **Ordem.** No pé de uma folha, a saída à esquerda e a ação à direita (`ds-folha-pe`). Num formulário dentro da página, a ação vem primeiro. Com três ou mais, a principal ocupa a linha inteira e as outras ficam centradas embaixo.
- **Peso.** Uma janela acesa por tela. Com a lista vazia, ela mora dentro do convite ("Nova arte", "Cadastrar planta") e não se repete fora dele; com conteúdo, "Adicionar" passa a pedra. Numa lista do que há para fazer, só o próximo acende: nos Elixires, a próxima dose. O envio de um formulário pequeno no meio da página também é pedra.
- **Lugar.** Sozinho no fim de um quadro, o botão fica no meio (`liceu-acoes-centro`). Dois lado a lado têm a mesma altura; muitos do mesmo peso formam uma grade de duas colunas, nunca uma pirâmide.
- **Folha comprida.** O botão principal fica à vista enquanto a folha rola, e o erro aparece logo acima dele. Já vale sozinho para `ds-folha-pe` e para o formulário que termina num `ds-botao` principal, direto ou dentro de `liceu-acoes`. A folha com fundo próprio diz a cor em `--folha-fundo`.
- **"Ir para hoje".** Uma palavra só, em fantasma, e apenas quando a pessoa está longe de hoje. No período de agora, a mesma linha diz "Esta semana", "Este mês" ou "Este ano", com a mesma altura, para as setas não saírem de baixo do dedo (`components/temporal/VoltaAoAgora.tsx`).
- **Perguntas.** A janela é sempre a do app (`useConfirmar` ou `AlertDialog`), nunca a do navegador, e as duas respostas têm moldura. Para apagar: "Manter" em pedra e o verbo em brasa. Quando nada se perde: "Agora não" em pedra e a ação na janela do céu.
- **O elo dourado** (`ds-elo`) serve para navegar e para as ferramentas miúdas de uma lista. Não envia nem cancela.
- **"Ajustes",** à direita da trilha, é sempre o elo dourado (`ds-elo`) com ícone.
- **O escolhido** (ficha, dia, hora, segmento) acende com o mesmo céu: `color: #fff; border-color: var(--ds-escolha-fio); background: var(--ds-escolha)`. O canto é de 12 px (`--ds-raio-controle`) em todos os módulos; só muda no segmento, que acompanha a caixa em volta, e no que é redondo por desenho.
- **Cartão vazio.** O convite é a palavra em ouro "+ Começar", sempre embaixo à esquerda (`data-vazio` em `painel-santuario.css`). Nada de círculo tracejado com um mais dentro: parece botão e não é.
- **Ouro cheio não é botão:** é o selo do que já foi feito.

## Os instrumentos do céu

A Lua e as Estações são duas páginas irmãs com a mesma estrutura (`components/cycles/ceu`):

- **`PaginaDoCeu`** traz a trilha, o topo e a troca entre as duas. O `tests/design/estilo-guia.test.mjs` confere o guia nela.
- **`PalcoDoCeu`** traz a cena, a superfície do dedo e o controle deslizante preso ao Sol. No canto direito, o botão "Agora"; no esquerdo, o do jeito de ver: dia ou noite na ilha, a Lua de longe ou de perto. São duas dicas de gesto, e a segunda só aparece depois de feito o primeiro. Quem usa decide o que arrastar, tocar e teclar significam.
- **`CaminhoNoCeu`** desenha o arco do Sol ou da Lua na cidade em que a pessoa está, com a hora em que nasce e se põe. Dentro do arco cabe só um título curto; a frase fica abaixo do horizonte, para o astro nunca passar por cima das letras.
- **`useViagemNoTempo`** guarda o instante mostrado. A cena o segue quadro a quadro; o texto anda de passo em passo.
- **Material:** esmalte azul-marinho com aro de ouro (`aro-esmalte.ts`), o mesmo do interruptor de hemisfério.

A ordem é sempre a mesma: a cena, o nome, a leitura do dia e, depois, o que a pessoa escreve. O céu começa atrás do cabeçalho, vai de ponta a ponta, sem moldura, e some no pé para virar a página. Se é dia ou noite, quem diz é a hora de verdade na cidade em que a pessoa está. Sem WebGL, um desenho simples ocupa o mesmo lugar com os mesmos gestos; com movimento reduzido, a cena fica parada e só muda quando a data muda.

## O que não fazer

- Cartões arredondados de pedra (`material-pedra`, raios de 16 a 24 px) dentro de uma moldura. Dentro da moldura, os itens são linhas separadas por um fio, ou casas quadradas.
- Rótulos soltos em maiúsculo acima do conteúdo: o título da seção é o `ds-titulo-ornado`.
- `backdrop-filter` (a única exceção do app é a capa de aba), tamanhos de fonte fora de `--ds-text-*`, durações fora de `--ds-duration-*`. O `tests/design/blocos.test.mjs` barra isso nos blocos.
- Brilho com conta de porcentagem no tamanho do gradiente (`radial-gradient(58% min(100%, 48px) …)`): o Safari aceita, o Chrome recusa e apaga o fundo inteiro. Ponha a conta no `background-size`.
- Regra para tela larga. O app é uma coluna de telefone em qualquer aparelho (480 px no computador, 600 px no tablet), e o `scripts/postcss-so-mobile.mjs` descarta `min-width` acima de 480 px. Confira em 320, 375, 480 e 600 px, e ponha a regra da tela estreita depois da regra geral, senão ela perde.

## Exceções aprovadas

Dois lugares ficam com os botões que já tinham, porque Fábio gosta deles como são (25/12/2026), e só recebem polimento: a fita vermelha que fecha a criação de personagem (`cp-fita`, em `pages/criar-personagem.css`), a que mais lembra Hogwarts Legacy, e os botões da Maré (`src/styles/botao-mare.css`), que ao soltar abrem dois anéis na cor da maré, como uma gota na água.

As peças de destaque de cada módulo continuam como são e não ganham moldura: a roda do Astrolábio, o relógio do Repouso, a flor da Maré, o copo da Hidratação, a torre de Idiomas, o vitral dos Chakras, a mesa do Oráculo, a Lua e a ilha das Estações nas páginas delas, e nos Ciclos o cartão do ciclo, o carrossel dos dias, a Lua e a Estação. Chakras e Oráculo mantêm o próprio topo.

As abas principais (Ciclos, Encargos, Jornadas, Grandes Obras, Forja e Pilares) mantêm a capa de aba (`CapaDeAba`) como topo, no lugar do `ds-topo-guia`; o corpo abaixo dela segue o guia.
