# Memória técnica de continuidade — Código Lírico Lunda Sul

**Actualizada em:** 14 de Dezembro de 2026.  
**Objectivo:** preservar estado verificado, decisões de produto, limites e plano técnico.  
**Segurança:** sem palavras-passe, tokens, connection strings, caminhos privados ou dados pessoais.

> Este dossier é memória técnica. Não é um backup PostgreSQL nem prova de que um restauro já foi testado.

## 1. Produto e decisões estáveis

O Código Lírico Lunda Sul é uma plataforma social/cultural para músicos, beatmakers, produtores, criadores digitais e público, com raízes na Lunda Sul e alcance nacional/internacional.

- Página principal chama-se **Início**, não “Feed”.
- Início mantém vistas separadas: **Para ti**, **A seguir** e **Recentes**.
- Reels é uma área própria de vídeo vertical; Histórias expiram após 24 horas.
- Registo normal é livre e público; administração fica numa rota privada, fora da navegação pública.
- Publicações entram sem aprovação prévia; a equipa pode moderar, ocultar ou remover.
- Visual preto/prata e interface leve para Android de entrada/redes móveis instáveis.
- Cabeçalho do criador consistente em publicações e Reels.
- Toque rápido aplica “Gostei”; pressão curta (~280 ms) abre as seis reacções; movimento cancela o gesto.

## 2. Stack e mapa do código

- Next.js 16 App Router, React 19 e TypeScript.
- PostgreSQL Neon, Drizzle ORM e migrações versionadas.
- Vercel para a aplicação, região GRU.
- Vercel Blob para media.
- PWA com manifesto, service worker e página offline.
- GitHub Actions para lint, TypeScript, testes, integração PostgreSQL, build e E2E.

| Área | Caminho | Função |
|---|---|---|
| Início | `src/app/(site)/page.tsx` | Para ti, A seguir, Recentes, Histórias |
| Cartão de publicação | `src/components/post-card.tsx` | Cabeçalho, conteúdo e acções sociais |
| Identidade comum | `src/components/creator-identity.tsx` | Cabeçalho reutilizável para posts e Reels |
| Compositor | `src/components/composer.tsx` | Criação e anexos |
| Reacções | `src/components/reaction-button.tsx` | Toque, pressão curta, rato e teclado |
| Reels | `src/components/reels-feed.tsx` | Vídeo vertical, som, seguir e partilhar |
| Acções | `src/app/actions/posts.ts` | Criar, reagir, guardar |
| Consultas | `src/lib/queries/posts.ts` | Feed, tendências, contagens, pesquisa |
| Motor algorítmico | `src/lib/algorithms/engine.ts` | Ranking e recomendação |
| Cliente DB | `src/db/client.ts` | Cliente Postgres por instância serverless |
| Esquema DB | `src/db/schema.ts` | Tabelas, relações, índices e restrições |
| Migrações | `drizzle/` | Evolução versionada do PostgreSQL |

## 3. Contratos visuais e de interacção

### Cabeçalho comum

`CreatorIdentity` é partilhado por cartões de publicação e Reels.
- Avatar, nome, selo de verificação, @utilizador e tipo de conta.
- Publicações acrescentam tempo decorrido; a categoria da publicação fica num selo separado.
- Reels mantém o botão Seguir separado e alinhado à direita.
- Nomes compridos truncam sem empurrar menus para fora do cartão.

### Reacções

Seis opções: Gostei, Adoro, Apoio, Haha, Uau e Triste.
- Toque rápido: reagir ou retirar a reacção.
- Pressão curta (~280 ms): abrir o selector sem aplicar reacção acidentalmente.
- Movimento superior a 12 px ou pointercancel: cancelar abertura.
- Manter `touch-action: pan-y`, sem selecção de texto/menu de contexto do browser.
- Rato por hover; teclado por setas e Escape.
- O mesmo componente serve publicações e Reels.

## 4. Estado verificado da Vercel

