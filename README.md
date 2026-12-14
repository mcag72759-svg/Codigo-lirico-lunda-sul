# Código Lírico — Lunda Sul

Rede social e plataforma cultural para músicos, beatmakers, produtores, criadores digitais e público, com raízes na Lunda Sul e alcance nacional/internacional. Produto independente criado por MC AG EIGI.

## Experiência do produto

O Código Lírico combina uma comunidade de publicações e perfis, inspirada na organização social do Facebook, com descoberta de vídeo vertical no estilo de consumo do TikTok — mantendo identidade própria, foco musical/cultural e visual preto/prata.

- **Início — Para ti:** feed personalizado, publicações, reacções, comentários, guardados e partilha.
- **A seguir:** feed separado das contas que o utilizador escolheu seguir.
- **Reels:** vídeos verticais com reprodução por visibilidade, som controlável, reacções, comentários, reposts, partilha e preferência “Não me interessa”.
- **Histórias:** fotografias e vídeos visíveis apenas a seguidores, com expiração automática após 24 horas e registo de visualizações.
- **Pesquisa e descoberta:** pesquisa de publicações, hashtags, artistas e criadores.
- **Perfis:** identidade artística, biografia, géneros, localização, trabalhos e seguidores.
- **Mensagens:** conversas directas e de negociação, com contagem de mensagens não lidas.
- **Oportunidades:** eventos, parcerias e oportunidades culturais.
- **Estúdio do Criador:** métricas privadas dos últimos 30 dias para publicações, visualizações, reacções, comentários e reposts.
- **Segurança comunitária:** bloqueios, denúncias, moderação, auditoria e conteúdo público sujeito às regras da plataforma.

## Contas e acesso

A criação de conta normal é **pública e gratuita**. Não exige convite, código administrativo, aprovação manual nem pagamento. O registo permite escolher Músico, Beatmaker, Criador de conteúdos digitais, Produtora musical ou Visitante. Uma conta normal fica activa após o registo válido e início de sessão.

O painel administrativo é separado da experiência pública. O acesso usa `ADMIN_PRIVATE_PATH`, guardado como variável sensível na Vercel, e uma assinatura HMAC derivada de `SETUP_TOKEN`. O primeiro proprietário é criado uma única vez em `/setup` dentro do endereço privado; a página emite um HMAC oculto derivado de `SETUP_TOKEN`, e a Server Action valida-o novamente. Não existe um token adicional para o utilizador escrever no formulário. Os caminhos públicos `/admin` e `/configurar` respondem com 404 quando não são chamados através da rota privada. O caminho secreto nunca deve ser incluído no Git, em metadados, documentação pública ou menu da aplicação.

## Algoritmos

O catálogo PostgreSQL contém **30 algoritmos activos**, complementados pelo motor TypeScript de reserva. Cobrem relevância social, tendência, relações, descoberta, afinidade, diversidade, oportunidades, qualidade, reputação, segurança e exploração de novos criadores. A preferência “Não me interessa” é persistida por utilizador e publicação. Bloqueios mútuos excluem conteúdo das listas sociais.

A CI testa o catálogo completo e exige que os 30 algoritmos devolvam pontuações numéricas.

## PWA e dispositivos móveis

A aplicação é instalável como PWA. Inclui manifesto, service worker versionado, atalhos para Reels, Histórias, A seguir e Estúdio, cache dos recursos estáticos e página offline. APIs, administração e navegação autenticada não são guardadas na cache pública. A aplicação deve continuar leve para Android de entrada e ligações móveis instáveis.

O service worker sabe apresentar notificações Web Push recebidas. O envio real em segundo plano exige chaves VAPID e um serviço de envio no servidor; não deve ser anunciado como activo enquanto essas credenciais e o emissor não estiverem configurados.

## Memória técnica e continuidade

O estado verificado da produção, limites reais da Neon, recuperação, auditoria de desempenho e plano de escala estão registados em [docs/MEMORIA_TECNICA_CONTINUIDADE.md](docs/MEMORIA_TECNICA_CONTINUIDADE.md). Este dossier é documentação de continuidade; não substitui uma cópia de segurança restaurável da base de dados.

## Arquitectura

- Next.js 16 App Router, React 19 e TypeScript strict.
- PostgreSQL na Neon, acesso no servidor com Drizzle ORM.
- Upload directo autenticado para Vercel Blob.
- Deploy de produção na Vercel, região GRU.
- GitHub Actions: auditoria de dependências, detector de segredos, lint, TypeScript, testes unitários, migrações e integração PostgreSQL, build e E2E com Chromium.

## Migrações e segurança de dados

As migrações são aditivas. **Nunca executar reset, DROP ou truncation na base de produção.** Antes de cada publicação, confirmar a branch e a base Neon usadas por `DATABASE_URL`, consultar o histórico Drizzle, confirmar o catálogo dos 30 algoritmos e executar as migrações apenas na base de produção identificada.

Migração social actual: `drizzle/0007_social_experience.sql`. Cria `stories`, `story_views`, `post_reposts` e `feed_feedback`, com chaves estrangeiras, índices e restrições. A migração está aplicada na branch Neon de produção `clls-production-release-2026-12-13`, base `codigo_lirico_reconstruction`.

Segredos nunca devem ser copiados para o repositório ou para logs. Sessões usam cookies HttpOnly; verificações de autorização ocorrem no servidor; o painel privado usa comparação HMAC em tempo constante.

## Serviços externos que exigem credenciais

- **SMS/OTP:** o envio real depende de uma conta aprovada e de `INTERWEB_API_KEY`. Sem essa chave, não afirmar que códigos SMS estão a ser enviados.
- **Web Push em segundo plano:** requer VAPID e serviço de envio configurados.
- **Recuperação por e-mail:** requer um fornecedor de e-mail configurado.
- **Vercel Blob:** `BLOB_READ_WRITE_TOKEN` é necessário para uploads de fotografias, vídeos e áudio.

## Desenvolvimento

Requisitos: Node.js 22 e npm.

```bash
npm ci
npm run dev
```

Variáveis de ambiente são configuradas localmente em `.env.local` ou no painel da Vercel. Nunca colocar valores reais em `.env.example`.

## Verificações locais

```bash
npm run lint
npm run typecheck
npm test
npm run db:migrate
npm run test:integration
npm run typecheck:e2e
npm run build
npx playwright test
``

A pipeline de publicação deve passar todos os controlos antes da integração em `main` e do deploy de produção.
