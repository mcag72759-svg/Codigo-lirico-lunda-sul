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

Na base de dados de referência, os 30 algoritmos de base estavam registados e activos. Nesta branch, os 100 módulos adicionais já estão no motor TypeScript e a migração `drizzle/0008_algoritmos_ia_100.sql` cria as entradas 31–130 e as respectivas funções SQL. A produção só deve ser considerada 130/130 depois de a migração 0008 ser aplicada e a consulta de verificação confirmar as 130 entradas. A migração não foi aplicada directamente à produção nesta tarefa.

As seis funções adicionais preservam a mesma finalidade das respectivas funções TypeScript. Farol respeita bloqueios nos dois sentidos; Pulso pondera as seis reacções permitidas; Afinidade usa apenas géneros declarados; Descoberta reduz a pontuação de publicações já vistas; Vitrine considera sete campos públicos de perfil e o estado de verificação; Radar exige pelo menos duas publicações públicas com a mesma hashtag. As funções são cobertas por teste PostgreSQL de integração.


## Catálogo SQL configurável (migração 0005)

A migração `drizzle/0005_algoritmos_sociais_30.sql` criou o catálogo inicial de 30 entradas. A migração `drizzle/0008_algoritmos_ia_100.sql` acrescenta 100 entradas, pesos e a função `social_ai_100_score`; depois da sua aplicação, `social_feed_rank(features)` combina os 30 algoritmos de base com os 100 novos. O motor TypeScript mantém a mesma camada de pontuação de reserva. Os testes actualizados verificam 130 entradas e 130 pontuações numéricas.
