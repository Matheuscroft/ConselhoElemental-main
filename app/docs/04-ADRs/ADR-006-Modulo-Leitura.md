---
title: "ADR-006: Módulo de Leitura e áreas secundária e terciária nos ciclos"
date: "2026-12-08"
status: "Aceito — Matheus, 08/12/2026"
---

# ADR-006: Módulo de Leitura e áreas secundária e terciária nos ciclos

## Contexto

Matheus quer um módulo de leitura: cadastrar os livros que tem (páginas, gênero, autor, capa), escolher o livro da vez com uma meta, ler como ciclo (pelo checkbox ou cronometrando no Executar) e ganhar pontos de Ar, com o gênero levando parte dos pontos para outro elemento (um livro de magia também dá Água).

O capítulo [02-Motor-de-Pontuacao-e-Energia](../01-Domain-Core/02-Motor-de-Pontuacao-e-Energia.md) já prevê a divisão de um item entre até três áreas (seção 3), mas no código o ciclo tem uma área só (`Habit.areaId`) e a conclusão credita um elemento só (`HabitCompletion.xpElementId`). Por isso a divisão entra antes, para todos os ciclos (fase 0), e a leitura usa a peça pronta.

As regras abaixo foram discutidas com Matheus e aprovadas por ele em 08/12/2026. **XP e pontuação só mudam com nova aprovação dele.**

## Decisões de pontuação (aprovadas por Matheus, 08/12/2026)

### 1. Sessão de leitura

- A sessão é a conclusão do **ciclo do livro da vez**, como qualquer ciclo: uma conclusão por dia.
- **Base 5** (o padrão dos ciclos).
- **Régua de tempo dos Ciclos**, a que está no código (`getTimeMultiplier` e `calculateTaskScore` em `src/constants/index.ts`, via `calculateHabitExecutedScore` em `src/stores/app/helpers.ts`). A régua do Treino (capítulo 02, seção 2.2) é própria daquele módulo, que também conta repetição; **as duas ficam como estão**, por decisão de Matheus.
- Tempo da sessão pela regra de 07/12/2026: cronometrado quando há cronômetro naquele ciclo e data; sem cronômetro, o previsto (marcar = cumprido).
- **As páginas não entram nos pontos da sessão.** Pagar por página puniria o livro denso (a mesma hora em 10 páginas de filosofia valeria menos que em 60 de romance), contaria a quantidade duas vezes (tempo e páginas), e o checkbox conclui antes de a página ser informada (o registro da execução não é recalculado). As páginas pagam no bônus do livro (item 2).

Referência com base 5:

| Sessão do dia | Pontos |
|---|---|
| 10 min | 11 |
| 15–20 min | 15 |
| 30–40 min | 20 |
| 1 h | 24 |

Livro de 300 páginas: de 240 (30 páginas em 1 h por dia) a 450 pontos (10 páginas em 20 min por dia) só em sessões.

### 2. Bônus do livro (marcos)

- **1 ponto a cada 3 páginas lidas no app, sem teto.**
- "Lidas no app" = a página a que chegou menos a página em que o livro estava quando foi cadastrado (ou quando a releitura começou). Cadastrar um livro já lido não paga nada.
- **Pago em quatro marcos**, ao passar de 25%, 50%, 75% e 100% do total de páginas do livro. Cada marco paga `arredondar(páginas lidas no app até o marco ÷ 3) − o que já foi pago`, para o total fechar exato. Marco que já estava ultrapassado no cadastro não paga.
- **Ao chegar a um marco, o app mostra um aviso com o valor ganho** (por exemplo: "50% de *Nome do livro* · +25 pontos"), com a divisão por elemento quando houver gênero.
- É pago quando o "parei na página X" alcança o marco, não por clicar em "Lido".
- Abandonar o livro mantém os marcos já ganhos. Corrigir a página para trás de um marco remove aquele marco (como um desfazer, sem lançamento de estorno).
- **Releitura paga os marcos de novo.**
- **Audiolivro paga pela porcentagem ouvida** (Matheus, 08/12/2026): cadastrado com o total de páginas da edição impressa, a porcentagem vira página e a regra é a mesma.
- **O bônus não gera Faísca de Fogo**: a Faísca é da ação (a sessão concluída), não de bônus (Matheus, 08/12/2026).
- O bônus é um lançamento próprio, separado da sessão: não passa pelo multiplicador de tempo nem altera o ponto da sessão. É dividido entre as áreas do livro como a sessão (item 3).
- Se o total de páginas do livro for corrigido, os marcos futuros usam o total novo; os pagos ficam.

