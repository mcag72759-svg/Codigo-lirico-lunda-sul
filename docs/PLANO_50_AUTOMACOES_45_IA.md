# Plano técnico — 50 automações e 45 módulos de IA

**Projecto:** Código Lírico Lunda Sul  
**Data da auditoria:** 14 de Dezembro de 2026  
**Branch de trabalho:** \`feat/automation-ai-roadmap-2026-12-14\`  
**Estado deste documento:** especificação; não activa funcionalidades nem altera a base de produção.

## 1. Estado real verificado

A versão principal da aplicação está publicada na Vercel e o último deploy consultado está em estado READY. O CI do commit actualmente publicado terminou com sucesso. Não foram encontrados erros de runtime nas últimas 24 horas.

A base PostgreSQL de produção tem 8 migrações aplicadas. No momento da consulta havia 2 contas e ainda não havia publicações, seguidores, reacções, comentários, mensagens ou notificações. O catálogo actual contém 30 algoritmos sociais.

A aplicação já tem feed com separadores Para ti / A seguir / Recentes, histórias, Reels, perfis, publicações, pesquisa, mensagens, notificações internas, oportunidades, área de criador, moderação e PWA. Os 30 algoritmos actuais são sobretudo pontuações determinísticas e regras sociais; não são 30 modelos de IA.

Integrações e limites verificados:
- O upload usa Vercel Blob e a variável de ambiente correspondente está configurada.
- O código de OTP/SMS existe, mas a chave de produção do fornecedor Interweb não está configurada.
- A recuperação por e-mail ainda não tem um fornecedor de envio ligado.
- A tabela de subscrições Push existe, mas falta o dispatcher Web Push/VAPID para entrega em segundo plano.
- Existe uma rotina Cron diária de manutenção. Não existe ainda uma fila durável ligada à aplicação.
- Não foi encontrado SDK de IA instalado no projecto, nem chave AI Gateway configurada, nem tráfego AI Gateway associado ao projecto nos últimos sete dias.
- O catálogo Vercel consultado disponibiliza modelos de linguagem, embeddings e reranking. A disponibilidade no catálogo não significa que a aplicação já os utilize.
- A extensão \`vector\` (pgvector) e \`pg_trgm\` não apareceram entre as extensões instaladas na base consultada.

## 2. Regras de arquitectura

1. Os novos trabalhos devem executar em segundo plano, fora do pedido HTTP que cria a publicação, mensagem ou reacção.
2. Usar uma fila durável, com chave de idempotência por evento, limite de tentativas, backoff, registo de falhas e opção de reprocessamento. Uma entrega pode ser repetida; o mesmo efeito não pode ser aplicado duas vezes.
3. Usar uma tabela outbox transaccional para garantir que a alteração principal e o evento a publicar não ficam dessincronizados.
4. Separar os consumidores por domínio: contas, media, feed/social, comunicações, segurança e analytics.
5. Cron fica reservado a tarefas realmente periódicas e leves. Não criar 50 endpoints Cron para fingir que existe uma plataforma de automação.
6. Os módulos de IA devem ser capacidades lógicas reutilizáveis, não 45 modelos independentes nem 45 chamadas em cada abertura do feed.
7. Gerar embeddings uma vez por conteúdo público elegível e reutilizá-los; usar cache versionada, quotas e limites de custo.
8. O feed mantém o ranking determinístico actual como fallback quando a IA, a fila ou o fornecedor externo falhar.
9. Cada capacidade de IA fica atrás de feature flag e só é activada depois de teste, medição de qualidade, latência e custo.
10. Nenhum modelo pode suspender ou eliminar definitivamente uma conta, remover definitivamente conteúdo ou decidir sozinho um recurso. A decisão final de moderação permanece humana.
11. Não analisar mensagens privadas por defeito, não as usar para treinar recomendações e não as incluir em embeddings. Ferramentas de apoio a mensagens só podem actuar sobre texto que o próprio utilizador submeta explicitamente para esse fim.
12. Não inferir atributos sensíveis. A personalização deve usar preferências declaradas, conteúdo público e interacções normais dentro da plataforma.
13. Não guardar prompts, tokens, chaves ou texto sensível em logs. Aplicar controlos de não utilização para treino dos fornecedores e retenção mínima; Zero Data Retention só deve ser prometido quando a conta/plano e o fornecedor o garantirem.
14. Todas as operações administrativas devem ser autenticadas, autorizadas por função e registadas no audit log.
15. A experiência principal deve continuar leve em Android de entrada e ligações lentas: carregamento paginado, thumbnails, compressão, carregamento progressivo e cache apenas de recursos públicos.

## 3. Catálogo das 50 automações a formalizar

Estas são as 50 tarefas-alvo. Não estão todas implementadas. Os itens 10, 28 e 30 têm partes já cobertas por código de manutenção e precisam de ser integrados/validados como tarefas idempotentes antes de serem considerados concluídos.

### Contas e perfis

1. **Orquestrador de registo:** criar o estado inicial da conta e a lista de primeiros passos, sem aprovação administrativa obrigatória.
2. **Reindexação do perfil:** actualizar pesquisa e descoberta quando o perfil público muda.
3. **Pontuação de perfil:** recalcular completude e indicadores de perfil artístico após alterações.
4. **Lembrete de verificação:** avisar sobre contacto ainda não verificado, respeitando frequência máxima.
5. **Revalidação de contacto:** exigir nova verificação quando o e-mail ou telefone é alterado.
6. **Reactivação cuidadosa:** enviar no máximo um lembrete configurável a contas inactivas, com opção de desligar.
7. **Exportação de dados:** preparar arquivo de dados quando a pessoa pede exportação autenticada.
8. **Eliminação/anonimização:** executar pedido validado de eliminação conforme política de retenção e obrigações legais.
9. **Revisão de registo suspeito:** encaminhar sinais de abuso para revisão, sem bloquear automaticamente uma pessoa legítima.
10. **Limpeza de sessões:** expirar sessões antigas; reaproveitar a rotina Relógio já existente e garantir que a repetição é segura.

### Publicações e media

11. **Pipeline de publicação:** emitir evento depois de a publicação ser gravada com sucesso.
12. **Inspecção de ficheiro:** validar tipo real, tamanho e integridade antes de disponibilizar media.
13. **Variantes de imagem:** gerar thumbnail e versões responsivas.
14. **Transcodificação de vídeo:** criar variantes adequadas à largura de banda e ao dispositivo.
15. **Forma de onda de áudio:** produzir waveform para pré-visualização de faixas.
16. **Metadados de áudio:** obter duração, codec e informação técnica sem alterar o áudio original.
17. **Miniaturas de vídeo:** gerar capa e imagens de pré-visualização.
18. **Indexação de hashtags:** normalizar hashtags, contar ocorrências e actualizar pesquisa.
19. **Pré-visualização de links:** criar cartões com limites de tempo, validação de destino e protecção contra SSRF.
20. **Limpeza de media órfão:** remover ficheiros sem referência apenas após período de segurança e verificação de propriedade.

### Feed, comunidade e descoberta

21. **Encaminhamento de menções:** detectar menções válidas e criar notificações sem duplicados.
22. **Notificação de novo seguidor:** informar o criador e actualizar contadores.
23. **Notificação de reacção:** agrupar reacções repetidas e evitar spam de notificações.
24. **Notificação de comentário/resposta:** notificar autor e participantes relevantes.
25. **Notificação de partilha/republicação:** informar o autor original quando aplicável.
26. **Invalidação de cache do feed:** invalidar apenas o que foi afectado, sem expor feed personalizado em cache pública.
27. **Agregação de métricas:** consolidar visualizações, alcance e interacções por período.
28. **Actualização de tendências:** actualizar a vista Eco com execução repetível; a rotina diária já existe.
29. **Actualização de descoberta:** renovar candidatos de artistas e publicações sem repetir sempre os mesmos perfis.
30. **Expiração de histórias:** expirar histórias e dados temporários; o Cron actual já cobre parte da limpeza.
31. **Agregação de visualizações de histórias:** consolidar visualizadores e métricas.
32. **Reconciliação de republicações:** conferir contagens e remover contadores inconsistentes.
33. **Reconciliação de guardados:** manter contagens e relações de favoritos consistentes.
34. **Resumo de estatísticas do criador:** consolidar métricas diárias/semanais.
35. **Actualização de compatibilidade de oportunidades:** recalcular correspondências quando perfil ou oportunidade muda.
36. **Lembrete de prazos:** avisar sobre candidaturas e oportunidades perto do fecho.

### Mensagens e entrega de notificações

37. **Notificação de mensagem:** enfileirar alertas de novas mensagens sem atrasar o envio da mensagem principal.
38. **Reconciliação de não lidas:** corrigir contadores de conversas não lidas.
39. **Resumo diário/semanal:** agrupar actividade com consentimento e limites configuráveis.
40. **Dispatcher de e-mail:** entregar verificação, recuperação e mensagens transaccionais depois de configurar fornecedor.
41. **Dispatcher SMS:** enviar OTP e alertas autorizados depois de configurar e testar o fornecedor.
42. **Dispatcher Web Push:** entregar notificações com VAPID e gerir subscrições expiradas.
43. **Retentativas e mensagens falhadas:** aplicar backoff, registar falhas definitivas e permitir reprocessamento administrativo.

### Segurança, oportunidades e operação

44. **Entrada de denúncias:** encaminhar denúncia para fila de moderação e confirmar recepção.
45. **Agrupamento de denúncias repetidas:** agrupar denúncias sobre o mesmo alvo sem contar cópias como denúncias independentes.
46. **Escalonamento de moderação:** alertar a equipa quando uma denúncia ultrapassa o prazo definido.
47. **Fila de revisão de conteúdo ocultado:** garantir revisão humana e registar decisão; não remover definitivamente de forma automática.
48. **Expiração de suspensão:** rever suspensões temporárias e reactivar apenas quando a regra administrativa permitir.
49. **Invalidação após bloqueio:** actualizar feed, sugestões e cache para respeitar bloqueios nos dois sentidos.
50. **Relatório de saúde da plataforma:** resumir fila, erros, storage, latência e custos, sem expor segredos ou dados privados.

## 4. Catálogo dos 45 módulos de IA

Estes módulos são propostas de capacidade. A contagem não representa 45 modelos diferentes. Devem partilhar serviços de embeddings, classificação, geração e reranking, com limites por tarefa.

### Preferências, feed e pesquisa

1. **Leitor de preferências:** transformar instruções explícitas em interesses estruturados.
2. **Resumo de interesses:** apresentar ao utilizador uma explicação curta dos temas que escolheu e pode corrigir.
3. **Normalizador de preferências:** detectar duplicados, ambiguidades e temas contraditórios antes de guardar.
4. **Embedding de publicação pública:** representar semanticamente texto público elegível.
5. **Embedding de interesse:** representar interesses declarados para pesquisa semântica.
6. **Recuperação semântica de candidatos:** encontrar publicações relacionadas mesmo sem a mesma palavra.
7. **Pontuação de relevância semântica:** comparar interesse declarado com publicação.
8. **Filtro semântico de “não me interessa”:** reduzir conteúdos próximos de temas que a pessoa rejeitou.
9. **Reranker do feed:** reordenar um pequeno conjunto de candidatos já filtrados.
10. **Diversidade do feed:** reduzir repetições de autor, tema e formato.
11. **Recomendação inicial:** criar feed útil para contas novas sem depender de seguidores.
12. **Explicação da recomendação:** explicar, em linguagem simples, por que uma publicação foi sugerida.
13. **Descoberta de criadores semelhantes:** sugerir artistas com géneros e temas públicos próximos.
14. **Conteúdos relacionados:** sugerir publicações semelhantes sem copiar a ordem popular.
15. **Pesquisa multilingue:** compreender consultas em português, inglês e francês; validar qualidade antes de acrescentar línguas locais.

### Ferramentas de criação

16. **Sugestão de títulos:** propor títulos para publicações a pedido do criador.
17. **Assistente de legendas:** ajudar a escrever legendas, mantendo controlo editorial do autor.
18. **Sugestão de hashtags:** recomendar hashtags relevantes e não enganosas.
19. **Revisor de clareza:** apontar texto confuso e sugerir melhorias sem publicar automaticamente.
20. **Resumo e texto alternativo:** criar descrição curta e texto alternativo de media para acessibilidade.
21. **Tradução de legendas:** traduzir texto seleccionado, mantendo o original disponível.
22. **Identificação do idioma:** detectar língua para pesquisa e legendas.
23. **Descrição musical:** sugerir descrição de género, ambiente e elementos audíveis, sempre como estimativa.
24. **Análise técnica de áudio:** estimar andamento e características sonoras, separada de qualquer alteração ao ficheiro original.
25. **Assistente de calendário:** sugerir horários e sequência de publicações com base em métricas agregadas.

### Segurança e confiança

26. **Classificador de spam:** assinalar padrões de spam para revisão.
27. **Sinalizador de assédio:** identificar linguagem abusiva para triagem humana.
28. **Verificação de oportunidades suspeitas:** assinalar ofertas com promessas ou padrões de fraude.
29. **Pontuação de risco de fraude:** priorizar casos com sinais combinados, sem aplicar sanções automáticas.
30. **Detecção semântica de duplicados:** encontrar cópias e variações quase idênticas.
31. **Sinais de falsa identidade:** apontar perfis possivelmente imitadores para revisão.
32. **Classificação de relevância:** identificar publicações fora do contexto da comunidade.
33. **Etiquetas de conteúdo:** atribuir rótulos informativos para melhorar filtros e acessibilidade.
34. **Explicação de política:** preparar explicação de regra potencialmente violada para o moderador.
35. **Resumo de recurso:** organizar o argumento enviado por uma pessoa para facilitar análise humana.

### Oportunidades, analytics e administração

36. **Resumo de denúncia:** condensar o conteúdo denunciado e o motivo reportado, sem decidir o desfecho.
37. **Pacote de evidências:** reunir referências públicas e cronologia para o moderador autorizado.
38. **Correspondência semântica de oportunidades:** ligar competências declaradas a oportunidades.
39. **Correspondência de eventos e parcerias:** sugerir eventos com base em géneros, formatos e disponibilidade declarados.
40. **Resumo de desempenho:** explicar evolução de alcance e interacções do próprio criador.
41. **Resumo de audiência agregada:** destacar interesses do público com dados agregados, sem identificar pessoas.
42. **Sugestão de formato:** sugerir imagem, texto, áudio ou vídeo com base no histórico público agregado.
43. **Assistente de campanhas:** organizar calendário, temas e variações de conteúdos a pedido.
44. **Analista de tendências:** explicar tendências observadas e separar dados de hipóteses.
45. **Assistente de métricas do administrador:** responder a perguntas sobre vistas e indicadores pré-aprovados, apenas em modo de leitura e com autorização.

## 5. Funcionalidades de produto a acrescentar

- Página **“O meu algoritmo”**: interesses, temas a evitar, criadores silenciados, formatos preferidos, âmbito local/regional/nacional/global e botão para repor preferências.
- Preferências unificadas para Início e Reels; a mesma preferência tem de produzir o mesmo efeito nas duas superfícies.
- Feedback persistente: “Não me interessa”, “Ver menos deste tema”, “Silenciar criador” e “Mostrar mais disto”.
- Explicação de recomendação e histórico de alterações às preferências.
- Pesquisa híbrida: palavras exactas + full-text + trigramas + embeddings, combinadas com Reciprocal Rank Fusion.
- Painel administrativo de automações: estado, última execução, duração, tentativas, falhas, replay e pausa por tarefa.
- Painel de IA: módulos activados, fornecedor/modelo, consumo, latência, taxa de erro, limites e interruptor geral.
- Caixa de saída de notificações com preferências por canal, silêncio por horário e resumo.
- Observabilidade do feed: tempo de consulta, candidatos recuperados, resultados filtrados e diversidade.
- PWA leve e instalável como primeira plataforma. A aplicação ainda não é uma APK Android nativa nem uma aplicação publicada na App Store; um invólucro Android/iOS só deve avançar depois de estabilizar a PWA e testar notificações, partilha, media e autenticação.

## 6. Pesquisa e desempenho PostgreSQL

O código actual tem consultas com contagens correlacionadas por publicação, paginação OFFSET e pesquisa textual que pode recorrer a ILIKE com padrões amplos. O plano de optimização é:

- migrar paginação para cursor/keyset com ordenação estável e cursor assinado;
- agregar reacções, comentários e visualizações em estruturas de métricas, em vez de recalcular tudo por cartão;
- activar e testar \`pg_trgm\` para pesquisa ILIKE/fuzzy;
- usar full-text search com tsvector e índice GIN para conteúdo textual;
- avaliar \`pgvector\` para embeddings e índices HNSW, começando com dados sintéticos e medindo precisão, custo e latência;
- combinar resultados lexicais e semânticos com RRF antes do reranking;
- nunca armazenar o feed individual numa cache pública partilhada;
- medir com \`EXPLAIN ANALYZE\` e conjunto sintético antes de criar índices pesados na produção.

As extensões e índices devem ser activados por migração versionada, testada numa base isolada, nunca por SQL manual directamente na produção.

## 7. Plano de implementação e critérios de aceitação

### Fase 0 — Recuperação e ambiente seguro
- Criar backup restaurável da base actual e confirmar o procedimento de recuperação.
- A produção actual é uma child branch Neon, não protegida, com histórico de recuperação curto. Existem 10 branches no projecto e não há espaço livre para criar outra branch de teste sem antes resolver a gestão de ambientes.
- A opção segura é criar um projecto Neon dedicado a staging ou migrar a arquitectura de produção para uma root branch com backups e recuperação adequados.
- Carregar dados sintéticos que cubram feed, mensagens, media, denúncias e notificações.

**Aceitação:** restauro ensaiado; migração para staging sem perda; nenhuma escrita destrutiva na produção.

### Fase 1 — Fila e automações
- Introduzir SDK de fila compatível com o runtime Next.js/Vercel e confirmar disponibilidade/plano antes de depender dele.
- Adicionar outbox, registo de execução, chave idempotente, retentativas, backoff, mensagens falhadas e replay.
- Migrar primeiro notificações e processamento de media, mantendo o caminho actual como fallback.
- Implementar e testar os 50 handlers por grupos, activando cada um por feature flag.

**Aceitação:** mensagens repetidas não duplicam efeitos; falhas recuperam; tarefa pode ser pausada/reprocessada; o request principal não espera pelo fornecedor externo.

### Fase 2 — Pesquisa semântica e IA
- Instalar e fixar versões compatíveis do AI SDK e provider do AI Gateway.
- Configurar credencial por ambiente, orçamento máximo, limites por tarefa e modelos permitidos.
- Aplicar no mínimo a política de não treino dos fornecedores; usar Zero Data Retention quando a elegibilidade da conta e do modelo estiver confirmada.
- Activar pgvector e embeddings apenas em staging, com reindexação e rollback ensaiados.
- Começar por 5 módulos: normalizador de preferências, embeddings públicos, recuperação semântica, reranking e filtro “não me interessa”.
- Expandir gradualmente até 45 módulos mediante avaliação.

**Aceitação:** fallback determinístico; custos limitados; prompts sem dados privados; qualidade medida contra um conjunto de testes; funcionalidades desligáveis.

### Fase 3 — Segurança, comunicação e escala
- Ligar SMS, e-mail e Web Push com fornecedores reais e testes de entrega.
- Introduzir limites de envio, consentimento, preferências, quiet hours e auditoria.
- Optimizar feed e pesquisa por medições, não por suposições.
- Realizar testes de carga apenas em staging e com dados sintéticos.

**Aceitação:** registo, publicação, comentário, reacção, mensagem, recuperação e notificação testados ponta a ponta; ausência de regressões; relatório de performance e recuperação.

### Fase 4 — Multi-plataforma
- Consolidar PWA para Android e iOS, com instalação, partilha, uploads resilientes e experiência offline segura.
- Testar empacotamento nativo apenas se houver necessidade real de capacidades que a PWA não oferece.
- Manter o mesmo backend, permissões e base de dados; não criar contas ou perfis separados por plataforma.

**Aceitação:** experiência consistente em telemóvel e desktop, baixo consumo de dados e sessões sincronizadas.

## 8. Condições para publicação

Este documento, por si só, não publica nem activa os módulos. Não executar migrações nem alterações de configuração em produção até:
1. existir ambiente de staging separado e backup restaurável;
2. dependências e fornecedores estarem configurados;
3. testes unitários, integração PostgreSQL e E2E passarem;
4. custos de IA e comunicações terem limites explícitos;
5. os módulos estarem monitorizados e poderem ser desligados.

**Estado honesto:** 30 algoritmos sociais já constam do sistema; as 50 automações e 45 capacidades de IA deste plano são o trabalho futuro. A aplicação deve anunciar cada capacidade como activa apenas depois de estar implementada, ligada e testada.
