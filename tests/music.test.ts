import { describe, expect, it } from "vitest";
import NodeID3 from "node-id3";
import { isValidMp3Signature, readJpegDimensions, safeMusicFilename } from "@/lib/music";

describe("publicação de música", () => {
  it("gera o nome de download pedido e remove caracteres inválidos", () => {
    expect(safeMusicFilename("Minha: Música/ao vivo", "MC AG?")).toBe("Minha Música ao vivo - MC AG.mp3");
    expect(safeMusicFilename("D'África", "EiGi")).toBe("D'África - EiGi.mp3");
  });

  it("reconhece apenas assinaturas MP3 conhecidas", () => {
    expect(isValidMp3Signature(Buffer.from("ID3\u0004\u0000\u0000"))).toBe(true);
    expect(isValidMp3Signature(Buffer.from([0xff, 0xfb, 0x90, 0x64]))).toBe(true);
    expect(isValidMp3Signature(Buffer.from("WAVE"))).toBe(false);
  });

  it("lê dimensões JPEG e rejeita ficheiros que não são JPEG", () => {
    const jpeg = Buffer.from([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08,
      0x02, 0x58, 0x02, 0x58, 0x03, 0x01, 0x11,
      0x00, 0x02, 0x11, 0x00, 0x03, 0x11, 0x00,
      0xff, 0xd9,
    ]);
    expect(readJpegDimensions(jpeg)).toEqual({ width: 600, height: 600 });
    expect(readJpegDimensions(Buffer.from("PNG"))).toBeNull();
  });

  it("escreve e lê etiquetas ID3 no MP3 final", () => {
    const audio = Buffer.from([0xff, 0xfb, 0x90, 0x64, ...new Array(128).fill(0)]);
    const cover = Buffer.from([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08,
      0x02, 0x58, 0x02, 0x58, 0x03, 0x01, 0x11,
      0x00, 0x02, 0x11, 0x00, 0x03, 0x11, 0x00,
      0xff, 0xd9,
    ]);
    const tagged = NodeID3.write({
      title: "Ainda de Pé",
      artist: "MC AG",
      album: "Código Lírico",
      year: "2026",
      genre: "Rap",
      trackNumber: "3",
      image: {
        mime: "image/jpeg",
        type: { id: 3 },
        description: "Capa frontal",
        imageBuffer: cover,
      },
    }, audio);
    expect(Buffer.isBuffer(tagged)).toBe(true);
    if (!Buffer.isBuffer(tagged)) throw new Error("O MP3 não recebeu etiquetas ID3.");
    const read = NodeID3.read(tagged);
    expect(read.title).toBe("Ainda de Pé");
    expect(read.artist).toBe("MC AG");
    expect(read.album).toBe("Código Lírico");
    expect(read.year).toBe("2026");
    expect(read.genre).toBe("Rap");
    expect(read.trackNumber).toBe("3");
    const imageTag = read.image;
    if (!imageTag || typeof imageTag === "string") {
      throw new Error("A capa frontal APIC não foi encontrada.");
    }
    expect(imageTag.mime).toBe("image/jpeg");
    expect(imageTag.type.id).toBe(3);
    expect(imageTag.imageBuffer.equals(cover)).toBe(true);
  });
});