Referência, livro de 300 páginas lido do começo: 25 pontos por marco, 100 no total (cerca de 22% do que as sessões renderam a 10 páginas em 20 min por dia). Um marco vale o mesmo que o bônus de um elemento no Dia Impecável.

### 3. Gênero divide os pontos

- O livro tem a área principal **Leitura & Conteúdo › Livros** (Ar) e, opcionalmente, **uma área secundária**, que vem do gênero: **70% Leitura, 30% a área do gênero**, no mesmo total (sem somar pontos). A leitura usa só a secundária.
- O gênero sai de uma lista do app (os dados que vêm pelo ISBN são vagos demais para decidir elemento). O app sugere, a pessoa escolhe e pode trocar a área secundária.

| Gênero | Área secundária | Elemento |
|---|---|---|
| Ficção, fantasia, poesia, HQ, ciência, filosofia, história | nenhuma (100% Leitura) | Ar |
| Espiritualidade, magia, esoterismo | Espiritualidade | Água |
| Psicologia, autoconhecimento | Desenvolvimento pessoal | Água |
| Saúde, esporte, nutrição | Saúde Física / Nutrição | Terra |
| Finanças pessoais | Finanças | Terra |
| Negócios, carreira, liderança | Carreira / Liderança | Fogo |
| Arte, música, escrita | Arte & Expressão | Fogo |

### 4. Página e foco

- Ao fechar uma sessão, a pessoa informa **"parei na página X"** (não "li N páginas") e o **foco em 3 níveis**: Disperso, Ok, Imerso.
- Vale nos dois caminhos: no **Executar** (ao parar o cronômetro, antes de concluir) e no **checkbox do cartão** (conclui na hora com o previsto; a folha abre logo abaixo, pode ser pulada e preenchida depois tocando no registro do dia).
- **Página e foco nunca mudam os pontos da sessão.** A página só move o progresso e pode disparar um marco (item 2).

## Fase 0: áreas secundária e terciária em todos os ciclos

- O ciclo ganha área secundária e terciária opcionais, além da principal.
- O total da conclusão é dividido conforme o capítulo 02, seção 3: 1 área = 100%; 2 áreas = 70/30; 3 áreas = 60/25/15. A soma é sempre o total; o teto não cresce.
- A conclusão passa a registrar a parcela de cada área e elemento (hoje `xpElementId` é um só). Áreas do mesmo elemento somam no mesmo elemento.
- Conclusões antigas não são recalculadas.
- Editor do ciclo: escolher as áreas extras. Cartão: mostrar a divisão de forma discreta.
- Conferir se a sincronização por registro leva os campos novos no payload sem migração (a Botica não precisou) e testar com dois aparelhos, como nas outras fases.

## Módulo de Leitura

### Dados de um livro

ISBN, título, autores, editora, ano, total de páginas, formato (físico, e-book, audiolivro), gênero, área secundária, capa (link externo ou foto), estado (quero ler, lendo, lido, abandonado), página inicial da leitura atual e as leituras anteriores (releituras). O ciclo do livro da vez usa `sourceModule: 'modulo_leitura'` e `sourceRefId` com o id do livro, como Botica e Hidratação. A página e o foco ficam na conclusão do dia.

### Busca por ISBN

O ISBN é o código de barras da contracapa. Testado em 08/12/2026 com *1984* (Companhia das Letras, 9788535914849):

