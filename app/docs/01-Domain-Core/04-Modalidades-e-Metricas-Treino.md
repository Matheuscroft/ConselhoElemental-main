# Modalidades e registro executado — M01 / 0.1.20

## Escopo e fontes

Implementação em 10/10/2026 no checkout principal, Astro Boy/Sol médio. Capturas 23.37.17/26: modalidade marcial com catálogo Yoga/Calistenia sem contexto. 23.37.38: preview com grande hero vazio e título duplicado. 23.37.52/58: ficha antiga com cores e organização diferentes do kit. 23.38.20: todas as séries abertas e controles de execução cobertos pelo rodapé. 23.38.43: recursos sem configuração e números potenciais pouco claros. 23.39.05: volume misturado e unidade kg inadequada para duração.

Base: documentação canônica de módulos/adapters, pontuação e ADR-002. Divergência preexistente: o módulo Workout pontua diretamente por ledger local/score, enquanto a documentação projeta integração por Action/ExecutionLog. Não criar outro motor nem reescrever o core neste lote. A distribuição elemental efetiva deste módulo é Terra; não inferir outro elemento pela modalidade.

Modalidades presentes em programas brasileiros, sem alegar ranking nacional: Taekwondo, Jiu-jitsu, Judô, Karatê, Boxe, Muay Thai, Capoeira. Fontes: [oficinas esportivas de Goiás](https://agencia.go.gov.br/projeto-construindo-campeoes-capacita-300-professores/), [debate do Ministério do Esporte](https://www.gov.br/esporte/pt-br/noticias-e-conteudos/esporte/ministerio-do-esporte-debate-papel-educacional-das-artes-marciais-durante-audiencia-na-camara). Esforço percebido é um relato subjetivo, conforme [CDC](https://www.cdc.gov/physical-activity-basics/measuring/); a fórmula de carga abaixo é convenção de acompanhamento do app, não cálculo de calorias ou diagnóstico.

## Base de atividade

21 registros nativos adicionados ao getter do catálogo, sem sobrescrever os 24 anteriores: corrida contínua/intervalada; crawl/peito/costas; pedalada externa/ergométrica; prática técnica e rounds para sete artes. São modelos para registro, não prescrição de técnica ou treino. Default de dez minutos é planejamento editável, não execução inferida. Estimativa planejada considera a duração de cada bloco + descanso; corrigido fallback fixo de 45s que mostrava 5 min mesmo com bloco de 10 min. Repetições sem tempo mantêm o fallback anterior.

Criação filtra categoria e arte; catálogo misto fica disponível apenas em Treino misto/Personalizado. Mudar modalidade com itens incompatíveis bloqueia salvar e orienta remover/trocar para misto, sem apagar escolhas silenciosamente. Registros legados incompatíveis não são migrados ou excluídos.

## Medidas, distribuição e recompensas

### F51 — execução Native por bloco e recompensa versionada (13/10/2026)

No fluxo Native integrado ao Core, cada série precisa registrar esforço percebido (RPE 1–10) e só séries concluídas/não puladas entram no cálculo. O Core mapeia RPE para esforço 1–5, usa ER/fator de carga por série e aplica seu multiplicador e teto a cada bloco. Tempo ativo e presença são contabilizados uma vez na sessão; repetições estimam 4 segundos cada, duração informada usa o tempo de bloco, descansos não contam. Os valores são convenção gamificada, não avaliação fisiológica. Um único ExecutionLog registra XP total, esforço ponderado e custo de Prana aplicado uma vez. Sessão sem blocos válidos rende zero e não debita Prana. Identificador: `core-native-workout-block-v1`; logs antigos e regras legadas permanecem intactos. O detalhamento normativo está em [Motor de Pontuação, seção 5.6](02-Motor-de-Pontuacao-e-Energia.md#56-execução-native-por-bloco--core-native-workout-block-v1) e [ADR-003](../04-ADRs/ADR-003-Recompensa-Native-Treino-Por-Bloco.md).

- Evidência de navegador 390px com perfil Puppeteer temporário: treino de Corrida, duas séries de 300s, RPE 2 e 9; as duas foram concluídas e o fluxo registrou +85,6 XP, 2 blocos, 10 minutos ativos, esforço ponderado 3/5, sem erros de página. O teste não usou nem alterou perfil persistido do usuário.
- A divisão em séries pode alterar o total porque cada série tem teto próprio; a UI não infere intensidade a partir de notas/texto. Distribuição por grupo muscular segue os percentuais do perfil como estimativa e não é medição anatômica.
- Testes Deno cobrem blocos concluídos/pulados, intensidades diferentes, caminhada leve, mistura, ausência de trabalho e RPE inválido. Build/lint e estado final do lote registrados na fila e continuidade.

- Cada bloco pode registrar tempo ativo real, esforço percebido 1–10, distância opcional (metros na natação, km convertidos para metros na corrida/ciclismo) e descrição. Native exige tempo >0 e esforço válido na UI e store; descrição não é interpretada automaticamente.
- `activityLoad = tempoAtivoSegundos / 60 × esforço`, em unidades arbitrárias (u.a.). Somente concluídos/não pulados entram. Intervalos e relógio da sessão são medidas separadas. Notas não aumentam pontos.
- Native não produz volume de carga externa nem recorde de 1RM. Perfis musculares editoriais aproximados variam por nado/arte. Usuário pode ajustar os 14 grupos no planejamento; soma precisa ser 100%, snapshot preservado na sessão. Isso distribui trabalho estimado, não mede ativação ou desenvolvimento muscular.
- Distribuição usa carga percebida quando há observações, excluindo séries sem essas observações. Sem elas, mantém o índice legado. Métodos não são somados num percentual global; faltam dados históricos para uma conversão física legítima.
- A base de recompensa soma carga percebida das séries observadas e volume legado das séries sem observações (somente legado, nunca Native sem esforço). Terra = floor(base/10), mínimo 1 se base >0; XP = round(Terra/2). Convenção de jogo, não comparação física entre modalidades. Recursos usam tempo ativo declarado nas novas observações; sessão sem observações mantém tempo do relógio e regra anterior. Native sem blocos concluídos gera zero custos/recompensas.
- Fórmula nova marcada `workout-activity-v2` no ledger/sessão; histórico existente não é recalculado. Finalizar/reaplicar usa a proteção idempotente existente. Terra efetiva, Fogo/Água/Ar zero neste módulo; mudar essa taxonomia exige integração coerente com áreas/ações canônicas, não uma associação automática ao esporte.
- Saúde usa carga percebida nos gráficos quando existem observações nessa semana; caso contrário, mostra índice de volume legado. Minutos de atividade usam tempo ativo declarado quando disponível, senão duração legada. Resumo mantém tempo do relógio e deixa sua diferença explícita. Gráfico de carga não mistura kg, repetições e minutos.

### Corpo trabalhado: músculos de cada exercício (ADR-021, 18/12/2026)

Substitui, para o perfil muscular, as regras de distribuição acima. A decisão e as tabelas com as fontes estão no [ADR-021](../04-ADRs/ADR-021-Corpo-Trabalhado-no-Treinos.md); o código fica em `src/lib/workout/pesos-musculares.ts` (tabela), `exercise-muscles.ts` (`perfilDoExercicio`) e `corpo-trabalhado.ts` (conta por período).

- **Série fracionada.** Cada músculo do exercício recebe o próprio peso: 1 quando é treinado diretamente, 0,5 quando de forma indireta. "Também participa" aparece no exercício e não soma. Nenhum músculo tira do outro; não há pizza que some 100%.
- **Três contas que não se somam.** Força (musculação, calistenia, lista "trabalha" da yoga): séries × peso, só as séries com esforço 7/10 ou mais; sem esforço informado vale o padrão do treino. Cardio e esportes: minutos ativos × peso, todos os minutos. Mobilidade e alongamento: minutos × peso pela lista "alonga" (principal 1, também 0,5). O Cadáver fica fora do mapa, como minutos de relaxamento. Treino misto ou criado pela pessoa: série por repetições conta como força, por tempo como cardio.
- **Grupos.** Além dos 17 de antes, deltoide anterior, lateral e posterior, peito superior e peito esternal, e flexores do quadril. Os ids antigos `chest` e `shoulders` continuam válidos e se repartem: peito inteiro no esternal e metade no superior; ombro inteiro no anterior e metade no lateral e no posterior.
- **De onde vem o perfil, nesta ordem:** o ajuste da pessoa no treino; no exercício do catálogo, a tabela atual (não a cópia guardada na sessão); no exercício criado pela pessoa, a cópia da sessão e depois o perfil dele; sem nada, a linha "sem perfil". Uma distribuição em percentuais (ajuste ou cópia) vira pesos assim: 25% ou mais vale 1, de 10% a 25% vale 0,5, abaixo disso "também participa".
- **Quem usa a mesma função:** a figura do exercício, o lembrete da Enfermaria (músculos de peso 1), o painel "Corpo trabalhado" na Saúde do Treinos e o "Perfil muscular estimado" de cada sessão. As barras do catálogo mostram os pesos como fatia do total.
- **Painel.** Semana ou mês de calendário, respeitando o início de semana. Quatro níveis relativos ao músculo mais trabalhado do período (nada, até 1/3, até 2/3, acima), em hachura horizontal de uma cor só. O período em andamento se compara com o mesmo trecho do anterior. "Última vez" olha até 90 dias. Só apresentação: não muda XP, Prana nem pontuação, e não há SQL.

## UI e limites

Preview/ativo/resumo usam composição mobile dark/Inter/violeta e largura tablet, sem hero vazio/aurora ou sidebar neste fluxo. Mapa e compartilhar não se sobrepõem. Ficha técnica tem header estável, instruções priorizadas, corpo rolável, benefícios/variações/perfil recolhíveis e targets de fechamento. Ativo mostra um bloco pendente por vez; concluídos compactos; tempo em minutos para atividades, detalhes de esforço/distância/notas. Rodapé compacto com reserva de espaço e rótulo Ocultar relógio, sem prometer pausa real.

Sem GPS/sensores/IA interpretando texto; registro manual. Sem medição clínica, calorias inventadas ou estimativa automática de intensidade. Ganho de Força permanece exclusivamente na regra existente de recordes; Native por duração não cria recorde fictício. Evolução de regras de elementos no core permanece separada da implementação física deste lote.

## Evidências

As evidências desse lote (10/10/2026: capturas, scripts de verificação e logs) ficaram fora do repositório, numa cópia local de Fábio.


## Fechamento verificado

Build 0.1.20 passou; lint 0 erros/quatro avisos preexistentes; git diff --check passou. Catálogos de quatro esportes sem Yoga/Calistenia indevidas; Taekwondo criado pela UI, ficha/preview/ativo/resumo e Saúde capturados em 360/390/768. Registro 10min × esforço6 =60u.a., Terra6, força0, um ledger após reaplicar. Reload preserva observações; Saúde recebe 10min e gráfico de carga. Testes adicionais: falta de esforço bloqueia Native; blocos pulados geram zero; esforço2/8 modifica previsão para2/8; perfil editado soma100% e persiste; 1.5/1,5km digitados pela UI convertem a1500m, carga40 com esforço4 e estimativa planejada11min. Campos decimais corrigidos após teste reproduzir distância5000m indevida. Fluxo Yoga legado retestado após mudança dos campos.

## Ampliação aditiva de calistenia (F38)
Catálogo passou de12 para21: Flexão Diamante, Mergulho nas Paralelas, Barra Fixa Supinada, Transição para Muscle-Up, Agachamento Búlgaro, Agachamento Pistol, Elevação Pélvica, Abdominal Canivete e Dragon Flag. Flexão Pike enviada já existia e não foi substituída. CalisteniaExercise aceita Avançado e defaults estruturados opcionais (measureMode/defaultSets/defaultReps/defaultDurationSeconds), prioritários sobre duration descritivo; conversor mapeia advanced corretamente. Dragon Flag padrão reps,4séries/5descidas; alternativa isométrica permanece descritiva, sem converter texto10–20s incorretamente. Cada perna permanece informação textual, sem dobrar ER automaticamente. Catálogos persistidos são ampliados por ID na entrada de conta/ensureNativeCatalog; valores/UUIDs existentes e treinos/históricos não são substituídos. getExerciseCatalog/byId também disponibilizam defaults ausentes. Dados continuam locais, sem migração Supabase.

## Tags musculares para exploração (F39)
Exercise recebe primaryMuscles/secondaryMuscles opcionais com MuscleGroupId. Catálogo Calistenia fornece21 perfis por ID em calistenia-muscles.ts; são etiquetas editoriais de exploração, independentes de muscleDistribution e ER/XP, sem alterar percentuais existentes. Referências gerais: https://www.acefitness.org/resources/everyone/exercise-library/ e bibliotecas NASM push-up/pike-push-up/pull-up. Classificação específica usa o foco descritivo do acervo e não representa medição de ativação. Campos ausentes são preenchidos em catálogos legado/nativo, preservando UUIDs e valores/customizações existentes. UI FitnessRoot oferece filtros OR por região (Peito/Costas/Ombros/Braços/Abdômen/Pernas); principais por padrão, opção incluir secundários, Todos limpa seleção e troca de modalidade reinicia filtros. Cards exibem ícone de região e nomes dos músculos principais. Outras modalidades sem tags mantêm foco e ícone existentes; não se inferem novos perfis a partir dos percentuais.
