---
title: "ADR-011: Módulo Alimentação"
date: "2026-12-10"
status: "Aceito — decisões de Matheus em 10/12/2026; SQL da fase 1 aplicado no servidor em 10/12/2026"
---

# ADR-011: Módulo Alimentação

## Contexto

O app não registra o que a pessoa come. A área já existe: **Nutrição** (`area-nutricao`, Terra), com as subáreas Alimentação saudável (`sub-nutricao-alimentacao-saudavel`), Hidratação, Planejamento alimentar, Suplementação e Dietas específicas (`src/constants/areas-with-subareas.ts`).

Apps de nutrição costumam depender de uma base montada pela comunidade de usuários. Aqui isso não acontece: o app tem poucas contas, e cada uma teria de cadastrar o que come. Tirar foto do prato e deixar a IA estimar também não serve como base, porque o erro no tamanho da porção é grande. A saída combinada com Matheus é **usar todas as fontes boas que existem, em camadas**, e deixar o cadastro próprio rápido de fazer uma vez só.

O que o app já tem e serve aqui:

- **Medidas do corpo** no Treino (`BodyMeasurement` em `src/types/workout.ts`: `heightCm`, `weightKg`, `bodyFatPercent`, `muscleMassKg`, `waistCm` etc., com evolução em `src/lib/fitness/corpo-evolucao.ts`).
- **Data de nascimento** na conta, desde o Repouso (`user.repouso.nascimento`, ADR-010, decisão 14).
- **Peso da Hidratação** (`pesoKg` no perfil de `src/lib/hidratacao/meta.ts`), hoje separado das medidas do Treino.
- **IA** numa Edge Function com Gemini ([04-Integracao-LLM-e-Voz.md](../02-Platform-Architecture/04-Integracao-LLM-e-Voz.md)): a IA só chama funções fechadas, nunca escreve direto no banco.
- O padrão dos módulos anteriores: um ciclo comum (`HABIT` com `sourceModule`) é o único caminho dos pontos; o módulo funciona sem ele.

O capítulo [07-Principios-de-UX-e-Fluxos](../02-Platform-Architecture/07-Principios-de-UX-e-Fluxos.md) vale aqui: registro voluntário, o dono dos dados é o usuário, nada de diagnóstico, e nada de inferir calorias sem fonte de dados.

## Decisões de Matheus (10/12/2026)

1. **Paga por dia registrado.** O que conta é registrar o dia, não ficar dentro das calorias. Bater ou passar da meta de calorias não dá nem tira ponto (premiar a restrição incentivaria a comer menos que o necessário e a lançar números falsos).
2. **Fora da Harmonia do dia** (regra B, como a Hidratação, o Ofício e o Repouso).
3. **Todas as fontes de alimento**, em camadas (ver "Fontes"): tabela pública brasileira dentro do app, despensa pessoal cadastrada pelo rótulo, código de barras numa base aberta, foto do rótulo lida pela IA, receitas e lançamento rápido só com as calorias.
4. **Perfil corporal completo**: peso, altura, IMC e afins, com o objetivo da pessoa (perder gordura, manter, ganhar massa, ganhar peso etc.), para calcular as metas.
5. **Tela bonita**, no padrão visual dos outros módulos (versão noturna, vidro, cartões no Santuário e nos Ciclos).
6. **O dia registrado paga 10 de Terra.**
7. **Dia registrado**: cada refeição principal com lançamento ou "não comi", **e pelo menos um lançamento de alimento no dia**.
8. **Faísca de Fogo vale; marcos (semana e mês) não.**
9. O módulo se chama **Caldeirão** (rota `/caldeirao`).
10. **Limites de segurança** confirmados; com IMC abaixo de 18,5 somem "perder gordura" **e "recomposição"**.
11. **Menores de 18 anos, gestantes e lactantes** registram o dia e pontuam, **sem meta calculada** e sem faixa de IMC, com a sugestão de procurar um nutricionista.
12. **Medidas numa fonte só**: peso e altura nas medidas do corpo do Treino; a Hidratação passa a ler o peso dali.
13. **Percentuais do objetivo e proteína padrão** como na seção "Cálculo". Quando o limite do basal segura a meta (sedentário em "perder gordura": 1,2 × 0,8 = 0,96), a tela explica.

### Como as decisões entram no motor