1. **BrasilAPI** `https://brasilapi.com.br/api/isbn/v1/{isbn}`: título, editora, ano, sinopse e 416 páginas. Os autores vieram junto com os tradutores e o gênero veio só como "Literatura"; sem capa nesse caso.
2. **Open Library** `https://covers.openlibrary.org/b/isbn/{isbn}-M.jpg?default=false`: tinha a capa (sem capa responde 404).
3. **Google Books**: sem chave respondeu 429 (cota anônima esgotada). Só com uma chave gratuita na Vercel; opcional. Preparado em 08/12/2026, desligado até a chave existir (usado só para a capa, antes da Open Library).

   Para ligar: (1) em `console.cloud.google.com`, criar um projeto; (2) em "APIs e serviços › Biblioteca", ativar a **Books API**; (3) em "Credenciais", criar uma **chave de API**; (4) restringir a chave: aplicativos do tipo **Sites**, com `https://conselho-elemental-main.vercel.app/*`, e API restrita à **Books API**; (5) na Vercel, em Settings › Environment Variables do projeto, criar `VITE_GOOGLE_BOOKS_KEY` (Production) com a chave; (6) publicar de novo (Redeploy). A chave vai dentro do app, visível a quem inspecionar: por isso as duas restrições.

A pessoa sempre confere o que veio (tirar tradutor, ajustar páginas) e escolhe o gênero. Sem resultado, cadastro manual. Não há política de segurança de conteúdo no site que bloqueie essas buscas.

### Fases

- **Fase 1 (módulo base):** rota própria `/biblioteca` (nome "Biblioteca" por enquanto, Matheus, 08/12/2026); estante com capas e estados; cadastro manual e por ISBN digitado; livro da vez; meta por páginas por dia ou por data de término (o app calcula as páginas por dia); dias de leitura pelo editor de agenda do Core; tempo previsto sugerido pelo ritmo do livro ("20 páginas ≈ 35 min no seu ritmo"), que a pessoa confirma; ciclo do livro; "parei na página" e foco nos dois caminhos; marcos com aviso do valor ganho; área secundária pelo gênero; cartão nos Ciclos; cartão no painel do Santuário (`CartaoId` novo em `src/lib/santuario/painel.ts`); e-book informado em % (convertido em página pelo total).
- **Fase 2:** leitura do código de barras pela câmera (BarcodeDetector no Chrome do Android; biblioteca de leitura no iPhone); foto da capa pelo celular (precisa de espaço no Supabase Storage: migração só depois de mostrar o SQL e receber o "sim" de Matheus); panorama de ritmo (páginas por hora comparadas às do próprio livro, com o foco ao lado) e previsão de término.
- **Fase 3:** citações por sessão; meta do ano (ex.: 24 livros); empréstimos ("emprestei para…"); audiolivro (acompanhar o tempo de áudio).

- **O que aprendi (23/12/2026, pedido de Matheus):** ao lado das citações, que são trechos do livro, a pessoa anota com as próprias palavras o que aprendeu ou pensou, com página (ou %) opcional. Escreve na ficha do livro ou no cartão do ciclo depois da sessão; corrige e apaga na ficha. Fica em `aprendizados`, dentro do livro: até 2.000 caracteres cada e 200 por livro, com aviso ao passar. **Não paga pontos** e não precisa de SQL. Dois aparelhos escrevendo ao mesmo tempo guardam os dois textos.

### Em aberto (decisão de Matheus quando chegar a hora)

- Se a pendência da Botica mudar a base dos ciclos de 5 para 1, rever a base da leitura junto.

## Consequências

- A divisão por áreas passa a valer para qualquer ciclo, não só para a leitura.
- A leitura não cria motor de pontuação próprio: sessão pelo motor dos Ciclos, bônus como lançamento à parte com regra fixa.
- O capítulo 02 registra a base da leitura e o bônus na seção 1.1 e a régua de tempo dos Ciclos na seção 2.2.
