import { describe, expect, it } from "vitest";
import { isStoredMediaUrl, mediaKindFromMime } from "@/lib/media";
describe("tipos de ficheiro", () => {
  it("classifica o tipo MIME no tipo de média do projeto", () => {
    expect(mediaKindFromMime("image/png")).toBe("imagem");
    expect(mediaKindFromMime("video/mp4")).toBe("video");
    expect(mediaKindFromMime("audio/mpeg")).toBe("audio");
    expect(mediaKindFromMime("application/pdf")).toBe("documento");
    expect(mediaKindFromMime("application/x-msdownload")).toBeNull();
  });
  it("aceita apenas URLs HTTPS do armazenamento do Vercel Blob", () => {
    expect(isStoredMediaUrl("https://abc123.public.blob.vercel-storage.com/x/y.png")).toBe(true);
    expect(isStoredMediaUrl("http://abc123.public.blob.vercel-storage.com/x.png")).toBe(false);
    expect(isStoredMediaUrl("https://exemplo.com/imagem.png")).toBe(false);
    expect(isStoredMediaUrl("não é url")).toBe(false);
  });
});