Sem regra nova, como a Hidratação e o Repouso: um ciclo diário **"Sustento do dia"** (`sourceModule: 'modulo_alimentacao'`), em Nutrição › Alimentação saudável, que se conclui sozinho quando o dia fica **registrado** e paga a base do ciclo comum (10 de Terra), sem régua de tempo. O motor hoje dá marcos de semana e mês a todo ciclo (`src/lib/domain/ledger.ts`): a fase 1 precisa excluir este ciclo.

- **Dia registrado**: cada refeição principal que a pessoa escolheu como sua (por exemplo café da manhã, almoço e jantar) tem pelo menos um lançamento **ou** está marcada como "não comi", e o dia tem pelo menos um lançamento de alimento. Lanches são opcionais e não bloqueiam. "Não comi" é registro honesto (jejum, dia corrido) e conta.
- Apagar lançamentos até uma refeição principal ficar vazia desfaz a conclusão e tira os pontos; completar conclui.
- Lançar um dia passado (até 7 dias atrás) paga pelas regras comuns dos ciclos, como no Repouso.
- Nenhum caminho conclui o ciclo sem o dia registrado: a conclusão do Core confere os lançamentos.
- O módulo funciona sem o ciclo, mas sem o ciclo não há pontos.

## Desenho

### Fontes de alimento

A busca é uma só e procura em todas as fontes ao mesmo tempo, com um selo de onde veio cada resultado. A ordem: recentes e favoritos, despensa pessoal, receitas, tabela pública.

1. **Tabela pública brasileira (TACO).** A Tabela Brasileira de Composição de Alimentos (NEPA/Unicamp) tem cerca de 600 alimentos in natura e preparações básicas (arroz, feijão, frango, ovo, banana, pão francês). Entra no app como arquivo estático carregado sob demanda, sem servidor. Cobre a comida de verdade, a mais difícil de cadastrar. Conferir os termos de uso e citar a fonte na tela. A TBCA (USP) é a alternativa ou o complemento, se a TACO faltar.
2. **Despensa pessoal.** Produtos de embalagem que a pessoa cadastra **uma vez** pelo rótulo e depois só reusa.
   - O rótulo brasileiro traz sempre a coluna "por 100 g" ou "por 100 ml" (RDC 429/2020 e IN 75/2020 da Anvisa). O app guarda tudo **por 100 g (ou 100 ml)**, mais a porção da embalagem (ex.: 30 g = 1 fatia) e unidades caseiras opcionais.
   - Campos obrigatórios: nome e kcal. Campos principais: carboidratos, proteínas, gorduras totais, fibra, sódio. Opcionais: açúcares totais e adicionados, gorduras saturadas e trans, marca, código de barras.
   - O formulário imita a tabela nutricional do rótulo, para que a pessoa copie linha por linha sem pensar.
   - Validação simples: avisar (sem bloquear) quando kcal ficar muito longe de 4·carbo + 4·proteína + 9·gordura.
3. **Código de barras → Open Food Facts.** Base aberta (licença ODbL), consulta pública por código, sem chave. Se o produto estiver lá, os campos vêm preenchidos para a pessoa conferir com o rótulo antes de salvar na despensa. Só o código de barras sai do aparelho. Leitura pela câmera: `BarcodeDetector` onde houver (Chrome no Android) e uma biblioteca de leitura no Safari do iPhone, que não tem a API.
4. **Foto do rótulo → IA.** A pessoa fotografa a tabela nutricional; a Edge Function pede ao Gemini os valores **lidos** (texto impresso, não estimativa) e devolve o formulário preenchido para conferência. Nada é salvo sem o "Salvar" da pessoa. A foto não é guardada.
5. **Receitas.** Pratos montados com ingredientes de qualquer fonte, com o rendimento em gramas (pesar a panela pronta) ou em porções. O app calcula por 100 g e por porção. Ex.: a marmita da semana, a vitamina de sempre.
6. **Lançamento rápido.** Só kcal (e proteína, se souber), com um nome opcional. Para restaurante, festa ou quando não dá para saber. Não entra na despensa.

**Foto do prato com IA estimando tudo: fora**, pelo menos até a fase 3. Na fase 3, a versão útil é **descrever** ("2 ovos, 1 pão francês e café com leite"), por texto ou voz: a IA casa cada item com a despensa e a TACO e mostra a lista para a pessoa confirmar as quantidades.

### Registro do dia

