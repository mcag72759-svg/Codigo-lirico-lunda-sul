import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({ limit: vi.fn() }));

vi.mock("@/db/client", () => ({
  getDb: () => ({
    select: () => ({
      from: () => ({
        innerJoin: () => ({
          where: () => ({ limit: dbMocks.limit }),
        }),
      }),
    }),
  }),
}));

import { GET } from "@/app/api/music/[postId]/download/route";

const postId = "123e4567-e89b-12d3-a456-426614174000";
const audioUrl = "https://clls-test.public.blob.vercel-storage.com/faixa.mp3";
const coverUrl = "https://clls-test.public.blob.vercel-storage.com/capa.jpg";
const artistAvatarUrl = "https://clls-test.public.blob.vercel-storage.com/avatar.png";
const audio = Buffer.from("MPEG-FRAME-DATA-TEST");
const cover = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
const artistAvatar = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function tagBody(file: Buffer): Buffer {
  expect(file.toString("ascii", 0, 3)).toBe("ID3");
  expect(file[3]).toBe(3);
  const size =
    ((file[6] & 0x7f) << 21) |
    ((file[7] & 0x7f) << 14) |
    ((file[8] & 0x7f) << 7) |
    (file[9] & 0x7f);
  return file.subarray(10, 10 + size);
}

describe("rota de descarga musical", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    dbMocks.limit.mockReset().mockResolvedValue([{
      title: "Canção da Lunda",
      mediaUrl: audioUrl,
      mediaKind: "audio",
      coverUrl,
      artistName: "MC AG",
    }]);

    fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === audioUrl) {
        return new Response(audio, { headers: { "content-type": "audio/mpeg" } });
      }
      if (url === coverUrl) {
        return new Response(cover, { headers: { "content-type": "image/jpeg" } });
      }
      if (url === artistAvatarUrl) {
        return new Response(artistAvatar, { headers: { "content-type": "image/png" } });
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("entrega um MP3 descarregável com a capa frontal dentro do próprio ficheiro", async () => {
    const response = await GET(
      new Request("https://codigo-lirico.test/api/music/" + postId + "/download"),
      { params: Promise.resolve({ postId }) },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("audio/mpeg");
    expect(response.headers.get("content-disposition")).toContain(".mp3");

    const output = Buffer.from(await response.arrayBuffer());
    const metadata = tagBody(output);
    expect(metadata.toString("ascii")).toContain("TIT2");
    expect(metadata.toString("ascii")).toContain("TPE1");
    expect(metadata.toString("ascii")).toContain("APIC");
    expect(metadata.toString("ascii")).toContain("image/jpeg");
    expect(metadata.includes(cover)).toBe(true);
    expect(output.subarray(output.length - audio.length).equals(audio)).toBe(true);
  });

  it("usa a imagem pública do artista como capa quando a faixa não tem arte própria", async () => {
    // A consulta devolve COALESCE(cover_url, avatar_url) como coverUrl.
    dbMocks.limit.mockResolvedValueOnce([{
      title: "Ainda olhas pra trás",
      mediaUrl: audioUrl,
      mediaKind: "audio",
      coverUrl: artistAvatarUrl,
      artistName: "MC AG EIGI",
    }]);

    const response = await GET(
      new Request("https://codigo-lirico.test/api/music/" + postId + "/download"),
      { params: Promise.resolve({ postId }) },
    );

    expect(response.status).toBe(200);
    const output = Buffer.from(await response.arrayBuffer());
    const metadata = tagBody(output);
    expect(metadata.toString("ascii")).toContain("APIC");
    expect(metadata.toString("ascii")).toContain("image/png");
    expect(metadata.includes(artistAvatar)).toBe(true);
  });

  it("recusa a descarga apenas quando não há capa nem imagem pública do artista", async () => {
    dbMocks.limit.mockResolvedValueOnce([{
      title: "Sem arte e sem avatar",
      mediaUrl: audioUrl,
      mediaKind: "audio",
      coverUrl: null,
      artistName: "MC AG",
    }]);

    const response = await GET(
      new Request("https://codigo-lirico.test/api/music/" + postId + "/download"),
      { params: Promise.resolve({ postId }) },
    );

    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
