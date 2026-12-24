---
title: "ADR-036: Meu diário"
date: "2026-12-24"
status: "Desenho nosso, construído na ausência de resposta de Matheus sobre ser módulo próprio; nome, lugar e pontos esperam a revisão dele"
---

# ADR-036: Meu diário

## Contexto

Item AJ.5 das pendências: escrita livre e um lugar que junte o que já se anota nos outros módulos. Em 23/12/2026 Matheus perguntou se já dava para anotar os aprendizados de leituras e cursos. Já dava, mas cada anotação ficava no seu módulo.

Dois cuidados de nome:

- O **Diário do Aprendiz**, no Grimório, é outra coisa: as missões de quem começa. Por isso o módulo se chama "Meu diário".
- Altar, Jardim, Oráculo e Astrolábio têm diários do próprio assunto. Eles continuam onde estão.

## Decisão

Uma página própria em `/diario`, em Água, ligada à subárea Journaling, que já existia em Desenvolvimento pessoal. A Maré registra como a pessoa está; o diário é para escrever.

- **Páginas:** texto livre, com título opcional e o dia. Guarda sozinha a cada pausa, ao sair da tela e quando o app vai para o fundo. Tem busca, perguntas para quem está sem ideia e "Neste dia", com as páginas da mesma data em outros anos.
- **Reunidos:** o que foi escrito em livros, cursos, sonhos, Maré, céu, tarô, Altar e sessões de saúde, por data, com busca e o caminho para abrir no lugar de origem.

## Regras

- **Só leitura nos Reunidos.** Nada é copiado: mudar ou apagar na origem vale na hora.
- **O íntimo começa desligado.** No início aparecem diário, livros e cursos. Sonhos, Maré, céu, tarô, Altar e sessões só aparecem se a pessoa ligar. A escolha fica no aparelho.
- **O que nunca entra:** as perguntas do tarô, as sombras do Altar e as notas de problemas de saúde.
- **Pontos:** nenhum. Quem quiser pontuar a escrita pode criar um ciclo, como já podia.
- **Sem interpretação:** o app não analisa, não resume e não manda o texto a nenhum serviço de fora.
- **Página vazia** não é guardada e não apaga o que havia. Para tirar uma página, há o Apagar.

## Como foi feito

Cada página é um item de `listasItens` sob `ID_DO_DIARIO`, com o campo `pagina`: segue a conta e a cópia de segurança, sem SQL. Regras em `src/lib/meu-diario/regras.ts`, ação em `src/stores/app/meu-diario.ts`, telas em `src/components/meu-diario/`. Testes em `tests/meu-diario/`.

## O que não ficou

- Senha ou bloqueio próprio do diário.
- Fotos nas páginas.
- Baixar tudo em texto.

## Em aberto (Matheus)

1. **Módulo próprio**, como está, ou parte da Maré ou do Grimório?
2. **Nome:** "Meu diário" ou um nome místico, como Livro das Horas?
3. **Pontos:** sem pontos, como está, ou um ciclo pronto de escrita?
