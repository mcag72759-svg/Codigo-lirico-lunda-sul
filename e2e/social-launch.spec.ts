import { test, expect } from "@playwright/test";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error("Missing E2E environment variable: " + name);
  return value;
}

test("owner setup, registration, login, publishing, six reactions, comments, reports, admin, private route and PWA", async ({ page, request }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 360, height: 800 });
  const adminPath = requiredEnv("ADMIN_PRIVATE_PATH");
  const stamp = Date.now().toString();
  const artistUsername = "e2eartista" + stamp.slice(-8);
  const viewerUsername = "e2evisitante" + stamp.slice(-8);
  const password = "E2E-Password-2026!Safe";
  const ownerEmail = "owner-" + stamp + "@example.test";
  const artistEmail = "artist-" + stamp + "@example.test";
  const viewerEmail = "viewer-" + stamp + "@example.test";
  const postBody = "E2E CLLS " + stamp + " — " + "Teste funcional da comunidade artística. ".repeat(35);
  const commentBody = "Comentário E2E " + stamp;
  const detailPath = { value: "" };

  // Health checks the actual PostgreSQL connection and the minimum secret configuration,
  // without ever returning any secret value.
  const socialImage = await request.get("/opengraph-image");
  expect(socialImage.status()).toBe(200);
  expect(socialImage.headers()["content-type"]).toContain("image/png");
  const landingResponse = await request.get("/");
  expect(landingResponse.status()).toBe(200);
  expect(await landingResponse.text()).toContain('property="og:image"');
  expect((await request.get("/termos")).status()).toBe(200);
  expect((await request.get("/privacidade")).status()).toBe(200);
  expect((await request.get("/artistas")).status()).toBe(200);
  expect((await request.get("/robots.txt")).status()).toBe(200);
  expect((await request.get("/sitemap.xml")).status()).toBe(200);

  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toMatchObject({ status: "ok", database: "ok", securityConfiguration: "ok" });

  // The normal public admin/configuration URLs are deliberately not exposed.
  expect((await request.get("/admin")).status()).toBe(404);
  expect((await request.get("/configurar")).status()).toBe(404);
  expect((await request.get("/recuperar-conta")).status()).toBe(200);

  // A recovery request without a matching verified phone always gets the generic response.
  await page.goto("/recuperar-conta");
  await page.getByLabel("Telemóvel registado").first().fill("+244912345678");
  await page.getByRole("button", { name: "Enviar código SMS" }).click();
  await expect(page.getByText("Se existir uma conta ativa com este telemóvel verificado, enviaremos um código. Verifique as mensagens do telemóvel.")).toBeVisible();

  // Create the single owner through the private HMAC route; no second token is typed into the form.
  await page.goto(adminPath + "/setup");
  await expect(page.getByRole("heading", { name: "Criar conta do administrador" })).toBeVisible();
  await expect(page.getByText("ÁREA ADMINISTRATIVA · ACESSO RESTRITO")).toBeVisible();
  await expect(page.getByLabel("Token de configuração")).toHaveCount(0);
  await page.getByLabel("Nome", { exact: true }).fill("Owner E2E " + stamp);
  await page.getByLabel("Telemóvel ou e-mail").fill(ownerEmail);
  await page.getByLabel("Palavra-passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Criar administrador" }).click();
  await expect(page.getByRole("heading", { name: "Administração" })).toBeVisible();

  // The administrative layout is separate from the artist navigation and offers its own logout.
  await expect(page.locator(".app-header")).toHaveCount(0);
  await expect(page.locator(".bottom-nav")).toHaveCount(0);

  // Logout owner; register a normal artist account.
  await page.getByRole("button", { name: "Terminar sessão" }).click();
  await expect(page).toHaveURL(/\/entrar/);
  await page.goto("/criar-conta");
  await expect(page.getByRole("heading", { name: "Criar a tua conta" })).toBeVisible();
  await page.getByLabel("Nome", { exact: true }).fill("Artista E2E " + stamp);
  await page.getByLabel("Nome de utilizador").fill("@" + artistUsername);
  await page.getByLabel("Telemóvel ou e-mail").fill(artistEmail);
  await page.getByLabel("Palavra-passe", { exact: true }).fill(password);
  await page.getByLabel("Confirmar palavra-passe", { exact: true }).fill(password);
  await page.locator('input[name="termsAccepted"]').check();
  await page.getByLabel("Tipo de conta").selectOption("musico");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByRole("heading", { name: "Início", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Separadores do Início" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Para ti", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "A seguir", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Recentes", exact: true })).toBeVisible();
  await expect(page.locator(".home-left-rail, .home-right-rail")).toHaveCount(0);
  await expect(page.locator(".home-stories-section")).toBeVisible();
  await expect(page.getByRole("link", { name: "Criar história", exact: true })).toBeVisible();
  await expect(page.locator("details#publicar > summary")).toContainText("O que estás a pensar?");
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Início e publicações" }).getByRole("link", { name: "Criar publicação" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Histórias", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Pesquisar", exact: true })).toBeVisible();
  await expect(page.locator(".drawer-link.active")).toContainText("Para ti");
  await expect(page.locator('.drawer-head button[aria-label="Fechar menu"]')).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Menu" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Abrir menu" })).toBeFocused();
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.locator('.drawer-head button[aria-label="Fechar menu"]').click();
  await expect(page.getByRole("button", { name: "Abrir menu" })).toBeFocused();
  await expect(page.locator(".bottom-nav a")).toHaveCount(5);

  // Desktop navigation is separate from the mobile bottom bar and never exposes admin.
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.getByRole("navigation", { name: "Explorar" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Artistas", exact: true }).last()).toBeVisible();
  await expect(page.getByText("Área administrativa", { exact: true })).toHaveCount(0);
  await expect(page.locator(".bottom-nav")).toBeHidden();
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(page.locator(".bottom-nav a")).toHaveCount(5);

  await page.getByRole("link", { name: "Criar história", exact: true }).click();
  await expect(page).toHaveURL(/\/historias$/);
  await expect(page.getByRole("heading", { name: "Histórias", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "A tua história", exact: true })).toBeVisible();
  await page.goto("/");

  // Poesia e Texto são formatos escritos: nenhum input ou campo oculto de anexo pode existir.
  await page.locator("details#publicar > summary").click();
  await page.locator("label.chip").filter({ has: page.locator('input[name="kind"][value="poesia"]') }).click();
  await expect(page.getByLabel("Texto da poesia")).toBeVisible();
  await expect(page.locator('details#publicar input[type="file"]')).toHaveCount(0);
  await expect(page.locator('details#publicar input[name="mediaUrl"], details#publicar input[name="mediaKind"], details#publicar input[name="coverUrl"]')).toHaveCount(0);

  await page.locator("label.chip").filter({ has: page.locator('input[name="kind"][value="texto"]') }).click();
  await expect(page.getByLabel("Conteúdo do texto")).toBeVisible();
  await expect(page.locator('details#publicar input[type="file"]')).toHaveCount(0);
  await expect(page.locator('details#publicar input[name="mediaUrl"], details#publicar input[name="mediaKind"], details#publicar input[name="coverUrl"]')).toHaveCount(0);

  // A criação musical apresenta o campo de capa, sem o mostrar noutras publicações.
  await page.locator("label.chip").filter({ has: page.locator('input[name="kind"][value="musica"]') }).click();
  await expect(page.getByLabel("Capa da música (JPG ou PNG)")).toBeVisible();
  await page.locator("label.chip").filter({ has: page.locator('input[name="kind"][value="publicacao"]') }).click();
  await expect(page.getByLabel("Capa da música (JPG ou PNG)")).toHaveCount(0);
  await page.locator("details#publicar > summary").click();

  // O feed em telemóvel ocupa a largura do viewport, sem grelha desktop comprimida.
  const feedBounds = await page.locator("main.container.page").boundingBox();
  expect(feedBounds).not.toBeNull();
  expect(feedBounds!.x).toBeGreaterThanOrEqual(0);
  expect(feedBounds!.width).toBeGreaterThan(330);
  expect(feedBounds!.width).toBeLessThanOrEqual(360);
  await page.goto("/perfil");
  await expect(page).toHaveURL(/\/perfil\/[a-z0-9_]{3,30}$/);
  const registeredArtistUsername = new URL(page.url()).pathname.split("/").filter(Boolean).pop() ?? "";
  expect(registeredArtistUsername).toBe(artistUsername);
  await page.goto(`/perfil/${artistUsername}?tab=musicas`);
  await expect(page.getByRole("navigation", { name: "Separadores do perfil" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Músicas", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Sobre", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sobre", exact: true })).toBeVisible();
  await page.goto("/");

  // Social experiences must load for a freely registered account.
  await page.goto("/reels");
  await expect(page.getByRole("heading", { name: "Reels do Código Lírico" })).toBeVisible();
  await page.goto("/seguindo");
  await expect(page.getByRole("heading", { name: "A seguir" })).toBeVisible();
  await page.goto("/historias");
  await expect(page.getByRole("heading", { name: "Histórias", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "A tua história" })).toBeVisible();
  await page.goto("/estudio");
  await expect(page.getByRole("heading", { name: "Estúdio do Criador" })).toBeVisible();
  await page.goto("/preferencias-feed");
  await expect(page.getByRole("heading", { name: "Preferências do feed" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Repor recomendações" })).toBeDisabled();
  await page.goto("/");

  // Drafts must survive a reload on this device without publishing anything.
  await expect(page.locator("details#publicar")).not.toHaveAttribute("open");
  await page.locator("details#publicar > summary").click();
  await expect(page.locator("details#publicar")).toHaveAttribute("open");
  const draftTitle = "Rascunho E2E " + stamp;
  const draftBody = "Texto guardado localmente " + stamp;
  await page.context().setOffline(true);
  await page.getByLabel("Título").fill(draftTitle);
  await page.getByLabel("Texto da publicação").fill(draftBody);
  await expect(page.getByRole("status").filter({ hasText: "Rascunho guardado neste dispositivo" })).toBeVisible();
  await page.context().setOffline(false);
  await page.reload();
  await expect(page.locator("details#publicar")).not.toHaveAttribute("open");
  await page.locator("details#publicar > summary").click();
  await expect(page.getByLabel("Título")).toHaveValue(draftTitle);
  await expect(page.getByLabel("Texto da publicação")).toHaveValue(draftBody);
  await page.getByRole("button", { name: "Limpar rascunho" }).click();
  await expect(page.getByLabel("Título")).toHaveValue("");
  await expect(page.getByLabel("Texto da publicação")).toHaveValue("");
  await expect(page.getByRole("button", { name: "Limpar rascunho" })).toHaveCount(0);

  // Publishing still uses the normal Server Action.
  await expect(page.locator("details#publicar")).toHaveAttribute("open");
  await page.getByLabel("Texto da publicação").fill(postBody);
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Publicado.", { exact: true })).toBeVisible();
  const postCard = page.locator("article.post").filter({ hasText: postBody });
  await expect(postCard).toBeVisible();
  await expect(postCard.locator(".creator-identity")).toBeVisible();
  await expect(postCard.locator(".creator-meta-handle")).toHaveCount(0);
  await expect(postCard.locator(".creator-display-name")).toHaveText("Artista E2E " + stamp);
  await expect(postCard.locator(".creator-meta-type")).toHaveText("Músico");
  await expect(postCard.locator(".post-kind-badge")).toHaveText("Publicação");

  // O autor pode editar título/texto/link; a alteração é persistida no servidor.
  await postCard.getByRole("button", { name: "Mais opções" }).click();
  await page.getByRole("menuitem", { name: "Editar", exact: true }).click();
  await page.getByLabel("Título da publicação").fill("Título E2E " + stamp);
  await page.getByRole("button", { name: "Guardar alterações" }).click();
  await expect(postCard.getByText("Título E2E " + stamp, { exact: true })).toBeVisible();
  await expect(postCard.locator(".dropdown")).toHaveCount(0);

  // Touch interaction: a short tap likes immediately without opening the picker.
  const reactionTrigger = postCard.locator(".reaction-trigger");
  await reactionTrigger.evaluate(async (element) => {
    const target = element as HTMLButtonElement;
    const rect = target.getBoundingClientRect();
    const point = { pointerId: 81, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: rect.x + 12, clientY: rect.y + 12 };
    target.dispatchEvent(new PointerEvent("pointerdown", { ...point, bubbles: true }));
    await new Promise((resolve) => window.setTimeout(resolve, 140));
    target.dispatchEvent(new PointerEvent("pointerup", { ...point, buttons: 0, bubbles: true }));
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
  await expect(reactionTrigger).toContainText("Gostei");
  await expect(reactionTrigger).toBeEnabled();
  await expect(page.getByRole("menuitem", { name: "Adoro", exact: true })).toHaveCount(0);

  // A brief 280ms hold opens the picker; release must not also toggle the default reaction.
  await reactionTrigger.evaluate(async (element) => {
    const target = element as HTMLButtonElement;
    const rect = target.getBoundingClientRect();
    const point = { pointerId: 82, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: rect.x + 12, clientY: rect.y + 12 };
    target.dispatchEvent(new PointerEvent("pointerdown", { ...point, bubbles: true }));
    await new Promise((resolve) => window.setTimeout(resolve, 320));
    target.dispatchEvent(new PointerEvent("pointerup", { ...point, buttons: 0, bubbles: true }));
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
  await expect(page.getByRole("menuitem", { name: "Adoro", exact: true })).toBeVisible();
  await page.getByRole("menuitem", { name: "Adoro", exact: true }).click();
  await expect(reactionTrigger).toBeEnabled();
  await expect(reactionTrigger).toContainText("Adoro");

  // Moving the finger cancels the long press so scrolling never opens the picker accidentally.
  await reactionTrigger.evaluate(async (element) => {
    const target = element as HTMLButtonElement;
    const rect = target.getBoundingClientRect();
    const point = { pointerId: 83, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: rect.x + 12, clientY: rect.y + 12 };
    target.dispatchEvent(new PointerEvent("pointerdown", { ...point, bubbles: true }));
    target.dispatchEvent(new PointerEvent("pointermove", { ...point, clientX: rect.x + 35, bubbles: true }));
    await new Promise((resolve) => window.setTimeout(resolve, 390));
    target.dispatchEvent(new PointerEvent("pointercancel", { ...point, buttons: 0, bubbles: true }));
  });
  await expect(page.getByRole("menuitem", { name: "Apoio", exact: true })).toHaveCount(0);

  // Use a real wheel gesture and confirm scroll position before testing auto-hide.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(80);
  await page.mouse.move(190, 420);
  await page.mouse.wheel(0, 600);
  await page.waitForFunction(() => window.scrollY > 88);
  await page.waitForFunction(() => document.querySelector(".scroll-chrome")?.classList.contains("is-hidden"));
  await expect(page.locator(".app-header")).toHaveCSS("transform", /matrix/);
  await expect(page.locator(".scroll-chrome")).not.toHaveClass(/is-hidden/, { timeout: 2_000 });

  // All six reaction types use the same component and persisted reaction row.
  for (const reaction of ["Gostei", "Adoro", "Apoio", "Haha", "Uau", "Triste"]) {
    const trigger = postCard.locator(".reaction-trigger");
    if (!(await trigger.innerText()).includes(reaction)) {
      await page.mouse.move(0, 0);
      await trigger.hover();
      const reactionOption = page.getByRole("menuitem", { name: reaction, exact: true });
      await expect(reactionOption).toBeVisible();
      await reactionOption.click();
    }
    await expect(trigger).toContainText(reaction);
  }

  // Reload proves the selected reaction persisted; its aggregate remains one row after six changes.
  await page.reload();
  await expect(postCard.locator(".reaction-trigger")).toContainText("Triste");
  await expect(postCard.locator(".summary > span").first()).toContainText("1");

  // Os contadores públicos do perfil reflectem os conteúdos e reacções do mesmo utilizador.
  const detailHref = await postCard.getByRole("link", { name: "Comentar" }).getAttribute("href");
  await page.goto(`/perfil/${registeredArtistUsername}`);
  const stats = page.locator(".profile-card .stats .stat");
  await expect(stats.nth(0).locator("strong")).toHaveText("1");
  await expect(stats.nth(3).locator("strong")).toHaveText("1");
  await page.goto(detailHref!);

  // Read and comment on the full publication page.
  await page.getByRole("link", { name: "Comentar" }).click();
  await expect(page.getByRole("heading", { name: /Comentários/ })).toBeVisible();
  detailPath.value = new URL(page.url()).pathname;
  const commentBox = page.locator('section[aria-label="Comentários"]').getByRole("textbox", { name: "Comentário" }).first();
  await expect(commentBox).toBeVisible();
  await commentBox.fill(commentBody);
  await page.locator('section[aria-label="Comentários"]').getByRole("button", { name: "Comentar" }).click();
  await expect(page.getByText(commentBody, { exact: true })).toBeVisible();

  // A separate, non-staff account reports the publication.
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.getByRole("button", { name: "Terminar sessão" }).click();
  await expect(page).toHaveURL(/\/entrar/);
  await page.goto("/criar-conta");
  await page.getByLabel("Nome", { exact: true }).fill("Visitante E2E " + stamp);
  await page.getByLabel("Nome de utilizador").fill(viewerUsername);
  await page.getByLabel("Telemóvel ou e-mail").fill(viewerEmail);
  await page.getByLabel("Palavra-passe", { exact: true }).fill(password);
  await page.getByLabel("Confirmar palavra-passe", { exact: true }).fill(password);
  await page.locator('input[name="termsAccepted"]').check();
  await page.getByLabel("Tipo de conta").selectOption("visitante");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByRole("heading", { name: "Início", exact: true })).toBeVisible();

  // Send a real direct message from the visitor account to the registered artist.
  const firstMessage = "Mensagem E2E do visitante " + stamp;
  const replyMessage = "Resposta E2E do artista " + stamp;
  await page.goto("/mensagens");
  await page.locator("details.inbox-new-conversation > summary[aria-label='Nova conversa']").click();
  await expect(page.locator("details.inbox-new-conversation")).toHaveAttribute("open", "");
  await page.getByLabel("Nome de utilizador da pessoa").fill(artistUsername);
  await page.getByLabel("Tipo").selectOption("direta");
  await page.getByRole("button", { name: "Abrir conversa" }).click();
  await expect(page.getByRole("heading", { name: "Artista E2E " + stamp })).toBeVisible();
  await page.getByRole("textbox", { name: "Mensagem" }).fill(firstMessage);
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("Enviada.", { exact: true })).toBeVisible();
  // Server Actions update the persisted thread; reload to assert database persistence.
  await page.reload();
  await expect(page.locator(".thread .bubble").filter({ hasText: firstMessage })).toBeVisible();

  // The recipient signs in, reads the persisted message and sends a reply.
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.getByRole("button", { name: "Terminar sessão" }).click();
  await expect(page).toHaveURL(/\/entrar/);
  await page.getByLabel("Telemóvel ou e-mail").fill(artistEmail);
  await page.getByLabel("Palavra-passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Início", exact: true })).toBeVisible();
  await page.goto("/mensagens");
  await page.getByRole("link", { name: new RegExp("Visitante E2E " + stamp) }).click();
  await expect(page.locator(".thread .bubble").filter({ hasText: firstMessage })).toBeVisible();
  await page.getByRole("textbox", { name: "Mensagem" }).fill(replyMessage);
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByText("Enviada.", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator(".thread .bubble").filter({ hasText: replyMessage })).toBeVisible();

  // Return to the viewer account for the existing report-flow test.
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.getByRole("button", { name: "Terminar sessão" }).click();
  await expect(page).toHaveURL(/\/entrar/);
  await page.getByLabel("Telemóvel ou e-mail").fill(viewerEmail);
  await page.getByLabel("Palavra-passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Início", exact: true })).toBeVisible();

  await page.goto(detailPath.value);
  await page.getByRole("button", { name: "Mais opções" }).click();
  await expect(page.getByRole("menuitem", { name: "Editar", exact: true })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Denunciar" }).click();
  await page.getByLabel("Motivo").selectOption("spam");
  await page.getByLabel("Detalhes (opcional)").fill("Denúncia de teste automatizado " + stamp);
  await page.getByRole("button", { name: "Enviar à equipa Código Lírico" }).click();
  await expect(page.getByText("Denúncia enviada à equipa Código Lírico. A equipa vai analisar.", { exact: true })).toBeVisible();

  // Owner signs back in and handles the report using the private URL.
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await page.getByRole("button", { name: "Terminar sessão" }).click();
  await expect(page).toHaveURL(/\/entrar/);
  await page.getByLabel("Telemóvel ou e-mail").fill(ownerEmail);
  await page.getByLabel("Palavra-passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Administração", exact: true })).toBeVisible();
  await page.goto(adminPath);
  await expect(page.getByRole("heading", { name: "Administração" })).toBeVisible();
  await expect(page.getByText("CENTRO DE CONTROLO · ÁREA ADMINISTRATIVA")).toBeVisible();
  await expect(page.locator(".admin-console-header")).toBeVisible();
  await expect(page.locator(".app-header")).toHaveCount(0);
  await expect(page.locator(".bottom-nav")).toHaveCount(0);
  await page.getByRole("link", { name: "Denúncias" }).click();
  const reportCard = page.locator("li.card").filter({ hasText: "Spam ou engano" });
  await expect(reportCard).toBeVisible();
  await reportCard.getByRole("button", { name: "Resolver" }).click();
  await page.goto(adminPath + "?seccao=denuncias&estado=fechadas");
  await expect(page.getByText("resolvida", { exact: true })).toBeVisible();

  // The single-owner setup route is closed after the first owner was created.
  await page.goto(adminPath + "/setup");
  await expect(page.getByRole("heading", { name: "Administrador já configurado" })).toBeVisible();

  // Device-local data saver survives reload and does not send any extra network request.
  await page.goto("/definicoes");
  await page.getByRole("button", { name: "Ativar poupança de dados" }).click();
  await expect(page.getByRole("button", { name: "Desativar poupança de dados" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Desativar poupança de dados" })).toBeVisible();
  await page.getByRole("button", { name: "Desativar poupança de dados" }).click();

  // Preferences persist in PostgreSQL; no external SMS or paid service is called for an unknown number.
  await page.goto("/definicoes");
  await expect(page.getByRole("heading", { name: "Notificações e som" })).toBeVisible();
  const soundCheckbox = page.getByLabel("Som quando chega uma nova notificação");
  await soundCheckbox.check();
  await page.getByRole("button", { name: "Guardar preferências" }).click();
  await expect(page.getByText("Preferências de notificação guardadas.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Ativar e testar som" }).click();

  // PWA manifest and service worker are actually served and registered.
  const manifestResponse = await request.get("/manifest.webmanifest");
  expect(manifestResponse.status()).toBe(200);
  const manifest = await manifestResponse.json();
  expect(manifest.display).toBe("standalone");
  const workerResponse = await request.get("/sw.js");
  expect(workerResponse.status()).toBe(200);
  expect(await workerResponse.text()).toContain("const CACHE_NAME = CACHE_PREFIX + \"v8\";");

  // Mini-admin accounts have their own credentials and only the permissions assigned by the owner.
  const miniEmail = "mini-admin-" + stamp + "@example.test";
  const miniPassword = "Mini-E2E-Password-2026!Safe";
  await page.goto(adminPath);
  await page.getByRole("link", { name: "Equipa", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Equipa", exact: true })).toBeVisible();
  const miniAdminPanel = page.locator("details.card").filter({
    has: page.locator("summary").filter({ hasText: "Criar mini-administrador" }),
  });
  await miniAdminPanel.locator("summary").click();
  await miniAdminPanel.getByLabel("Nome público").fill("Mini E2E " + stamp);
  await miniAdminPanel.getByLabel("Telemóvel ou e-mail para iniciar sessão").fill(miniEmail);
  await miniAdminPanel.getByLabel("Palavra-passe inicial (mínimo 8 caracteres)").fill(miniPassword);
  await miniAdminPanel.locator('input[name="permissions"][value="moderar_conteudo"]').check();
  await miniAdminPanel.getByLabel("Confirme a sua palavra-passe").fill(password);
  await miniAdminPanel.getByRole("button", { name: "Criar mini-administrador" }).click();
  await expect(miniAdminPanel.getByText("Mini-administrador criado. O acesso usa o telemóvel/e-mail e a palavra-passe definidos.", { exact: true })).toBeVisible();

  // Team accounts see an institutional channel, not a private-message inbox.
  await page.getByRole("button", { name: "Terminar sessão" }).click();
  await expect(page).toHaveURL(/\/entrar/);
  await page.getByLabel("Telemóvel ou e-mail").fill(miniEmail);
  await page.getByLabel("Palavra-passe", { exact: true }).fill(miniPassword);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Início", exact: true })).toBeVisible();
  await page.goto("/mensagens");
  await expect(page.getByRole("heading", { name: "Comunicação do Código Lírico" })).toBeVisible();
  await expect(page.getByText("A equipa não recebe mensagens privadas")).toBeVisible();
  await expect(page.locator("details.inbox-new-conversation")).toHaveCount(0);
  await page.goto(adminPath);
  await expect(page.getByRole("heading", { name: "Administração" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Equipa", exact: true })).toHaveCount(0);

  await expect.poll(async () => page.evaluate(async () => Boolean(await navigator.serviceWorker.getRegistration("/")))).toBe(true);
});