- **Refeições**: café da manhã, almoço, lanche, jantar e ceia por padrão; a pessoa renomeia, tira, acrescenta e escolhe quais são principais (contam para o dia registrado).
- **Quantidade** em gramas ou ml, em porções da embalagem ou em unidades caseiras (1 ovo, 1 fatia, 1 colher de sopa). Sugerir a balança de cozinha na primeira vez, sem insistir.
- **Menos atrito**: repetir uma refeição de outro dia, refeições salvas ("meu café de sempre"), favoritos e recentes, e copiar o dia de ontem.
- Cada lançamento guarda os **valores calculados no momento** (kcal e macros), para que editar o alimento depois não reescreva o passado. Corrigir o passado é uma ação explícita.

### Perfil corporal e metas

**Medidas: uma fonte só.** Peso, altura, % de gordura e massa muscular vêm das medidas do corpo do Treino. Se não houver medida, o módulo pede e grava lá. A Hidratação passa a ler o peso dali também.

Pedido no primeiro uso (com "pular" em cada item, menos peso e altura para quem quer meta calculada):

- **Peso** e **altura** → **IMC** = peso / altura², com a faixa da OMS (abaixo de 18,5; 18,5 a 24,9; 25 a 29,9; 30 ou mais) e a ressalva, na tela, de que o IMC não separa músculo de gordura.
- **Idade**, pela data de nascimento. Atenção: `user.repouso.nascimento` só existe para quem usou o Repouso e sai com o "apagar tudo" de lá; a fonte no aparelho é `getBirthDatePreference()`. O Caldeirão guarda a própria cópia em `user.alimentacao`.
- **Sexo para a fórmula** (masculino, feminino ou "prefiro não informar", que usa a média dos dois).
- **% de gordura** (opcional): quando existe, mostrar também massa magra e usar a fórmula de Katch-McArdle.
- **Cintura** (opcional): relação cintura/altura, informativa.
- **Nível de atividade**: sedentário (×1,2), leve (×1,375), moderado (×1,55), intenso (×1,725), muito intenso (×1,9), com descrição curta de cada um.
- **Objetivo**: perder gordura, manter, recomposição (perder gordura e ganhar massa ao mesmo tempo), ganhar massa, ganhar peso.

**Cálculo** (proposta, números de nutrição, não de pontuação):

- **Gasto basal** (Mifflin-St Jeor): 10·peso + 6,25·altura − 5·idade, +5 no masculino, −161 no feminino, −78 sem informar. Com % de gordura, Katch-McArdle: 370 + 21,6·massa magra.
- **Gasto do dia** = basal × fator de atividade.
- **Meta de kcal** pelo objetivo: perder gordura −20%; recomposição −10%; manter 0; ganhar massa +10%; ganhar peso +15%. A pessoa ajusta.
- **Proteína** em g/kg, com padrão pelo objetivo (perder gordura 2,0; recomposição 2,0; manter 1,4; ganhar massa 1,8; ganhar peso 1,6), ajustável de 0,8 a 2,5.
- **Gordura**: 25% das kcal por padrão, nunca abaixo de 0,6 g/kg. **Carboidrato**: o que sobra.
- **Fibra**: 14 g a cada 1000 kcal. **Sódio**: até 2000 mg (OMS), só como referência.
- A tela mostra a conta inteira, passo a passo, como a meta da Hidratação.
- A meta de cada dia fica gravada no dia, para que mudar o peso ou o objetivo não reescreva o passado.

**Limites de segurança** (no espírito da decisão 8 do Repouso: "não normalizar o insuficiente"):

- A meta de kcal **nunca fica abaixo do gasto basal**, mesmo ajustada à mão.
- Com **IMC abaixo de 18,5**, "perder gordura" e "recomposição" não aparecem como opção.
- **Menores de 18 anos, gestantes e lactantes**: sem meta calculada e sem faixa de IMC.
- O app **não pune nem pinta de vermelho** o dia que passou da meta; mostra o número, sem julgamento.
- Muitos dias seguidos muito abaixo do basal mostram, só nesta tela, uma sugestão discreta de conversar com um profissional (nutricionista ou médico), como na Maré e no Repouso. Nunca notificação.
- Texto fixo na tela: o app organiza o que a pessoa registra e calcula estimativas; não é dieta nem orientação de nutricionista.

### Tela do módulo

Rota própria (`/caldeirao`), aberta pela subárea Alimentação saudável nos Pilares e pelo cartão do ciclo.