Em 14-12-2026:
- Projecto: `codigo-lirico-lunda-sul`.
- Repositório ligado: `mcag72759-svg/Codigo-lirico-lunda-sul`.
- Branch de produção: `main`.
- Região de execução observada: GRU.
- A versão funcional com identidade partilhada de criador e pressão de reacção de 280 ms foi publicada no commit `382ac427e4414be249bc4d10e28cab87c47f745d`; deploy `dpl_GJ3ZwnNPvyuK2uGPxYSoeB2k8bSk`, estado `READY`.
- A release de produção mais recente verificada é o commit `882321b7ce4286478487727f26d523891e989d59`; deploy `dpl_2CHdx31gS9pYtGsV2EhAQ7hRwg4h`, estado `READY`. Esse commit mantém o código funcional anterior e actualiza a verificação E2E.
- O domínio oficial `codigo-lirico-lunda-sul.vercel.app` está verificado e o alias está atribuído ao deploy `dpl_2CHdx31gS9pYtGsV2EhAQ7hRwg4h`.
- Consulta de erros de runtime para as 24 horas anteriores: nenhum erro encontrado.
- Health endpoint verifica PostgreSQL e presença mínima de configuração, sem devolver segredos.

Nunca copiar valores de variáveis Vercel, rota administrativa privada, tokens ou connection strings para logs, Git ou documentação.

## 5. Estado verificado da Neon

Projecto: `neon-cyclamen-garden` (PostgreSQL 18), região `aws-sa-east-1`.  
Branch de produção: `clls-production-release-2026-12-13`.  
Database: `codigo_lirico_reconstruction`.  
A variável pooled de produção está documentada como apontando para essa branch; a ligação unpooled é reservada às migrações.

### Compute

- Configuração antiga: mínimo e máximo 0,25 CU.
- **Actualização verificada em 14-12-2026:** mínimo 0,25 CU; máximo **2 CU**; pooler transaccional activo.
- 0,25 CU corresponde a 1 GB de RAM; 2 CU corresponde a 8 GB.
- O Free inclui 100 CU-horas mensais por projecto. Se operar continuamente a 2 CU, o orçamento equivale a cerca de 50 horas; scale-to-zero ajuda, mas o orçamento continua limitado.
- Com 0,25 CU, o limite PostgreSQL directo publicado é 112 ligações (sete reservadas; até 105 disponíveis à aplicação). Com 2 CU, a tabela da Neon indica 901 (até 894 após as sete reservadas). O pooler reduz ligações backend, mas não substitui CPU/RAM.
- O cliente Postgres da aplicação usa `max: 1` por instância serverless.

### Plano Free e branches

Limites oficiais consultados:
- 10 branches por projecto; o projecto actual está no limite.
- 100 CU-horas/mês.
- 1 GB de armazenamento PostgreSQL.
- 5 GB de transferência pública.
- Autoscaling até 2 CU.
- Scale-to-zero após cinco minutos de inactividade.
- Histórico de restauro até seis horas; um snapshot manual por projecto.
- A tentativa de proteger a branch foi recusada pela Neon: branch protection exige plano superior.

### Recuperação

- `history_retention_seconds` confirmado: **21600 segundos (6 horas)**.
- A produção é uma **child branch** criada a partir de `codigo-lirico-reconstrucao`.
- Snapshots e schedules automáticos só existem para root branches; a produção child não pode receber snapshot próprio.
- O único snapshot listado é de 23-11-2026, originado na antiga root `main`; não é cópia da produção reconstruída actual.
- PITR/restauro imediato continua suportado na própria child branch, limitado ao histórico de seis horas.
- Não apagar branches/snapshots antigos nem alterar dados para libertar slots sem validar a origem e um caminho de recuperação.

### Estado da base na consulta

- 2 utilizadores;
- 0 publicações;
- 0 follows;
- 0 reacções;
- 0 comentários;
- catálogo `social_algorithm_catalog`: 30 algoritmos activos em quatro categorias;
- histórico Drizzle: oito registos, `0000` a `0007`;
- tabelas de histórias, reposts e feedback existem; `0007_social_experience` já está registada.

Este volume não comprova capacidade para um milhão de utilizadores.

