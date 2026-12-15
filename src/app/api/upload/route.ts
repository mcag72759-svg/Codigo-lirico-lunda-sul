import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getCurrentUser } from "@/lib/auth/session";
import { UPLOAD_RULES, type MediaKind } from "@/lib/constants";
import { isSameOrigin } from "@/lib/security/same-origin";

export const dynamic = "force-dynamic";

const KINDS = Object.keys(UPLOAD_RULES) as MediaKind[];

type UploadPurpose = "music-source" | "music-cover" | null;
type UploadPayload = { kind?: unknown; purpose?: unknown };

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

        const { kind, purpose } = parsePayload(clientPayload);
        if (purpose === "music-source") {
          if (kind !== "audio" || !pathname.startsWith(`${user.id}/music/sources/`) || !pathname.toLowerCase().endsWith(".mp3")) {
            throw new Error("O áudio tem de ser MP3 e pertencer à tua conta.");
          }
          return {
            allowedContentTypes: ["audio/mpeg"],
            maximumSizeInBytes: UPLOAD_RULES.audio.maxBytes,
            addRandomSuffix: false,
            tokenPayload: JSON.stringify({ userId: user.id, kind, purpose }),
          };
        }

        if (purpose === "music-cover") {
          if (kind !== "imagem" || !pathname.startsWith(`${user.id}/music/covers/`) || !pathname.toLowerCase().endsWith(".jpg")) {
            throw new Error("A capa tem de ser uma imagem JPEG da tua conta.");
          }
          return {
            allowedContentTypes: ["image/jpeg"],
            maximumSizeInBytes: 10 * 1024 * 1024,
            addRandomSuffix: false,
            tokenPayload: JSON.stringify({ userId: user.id, kind, purpose }),
          };
        }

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

function parsePayload(payload: string | null): { kind: MediaKind; purpose: UploadPurpose } {
  let parsed: UploadPayload;
  try {
    parsed = JSON.parse(payload ?? "{}") as UploadPayload;
  } catch {
    throw new Error("Tipo de ficheiro inválido.");
  }

  if (typeof parsed.kind !== "string" || !(KINDS as string[]).includes(parsed.kind)) {
    throw new Error("Tipo de ficheiro inválido.");
  }

  const purpose = parsed.purpose === undefined ? null : parsed.purpose;
  if (purpose !== null && purpose !== "music-source" && purpose !== "music-cover") {
    throw new Error("Finalidade de envio inválida.");
  }

  return { kind: parsed.kind as MediaKind, purpose };
}
