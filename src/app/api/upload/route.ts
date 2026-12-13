import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getCurrentUser } from "@/lib/auth/session";
import { UPLOAD_RULES, type MediaKind } from "@/lib/constants";
import { isSameOrigin } from "@/lib/security/same-origin";

export const dynamic = "force-dynamic";

const KINDS = Object.keys(UPLOAD_RULES) as MediaKind[];

// Upload direto do browser para o Vercel Blob. O servidor só emite o token depois de validar
// a sessão, o caminho (começa pelo id do utilizador), o tipo de ficheiro e o tamanho.
export async function POST(request: Request): Promise<Response> {
  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  }

  if (body.type === "blob.generate-client-token" && !isSameOrigin(request)) {
    return Response.json({ error: "Origem não permitida." }, { status: 403 });
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const user = await getCurrentUser();
        if (!user) throw new Error("Inicie sessão para enviar ficheiros.");
        if (!pathname.startsWith(`${user.id}/`)) throw new Error("Caminho de ficheiro inválido.");

        const kind = parseKind(clientPayload);
        const rule = UPLOAD_RULES[kind];
        return {
          allowedContentTypes: [...rule.types],
          maximumSizeInBytes: rule.maxBytes,
          addRandomSuffix: false,
          tokenPayload: JSON.stringify({ userId: user.id, kind }),
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Não foi possível enviar o ficheiro.";
    return Response.json({ error: message }, { status: 400 });
  }
}

function parseKind(payload: string | null): MediaKind {
  try {
    const parsed = JSON.parse(payload ?? "{}") as { kind?: unknown };
    if (typeof parsed.kind === "string" && (KINDS as string[]).includes(parsed.kind)) {
      return parsed.kind as MediaKind;
    }
  } catch {
    // payload inválido: tratado abaixo
  }
  throw new Error("Tipo de ficheiro inválido.");
}