## 6. Auditoria de desempenho do código e do esquema

### Pontos positivos observados

- Cliente Postgres por instância usa uma ligação e pooler transaccional.
- Feed limita o conjunto inicial a 80 candidatos por página (20 × 4).
- Tabelas de posts, reacções, comentários, views, follows, mensagens e notificações têm índices úteis.
- Reacções são agregadas em lote para os posts candidatos.
- Tendências usam a vista materializada `trending_posts`.
- Ranking SQL tem fallback TypeScript.

### Pontos que exigem optimização antes de crescer

1. **Subconsultas correlacionadas no feed:** `selectPosts` calcula followers, mutual follows, views, reacções, comentários, denúncias e estado do utilizador por publicação. Medir com `EXPLAIN (ANALYZE, BUFFERS)` em staging com dados sintéticos antes de mudar.
2. **OFFSET pagination:** feed, A seguir e Recentes usam offset. Páginas profundas ficam mais caras e o ranking dinâmico pode deslocar itens. Evoluir para keyset/cursor com ordenação estável.
3. **Contagens repetidas:** considerar agregados de métricas por publicação, actualizados por eventos/fila, para não recalcular contagens em cada render.
4. **Pesquisa:** `ILIKE '%termo%'` em mensagens não tem índice de texto dedicado. Avaliar PostgreSQL full-text com GIN/tsvector e `pg_trgm` para correspondência parcial após benchmark.
5. **Ranking:** manter pipeline em fases: bloqueios/segurança, candidatos, pontuação, diversidade e paginação. Não executar uma pesquisa completa por cada algoritmo/candidato.
6. **Cache:** cache partilhada apenas para conteúdo público não personalizado; feed, inbox, notificações e perfis privados precisam de escopo por utilizador e invalidação após escrita.
7. **Media:** manter media fora da base, servir por Blob/object storage + CDN, criar thumbnails e versões optimizadas; transcodificação deve ser tarefa de background.

Sem migrações em produção até existir recuperação comprovada e teste isolado.

## 7. Arquitectura recomendada para crescer

1. Estabilizar: autoscaling 0,25–2 CU, pooler, health checks, logs, latência e orçamento mensal.
2. Criar ambiente staging com esquema idêntico à produção e dados sintéticos; o projecto actual está sem slots de branch.
3. Cache: CDN/cache para páginas públicas, tendências e catálogos; feed personalizado sempre isolado por conta.
4. Filas: Vercel Queues ou equivalente para notificações, fan-out, e-mail/SMS/push, indexação, transcodificação e manutenção. A entrega pode ser at-least-once; consumidores têm de ser idempotentes.
5. Pesquisa: começar com tsvector/GIN e trigramas no PostgreSQL; só introduzir serviço dedicado quando métricas justificarem.
6. PostgreSQL: aumentar compute, storage e quotas conforme testes; considerar réplicas de leitura e separar cargas pesadas quando necessário.
7. Media: object storage, CDN, thumbnails, transcodificação e limites de upload.
8. Recuperação longa: migrar produção para uma root branch apta a snapshots/schedules, idealmente num projecto dedicado, ou pedir à Neon uma conversão assistida da child. Exige export validado, import, comparação de tabelas/contagens, ensaio de restauro e mudança controlada das ligações. Não fazer às cegas.

**Milhões de contas registadas não equivalem a milhões de utilizadores simultâneos.** Medir utilizadores activos, concorrência, mistura de leitura/escrita, uploads, notificações, RPS, p50/p95/p99, erros, CPU, conexões, cache-hit e custos antes de qualquer afirmação.

## 8. Testes de carga e política Vercel

A política pública da Vercel limita testes de carga contra deployments Vercel ao plano Enterprise; antes de contrato Enterprise, os testes têm de ser previamente discutidos com a Vercel. Não executar carga volumétrica na produção actual sem autorização.

Plano seguro:
- Benchmark local ou em staging isolado com dados sintéticos.
- Carga gradual por fluxo: Início, comentários, reacções, inbox, pesquisa e uploads.
- Medir p50/p95/p99, erros, CPU, ligações, pooler, locks, cache-hit e consumo.
- Testar carga sustentada, rampa e bursts realistas.
- Repetir após cada optimização e guardar relatórios comparáveis.

