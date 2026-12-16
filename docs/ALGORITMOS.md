# Motor social — 30 algoritmos de base + 100 adicionais

O motor documentado aqui contém os 30 algoritmos de base. O catálogo complementar dos 100 algoritmos adicionais (IDs 31–130) está em `docs/ALGORITMOS_IA_100.md`. O motor é determinístico e executado no servidor/PostgreSQL. Não depende de modelos externos nem de recolha de GPS. As preferências usadas para personalização são declaradas pela própria pessoa (géneros, formatos e âmbito); os sinais de segurança servem para limitar, colocar em revisão ou ordenar, nunca para remover definitivamente uma conta por decisão automática.

## Catálogo e implementação

| # | Algoritmo | Objectivo | Implementação principal |
|---:|---|---|---|
| 01 | Coração de Prata | Feed por relevância, relações e idade da publicação | `scoreCoracaoDePrata`, `rankFeedCandidates()` |
| 02 | Eco | Tendências de publicações dos últimos sete dias | `scoreEco`, vista `trending_posts` |
| 03 | Trilho | Sugestões de pessoas com ligações em comum | `scoreTrilho`, `trilho_sugestoes()` |
| 04 | Guardião | Ocultação temporária após denúncias independentes | `shouldGuardiaoHide`, trigger `reports_guardiao` |
| 05 | Relógio | Limpeza diária de sessões e registos expirados | `isRelogioExpired`, `relogio_limpar()` |
| 06 | Farol | Pesquisa global por título, texto e hashtags | `scoreFarol`, `rankSearchCandidates()` |
| 07 | Pulso | Peso diferente para cada reacção; não incentiva raiva | `scorePulso()` |
| 08 | Afinidade | Géneros e interesses escolhidos pela pessoa | `scoreAfinidade()` |
| 09 | Descoberta | Introduz publicações ainda não vistas | `scoreDescoberta()` |
| 10 | Vitrine | Completude do perfil artístico e verificação | `scoreVitrine()` |
| 11 | Radar | Hashtags que estão a crescer | `scoreRadar()` |
| 12 | Maré | Decaimento temporal monotónico | `scoreMare()` |
| 13 | Ponte | Ligações mútuas e proximidade comunitária | `scorePonte()` |
| 14 | Escuta | Preferência por áudio e vídeo | `scoreEscuta()` |
| 15 | Cena | Conteúdo local quando o âmbito local é escolhido | `scoreCena()` |
| 16 | Agenda | Eventos futuros por proximidade da data | `scoreAgenda()` |
| 17 | Oportunidade | Compatibilidade entre ofertas e competências | `scoreOportunidade()` |
| 18 | Colmeia | Detecção de duplicações para revisão humana | `scoreColmeia()` |
| 19 | Sentinela | Sinais de tentativas e acções anormais | `scoreSentinela()` |
| 20 | Equilíbrio | Reduz sequências do mesmo autor no feed | `penaltyEquilibrio()` |
| 21 | Contexto | Formatos escolhidos pela pessoa | `scoreContexto()` |
| 22 | Conversa | Mensagens por ler e actividade recente | `scoreConversa()` |
| 23 | Mensageiro | Prioridade e actualidade das notificações | `scoreMensageiro()` |
| 24 | Cofre | Formatos de publicações que a pessoa guarda | `scoreCofre()` |
| 25 | Reacender | Descoberta de criadores com pouca exposição | `scoreReacender()` |
| 26 | Reputação | Confiança transparente, penalizando denúncias | `scoreReputacao()` |
| 27 | Qualidade | Completude e contexto básico da publicação | `scoreQualidade()` |
| 28 | Novos Talentos | Exposição inicial para novas contas | `boostNovosTalentos()` |
| 29 | Alcance | Âmbito local, regional, nacional ou global | `scoreAlcance()` |
| 30 | Ciclo | Equilíbrio entre explorar e ver autores conhecidos | `scoreCiclo()` |

## Como o feed é calculado