- **Topo**: anel de calorias do dia (consumido e meta) com três barras finas de proteína, carboidrato e gordura. Tocar abre o detalhe (fibra, sódio, açúcares).
- **Faixa de dias**, a mesma dos Ciclos, com um ponto nos dias registrados.
- **Refeições** em cartões, cada uma com o total e os itens; "+" abre a busca já na refeição certa. "Não comi" no menu do cartão.
- **Busca** em folha de baixo (sheet), com abas ou selos por fonte, o leitor de código de barras e a câmera do rótulo ao lado do campo.
- **Folha de quantidade**: gramas, porção ou unidade, com os macros mudando ao vivo.
- **Despensa e receitas**: lista própria, com editar, favoritar e arquivar.
- **Corpo e metas**: medidas, IMC, objetivo, a conta da meta e a evolução do peso (o gráfico do Treino).
- **Semana**: kcal e proteína por dia contra a meta, média da semana. Mês na fase 3.
- Visual: versão noturna com vidro, como a Hidratação e o Repouso. Fábio refina.

### Santuário e Ciclos

- Cartão `alimentacao` no painel: 1×1 o anel do dia e um toque para lançar; 2×1 anel e macros; 2×2 também as refeições do dia.
- Cartão nos Ciclos: as refeições principais com marca de feita, e o botão "Lançar". O checkbox abre o registro, porque só os lançamentos decidem se o dia está registrado (como no Repouso).
- Botões "Colocar nos Ciclos" e "Tirar dos Ciclos" no topo da tela.

### Dados

- **Tabela própria por registro** no esquema `progress_sync`, como `sleep_entries` (lista em `src/lib/sync/records.ts`), para os lançamentos: `id`, dia local, refeição, origem do alimento (`taco` | `despensa` | `receita` | `rapido`), id do alimento (nulo no rápido), nome no momento, quantidade e unidade, gramas, kcal e macros calculados, nota. O SQL é mostrado a Matheus antes de ser aplicado.
- **Despensa e receitas**: provavelmente outra tabela por registro (podem passar de centenas de itens, o que pesa na linha do perfil). Decidir ao escrever a fase 1.
- **Perfil, metas e refeições configuradas** em `user.alimentacao`, como `user.repouso`.
- A TACO é arquivo estático do app, não vai para o servidor.
- **Complemento do IBGE (decidido por Matheus em 11/12/2026)**: `public/dados/ibge.json` traz 1.293 itens das Tabelas de Composição Nutricional dos Alimentos Consumidos no Brasil (POF 2008-2009, tabelas 1, 3 e 5), extraídos do PDF oficial (biblioteca.ibge.gov.br, liv50002). Fora: linhas copiadas da TACO e nomes iguais; preparos de mesmo valor viram um item; sódio = intrínseco + de adição; "-" vale zero, exceto em rótulos e alimentos regionais (não analisado). A TBCA ficou de fora (exige licença); a publicação do IBGE não declara licença de reuso: citar a fonte e confirmar antes de qualquer uso comercial.
- Dado sensível (saúde, pela LGPD): apagar tudo, exportar em CSV ou JSON só por ação da pessoa, nada de peso, alimento ou nota em notificação, URL ou log.

### Cruzamentos futuros (fase 3, com 3 dias mínimos de cada lado e a ressalva de coincidência)

- Treino: proteína nos dias de treino e no dia seguinte.
- Repouso: kcal e horário da última refeição contra a noite.
- Maré: humor e alimentação.
- Hidratação: bebidas com caloria (leite, suco, matcha) aparecem na Alimentação sem contar duas vezes. Definir quem é o dono do lançamento.
- Botica: suplemento com valor nutricional (whey, por exemplo) lançado na Botica pode virar lançamento aqui.
- Evolução do peso contra a média de kcal das semanas.

## Em casa: o que tem validade (Matheus, 22/12/2026; publicado em 23/12/2026)

Matheus quer saber o que está para vencer. A despensa continua sendo o catálogo de rótulos; "Em casa" é uma parte nova do Caldeirão, com o que a pessoa tem agora. Não é um inventário da cozinha: entra só o que ela quiser acompanhar.