## 9. Serviços externos por configurar/validar

- Blob: variável presente no ambiente consultado; testar upload real.
- SMS OTP: credencial real do fornecedor não confirmada; não anunciar envio activo.
- Recuperação por e-mail: fornecedor e chave por configurar/testar.
- Push em segundo plano: VAPID e emissor por configurar/testar.
- Variáveis antigas de integrações não devem ser removidas sem pesquisar referências e confirmar que não são usadas por outras aplicações.

## 10. Checklist pré-publicação

- Confirmar commit, branch e estado do deploy.
- Confirmar que a ligação de produção aponta para a branch e base certas, sem revelar segredos.
- Confirmar histórico Drizzle e tabelas antes de qualquer migração.
- Nunca executar reset, DROP ou TRUNCATE em produção.
- Não repetir `0007`: já está registada.
- Testar health, registo livre, sessão, publicação, reacção, comentário, mensagens, moderação, PWA e upload.
- Testar cabeçalhos em ecrã pequeno e nomes compridos; teste de toque, pressão ~280 ms, movimento, teclado e Escape.
- Confirmar deploy `READY` e ausência de erros de runtime.

## 11. Fontes oficiais consultadas

- Neon Free plan: https://neon.com/docs/introduction/plans
- Neon connection pooling: https://neon.com/docs/connect/connection-pooling
- Neon branches/root/child/snapshots: https://neon.com/docs/manage/branches
- Neon history window: https://neon.com/docs/postgres/backup-restore/history-window
- Neon instant restore: https://neon.com/docs/postgres/backup-restore/branch-restore
- Vercel load-testing policy: https://vercel.com/kb/guide/what-s-vercel-s-policy-regarding-load-testing-deployments
- Vercel Queues: https://vercel.com/docs/queues
- Vercel CDN cache: https://vercel.com/docs/caching/cdn-cache
- Vercel production checklist: https://vercel.com/docs/production-checklist

 
## 12. Expansão do motor social — 14/12/2026

- O motor base mantém os algoritmos 1–30.
- O módulo `src/lib/algorithms/advanced.ts` define 50 regras de evento (IDs 31–80) e 45 sinais heurísticos (IDs 81–125).
- Os 45 sinais são determinísticos, auditáveis e sem envio de dados para fornecedores; o score composto contribui com um máximo teórico de 8 pontos no ranking.
- O cálculo dos sinais IA é pré-computado uma vez por candidato, antes da ordenação greedy, para não repetir as 45 avaliações em cada ronda de ranking.
- As 50 regras são avaliadores de eventos e devolvem decisões tipadas. Ainda não constituem 50 tarefas autónomas executadas: cada evento, fila, consumidor idempotente e canal externo precisa de integração própria.
- O painel privado apresenta os 125 módulos e distingue registos persistidos na base dos módulos definidos no código.
- A migração `0008_expansao_95_algoritmos.sql` foi aplicada e testada em PostgreSQL 18 efémero no CI; não foi aplicada à produção.
- PR #25, commit validado `b557a6a5fe0c79fbc6efef7bce1cf1463ff8684b`; CI run 49200390638 passou: secrets scan, audit, lint, TypeScript, unit, migrações, integração PostgreSQL, build e browser E2E.
- A plataforma é PWA responsiva multi-dispositivo. Não declarar aplicações nativas Android/iOS publicadas em lojas.
- Não declarar capacidade para milhões de utilizadores simultâneos: falta benchmark de carga autorizado, métricas reais e arquitectura de filas dimensionada.
- Recuperação de longo prazo da base de produção continua por resolver. Não executar migrações em produção até existir backup independente, export/import verificado e ensaio de restauro.
- IA generativa de fornecedor continua sem uso no feed; os módulos actuais são heurísticas locais. A integração AI Gateway deve ter orçamento por projecto/utilizador, limites e observabilidade antes de activar custos.
