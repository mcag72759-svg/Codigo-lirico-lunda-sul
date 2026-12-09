import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { isSiteMaintenanceEnabled } from "@/lib/site-state";
import { getArtistSession } from "@/lib/security/artist-session";

export const runtime = "nodejs";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MEDIA_TYPES = [...IMAGE_TYPES, "audio/mpeg", "audio/mp4", "audio/wav", "audio/x-wav", "audio/ogg", "video/mp4", "video/webm"];
const PROFILE_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
const MEDIA_MAX_BYTES = 200 * 1024 * 1024;

export async function POST(request: Request) {
  if (await isSiteMaintenanceEnabled()) {
    return NextResponse.json({ error: "O Código Lírico está em manutenção." }, { status: 503 });
  }

  const artist = await getArtistSession();
  if (!artist) return NextResponse.json({ error: "Inicia sessão como artista para enviar ficheiros." }, { status: 401 });

  let body: HandleUploadBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido de upload inválido." }, { status: 400 });
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        let purpose = "media";
        if (typeof clientPayload === "string") {
          try {
            const parsed = JSON.parse(clientPayload) as { purpose?: unknown };
            if (parsed.purpose === "avatar" || parsed.purpose === "cover") purpose = parsed.purpose;
          } catch {
            return { allowedContentTypes: [], maximumSizeInBytes: 0 };
          }
        }

        const isProfileImage = purpose === "avatar" || purpose === "cover";
        return {
          allowedContentTypes: isProfileImage ? IMAGE_TYPES : MEDIA_TYPES,
          maximumSizeInBytes: isProfileImage ? PROFILE_IMAGE_MAX_BYTES : MEDIA_MAX_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ applicationId: artist.applicationId, purpose }),
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(jsonResponse);
  } catch {
    return NextResponse.json({ error: "Não foi possível concluir o envio do ficheiro." }, { status: 400 });
  }
}
