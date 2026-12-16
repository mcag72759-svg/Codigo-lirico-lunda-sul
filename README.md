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
- **Mensagens:** conversas directas e de negociação entre utilizadores; as contas da equipa Código Lírico não recebem mensagens privadas. Sinais de publicações fora do âmbito seguem pelo motivo “Fora do âmbito criativo” e chegam à equipa como notificações institucionais.
- **Oportunidades:** eventos, parcerias e oportunidades culturais.
- **Estúdio do Criador:** métricas privadas dos últimos 30 dias para publicações, visualizações, reacções, comentários e reposts.
- **Segurança comunitária:** bloqueios, denúncias, moderação, auditoria e conteúdo público sujeito às regras da plataforma.

## Contas e acesso

A criação de conta normal é **pública e gratuita**. Não exige convite, código administrativo, aprovação manual nem pagamento. O registo permite escolher Músico, Beatmaker, Criador de conteúdos digitais, Produtora musical ou Visitante e definir um identificador simples (por exemplo, `@mcageigi`), normalizado para minúsculas e validado quanto à unicidade. Nas publicações e nos Reels aparece o nome artístico; quando não está definido, usa-se o nome público. O identificador é usado para abrir o perfil e não aparece no cabeçalho das publicações. Uma conta normal fica activa após o registo válido e início de sessão.

O painel administrativo é separado da experiência pública e usa um único endereço privado configurado em `ADMIN_PRIVATE_PATH`, guardado como variável sensível na Vercel, e uma assinatura HMAC derivada de `SETUP_TOKEN`. Os antigos aliases de endereço administrativo não são rotas de entrada; os caminhos públicos `/admin` e `/configurar` continuam a responder com 404 quando não são chamados através da rota privada. O primeiro proprietário é criado uma única vez em `/setup` dentro do endereço privado; a página emite um HMAC oculto derivado de `SETUP_TOKEN`, e a Server Action valida-o novamente. Não existe um token adicional para o utilizador escrever no formulário. O caminho secreto nunca deve ser incluído no Git, em metadados, documentação pública ou menu da aplicação. O proprietário e os membros com permissão de gestão de equipa podem criar mini-administradores com nome público, telemóvel/e-mail para iniciar sessão, palavra-passe inicial e permissões limitadas. O papel de mini-administrador não pode ser promovido a proprietário por utilizadores sem esse nível de acesso.

## Algoritmos

O motor TypeScript contém **130 algoritmos determinísticos: 30 de base + 100 adicionais**, com pontuações explicáveis para actualidade, relações, formatos, afinidade musical, descoberta, diversidade, oportunidades e qualidade. A personalização usa géneros e localização escolhidos no perfil e formatos inferidos de publicações guardadas pela própria pessoa. A preferência “Não me interessa” é persistida por utilizador e publicação; bloqueios mútuos excluem conteúdo das listas sociais.

A CI verifica os 130 algoritmos e exige pontuações numéricas. A migração SQL `0008_algoritmos_ia_100.sql` está aplicada na branch de produção: consulta read-only em 16-12-2026 confirmou 130 entradas activas, 130 no total e as funções de ranking presentes. Estes módulos são inteligência algorítmica determinística, não modelos de aprendizagem automática treinados nem IA generativa. O catálogo está operacional, mas com apenas uma publicação e zero follows na produção, a recomendação não dispõe de dados suficientes para mostrar grande diferença.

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

As migrações são aditivas. **Nunca executar reset, DROP ou truncation na base de produção.** Antes de cada publicação, confirmar a branch e a base Neon usadas por `DATABASE_URL`, consultar o histórico Drizzle e confirmar o catálogo SQL.

Migração social `0007_social_experience.sql`: cria `stories`, `story_views`, `post_reposts` e `feed_feedback`; está aplicada na branch Neon de produção `clls-production-release-2026-12-13`, base `codigo_lirico_reconstruction`. A migração `0008_algoritmos_ia_100.sql` acrescenta as entradas 31–130 e as funções SQL correspondentes. Foi executada e validada na branch isolada `clls-30-algorithms-validation-2026-12-13`; não foi aplicada à produção devido aos limites de recuperação documentados.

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


## Descarga de música com capa incorporada

As publicações musicais usam ficheiros MP3 e capas JPG/PNG. A descarga prepara um MP3 com etiquetas ID3v2.3: título, nome artístico, álbum e imagem frontal (APIC). A capa fica dentro do próprio ficheiro, para aparecer nos leitores de música do telemóvel mesmo sem ligação à plataforma. O original guardado no Blob não é alterado; a preparação é feita apenas no pedido de descarga.


## Navegação e arquitectura do Início

O Início é uma coluna central de publicações, com as vistas **Para ti**, **A seguir** e **Recentes**, mais o compositor de publicações. Não recebe painéis promocionais, sugestões de perfis ou navegação lateral repetida. No telemóvel, a navegação fixa mantém cinco destinos principais: Início, Reels, Artistas, Mensagens e Perfil. As restantes secções ficam agrupadas no menu lateral: publicação, descoberta, actividade, ferramentas do criador, pesquisa e preferências. O menu indica a página activa e suporta teclado, Escape e gestão do foco.

A arquitectura segue os padrões de navegação adaptativa de 3–5 destinos principais e drawer para destinos secundários, com listas semânticas e regiões correctamente identificadas: [Android — padrões de navegação](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns), [W3C — estrutura de menus](https://www.w3.org/WAI/tutorials/menus/structure/) e [W3C — estrutura de páginas](https://www.w3.org/WAI/tutorials/page-structure/).
