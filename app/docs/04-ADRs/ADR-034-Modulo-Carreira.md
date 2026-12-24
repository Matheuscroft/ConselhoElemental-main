---
title: "ADR-034: Módulo Carreira"
date: "2026-12-24"
status: "Pedido por Matheus em 24/12/2026 (\"seguir pra carreira\"). Fases 1 e 2 publicadas; nome e Negócio próprio separado decididos; pontos para entrevista em aberto"
---

# ADR-034: Módulo Carreira

## Contexto

Matheus, 24/12/2026: "na carreira pode ter metas também, cargos, mudanças de cargo", e gostou de currículos, portfólios e projetos pessoais. Item AJ.2 das pendências.

O que já existe:

- **Ofício** ([ADR-008](ADR-008-Modulo-Oficio.md)): o trabalho de hoje, com cargo, empresa, jornada, horas e pontos. Guarda só o cargo atual: quando ele muda, o anterior se perde.
- **Área Carreira**, em Fogo, com desenvolvimento profissional, promoção, networking e metas de desempenho. Não tinha página própria.

## Proposta

O Ofício cuida do trabalho de hoje e das horas. A Carreira cuida da história e do que vem pela frente. Ela lê o Ofício e não copia nada dele.

- **Trajetória:** a linha do tempo dos cargos. O que está no Ofício entra sozinho; os de antes a pessoa escreve. "Mudei de cargo" guarda o anterior e troca o cargo no Ofício. Em cada cargo, os feitos: o que a pessoa fez de importante ali.
- **Metas:** aonde quer chegar, por quê, até quando e em que passos. Um passo pode virar encargo.
- **Vagas:** onde se candidatou, em que etapa está, as entrevistas com dia e hora e o que ficou de cada uma.
- **Contatos:** quem conhece do trabalho, de onde e quando se falaram por último. Pode ser alguém do Laços.
- **Currículo:** montado com a trajetória, os feitos, os cursos do Liceu e os idiomas. A pessoa escolhe o que entra, copia ou imprime.
- **Portfólio:** trabalhos para mostrar, com link, vindos das Grandes Obras, do Ateliê ou escritos na hora.

### Pontos

Nenhum ponto novo. As horas de trabalho continuam pagando no Ofício. O passo e a entrevista que a pessoa puser nos encargos pagam como qualquer encargo, em Fogo › Carreira.

### Proteção

- Contatos são dados de outras pessoas: o app só pede o nome, e o resto é opcional.
- Nada daqui aparece em recados nem em avisos. Alertas ficaram para depois, por decisão de Matheus.
- O currículo só sai do app quando a pessoa copia ou imprime.

### Onde fica guardado

Em `list_items`, com `parent_id` `carreira`, como as viagens e os documentos. Sem SQL.

## Fases

1. **Trajetória, metas, vagas e contatos.**
2. **Currículo e portfólio.**

O **Negócio próprio** (AJ.3) continua separado, em Empreendedorismo: clientes, propostas e serviços são outra rotina.

## Como ficou a fase 1 (24/12/2026)

- **Datas da trajetória:** só o ano ou mês e ano. De emprego antigo quase ninguém lembra o dia.
- **"Mudei de cargo"** cria um registro com o cargo anterior, leva para ele os feitos anotados até ali e troca só o nome do cargo no Ofício. Jornada, esforço, ciclo e pontos ficam iguais. Se a pessoa trocar o cargo direto no Ofício, a trajetória mostra o novo e não guarda o antigo.
- **Apagar um trabalho no Ofício** tira o cargo de agora da trajetória; as mudanças já guardadas ficam.
- **Passo com encargo:** quem diz se foi feito é o encargo. Marcar na meta conclui o encargo, uma vez só; desmarcar desfaz. Apagar a meta não apaga o encargo.
- **Entrevista nos encargos:** ajustar o dia ou a hora muda o encargo ainda aberto.
- **Marcar uma conversa** passa a vaga para "Em entrevistas", se ela ainda não estava lá ou adiante.
- **Contato do Laços:** usa o nome de lá. Apagar daqui não mexe no Laços.

## Como ficou a fase 2 (24/12/2026)

- **Onde ficam:** no fim da Trajetória, em "Para mostrar". Uma quinta aba não caberia no celular.
- **Currículo:** um só, por enquanto. Guarda o que a pessoa escreve (nome, objetivo, contato, resumo, habilidades) e o que ela tirou. O resto é lido na hora: um feito novo já aparece.
- **O que é oferecido:** toda a trajetória com os feitos, os cursos concluídos ou em andamento, os idiomas (com o nível, quando a pessoa se avaliou) e o portfólio. Curso trancado, interrompido ou só pretendido não aparece.
- **Dados pedidos:** só o nome. A tela lembra que documento, idade e endereço completo não são necessários.
- **Portfólio:** o que vem das Grandes Obras concluídas e das obras prontas do Ateliê é trazido uma vez, com texto próprio. Mudar ou apagar aqui não mexe no original.
- **Não ficou:** mais de uma versão do currículo e fotos no portfólio.

## Decisões em aberto (Matheus)

1. **Nome:** decidido em 24/12/2026: "Carreira" por enquanto. Se um dia quiser um nome místico: Ascensão ou Senda.
2. **Negócio próprio:** decidido em 24/12/2026: módulo separado ([ADR-035](ADR-035-Modulo-Negocio-Proprio.md)).
3. **Pontos:** em aberto. Matheus ainda não sabe se preparar entrevista deve pagar; enquanto isso, não paga.