1. PostgreSQL elimina publicações ocultas/removidas, contas inactivas e relações bloqueadas.
2. Coração de Prata produz o conjunto inicial de candidatos, com janela de 30 dias.
3. O motor combina Pulso, Descoberta, Vitrine, Maré, Escuta, Cena, Contexto, Cofre, Reacender, Reputação, Qualidade, Novos Talentos, Alcance e Ciclo.
4. Equilíbrio escolhe os candidatos sucessivamente, penalizando autores já apresentados nessa página.
5. O resultado é limitado à página pedida; não se expõe conteúdo bloqueado.

## Pesquisa por hashtag

`Farol` normaliza a hashtag com ou sem `#`, procura o termo em título/corpo e dá prioridade à correspondência exacta de hashtag, sem depender de uma pesquisa externa. Os resultados são ordenados por relevância, reacções e actualidade.

## Integração no produto

O motor é chamado em caminhos reais da aplicação: feed (Coração de Prata, Pulso, Afinidade, Descoberta, Vitrine, Maré, Escuta, Cena, Equilíbrio, Cofre, Reacender, Reputação, Qualidade, Novos Talentos, Alcance e Ciclo), pesquisa (Farol), hashtags em tendência (Radar), sugestões de pessoas (Trilho, Ponte, Vitrine e Novos Talentos), oportunidades e eventos (Agenda, Oportunidade e Cena), caixa de entrada (Conversa), notificações (Mensageiro), moderação (Colmeia) e limite de tentativas de autenticação (Sentinela). Eco, Guardião e Relógio são executados no PostgreSQL.

As preferências de género e o estado de seguir/guardar são usados apenas quando a pessoa os declarou ou executou na plataforma. A proximidade geográfica não usa GPS; o âmbito geral permanece global até existir uma escolha explícita de âmbito.

## Regras de segurança e justiça

- Guardião apenas oculta e envia para revisão; a remoção definitiva continua sob controlo da equipa.
- Colmeia é um sinal de possível duplicação, não uma sanção automática.
- Sentinela assinala padrões de abuso; não bloqueia permanentemente por uma pontuação isolada.
- Reputação não usa raça, religião, saúde, orientação, localização GPS ou inferências sensíveis.
- Novos Talentos evita que o alcance seja determinado apenas pelo número de seguidores.
- As fórmulas são funções puras em `src/lib/algorithms/engine.ts`; os testes em `tests/algorithms.test.ts` cobrem ordem, limiares e casos-limite.

## Estado da implementação na base de dados

Consulta read-only à branch Neon de produção em 16-12-2026 confirmou **130/130 algoritmos activos** no catálogo SQL, com as funções `social_feed_rank(jsonb)` e `social_ai_100_score(text,jsonb)` disponíveis. A migração `0008_algoritmos_ia_100.sql` está registada na produção. O motor TypeScript mantém-se como fallback.

O catálogo tem 130 módulos determinísticos e explicáveis; não são 130 modelos treinados nem IA generativa. A execução do ranking está ligada ao Início, mas a qualidade visível depende do volume de conteúdo e de sinais de utilização. Na consulta de 16-12-2026 havia apenas uma publicação e zero follows na produção. Com esse inventário, não existe diversidade suficiente para recomendações significativas.

Próxima evolução: instrumentar impressões, reproduções iniciadas/concluídas, tempo de escuta, skips, guardados, partilhas e feedback; separar retrieval, ranking inicial, reranking/diversidade e paginação; medir cobertura, diversidade de autores, actualidade, taxa de reprodução/escuta e latência antes de alterar pesos. Aumentar a contagem de algoritmos sem novos sinais apenas acrescenta complexidade, não inteligência.


## Catálogo SQL configurável (migração 0005)

A migração `drizzle/0005_algoritmos_sociais_30.sql` criou o catálogo inicial de 30 entradas. A migração `drizzle/0008_algoritmos_ia_100.sql` acrescenta 100 entradas, pesos e a função `social_ai_100_score`; depois da sua aplicação, `social_feed_rank(features)` combina os 30 algoritmos de base com os 100 novos. O motor TypeScript mantém a mesma camada de pontuação de reserva. Os testes actualizados verificam 130 entradas e 130 pontuações numéricas.