- **Entrada:** pela compra ("Terminei as compras" nas Listas, [ADR-028](ADR-028-Modulo-Listas.md), mostra os alimentos trazidos e oferece pôr a validade) ou direto no Caldeirão. Tudo opcional: o que ficar sem validade não entra.
- **Registro:** nome, validade, quantidade opcional e simples ("2 caixas") e, se houver, o alimento da despensa. Duas compras do mesmo produto são dois registros, cada um com a sua validade.
- **Validade:** "3 dias", "1 semana", "1 mês" ou a data da embalagem, sempre informada pela pessoa. O código de barras não traz a validade.
- **Ordem:** vencidos, esta semana (hoje e os seis dias seguintes) e depois.
- **"Abri":** pede um prazo novo, e vale o que vencer primeiro, o prazo ou a data da embalagem. De "2 caixas", abre uma: ela vira um registro próprio e a outra segue com a data dela. Peso e volume ("2 kg") não se dividem assim.
- **"Usei"** e **"Joguei fora":** tiram da lista; com embalagens contadas, dá para tirar uma de cada vez. O último toque pode ser desfeito. "Usei" oferece pôr de novo no mercado. "Joguei fora" não tem cobrança nem conta de desperdício.
- **Lançar uma refeição não desconta nada** do que está em casa.
- O app mostra a data e **não diz se o alimento ainda pode ser comido**.
- **Tela (Fábio, 23/12/2026):** seção própria, com um guarda-comida em que cada alimento fica no dia em que vence. Quando ele entra numa receita da pessoa, a tela lembra qual é; o que passou da data nunca vira sugestão. A prateleira de cima mostra hoje e os sete dias seguintes, para "1 semana" cair nela; as faixas do recado e do "Para vencer" continuam com hoje e os seis dias seguintes. No alto do Caldeirão, um aviso diz o que vence primeiro e leva até o armário. No que passou da data, "Usei" e "Joguei fora" têm o mesmo peso.
- **Pontos:** nada paga. Sem regra nova.
- **Recado** ([ADR-023](ADR-023-Recados-do-Santuario.md)): um só, agrupado, "3 alimentos vencem esta semana". Remédios e cosméticos ficam com os recados dos módulos deles, para não avisar duas vezes. O recado não diz quais são os alimentos.
- **Dados:** um registro por embalagem no campo `alimentosEmCasa`, guardado na tabela nova `progress_sync.pantry_stock` (`20270102120000_sync_em_casa.sql`), com as mesmas colunas e proteções das outras tabelas da sincronização. Tabela própria porque a despensa (`pantry_foods`) é catálogo e não aceita tipo. "Apagar tudo do Caldeirão" leva junto.

Entra na fase 2 das Listas, depois da base delas.

## Fases

1. **Base**: perfil corporal e metas (com os limites de segurança), TACO, despensa manual pelo rótulo, lançamento rápido, registro por refeição com recentes, favoritos e repetir, ciclo do dia registrado, tela, cartões no Santuário e nos Ciclos, tabela no servidor, testes.
2. **Cadastro rápido**: receitas com rendimento, código de barras com Open Food Facts, foto do rótulo com o Gemini, refeições salvas.
3. **Conveniência e padrões**: descrever a refeição por texto ou voz, mês, cruzamentos, exportar, importação do Samsung Health (alimentação e peso, aproveitando o leitor de ZIP do Repouso, fase 2).
4. **Depois, com o Prana (D.5)**: alimentação no Prana, regra de Matheus.

## Em aberto

- ~~SQL das tabelas da fase 1~~: mostrado a Matheus, aprovado e aplicado em 10/12/2026 (`sync_alimentacao`).
- ~~Nome do ciclo~~: "Sustento do dia" (Matheus, 16/12/2026); substitui o provisório "Diário da mesa".
- **IA (fase 2)**: função própria `caldeirao-ler` (Gemini, API Interactions, `store: false`), com consentimento na tela a cada envio. No plano gratuito o Google pode usar o que é enviado; a escolha do plano é de Matheus. **Desligada em 10/12/2026**: a tela avisa que a função vem depois. **Matheus, 14/12/2026: a IA será implementada futuramente; até lá, funcionalidade futura.**
- **Botica → Caldeirão (decidido por Matheus em 11/12/2026)**: um suplemento pode ser ligado a um alimento, receita ou refeição salva. Ao marcar a dose, o app pergunta ("Lançar", "Foi diferente", "Só marcar"); nada entra sozinho. Desmarcar ou pular apaga o que a dose lançou. O estoque continua sendo só o do item da Botica. Sem regra de pontos nova.
- **Hidratação**: quem é o dono do lançamento de uma bebida com caloria.
- **Samsung Health**: o leitor depende de um export real (o do Repouso também não foi feito ainda).
- Horário da última refeição não é guardado (só o do lançamento); o cruzamento com o sono usa a ceia.
