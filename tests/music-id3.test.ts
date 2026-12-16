import { describe, expect, it } from "vitest";
import { createMp3WithCover, safeMusicFilename } from "@/lib/music/id3";

function tagBody(file: Buffer): Buffer {
  expect(file.toString("ascii", 0, 3)).toBe("ID3");
  expect(file[3]).toBe(3);
  const size = ((file[6] & 0x7f) << 21) | ((file[7] & 0x7f) << 14) | ((file[8] & 0x7f) << 7) | (file[9] & 0x7f);
  return file.subarray(10, 10 + size);
}

describe("download MP3 com capa incorporada", () => {
  it("cria etiqueta ID3v2.3 com título, artista e imagem frontal", () => {
    const audio = Buffer.from("AUDIO-FRAME-DATA");
    const cover = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
    const result = createMp3WithCover(audio, cover, "image/jpeg", {
      title: "Canção da Lunda",
      artist: "MC AG",
    });
    const body = tagBody(result);
    expect(body.toString("ascii")).toContain("TIT2");
    expect(body.toString("ascii")).toContain("TPE1");
    expect(body.toString("ascii")).toContain("APIC");
    expect(body.toString("ascii")).toContain("image/jpeg");
    expect(body.includes(cover)).toBe(true);
    expect(result.subarray(result.length - audio.length).equals(audio)).toBe(true);
  });

  it("substitui etiquetas anteriores em vez de acumular capas antigas", () => {
    const audio = Buffer.from("AUDIO-FRAME-DATA");
    const old = createMp3WithCover(audio, Buffer.from("old-cover"), "image/png", { title: "Antiga", artist: "MC AG" });
    const latestCover = Buffer.from("new-cover-bytes");
    const updated = createMp3WithCover(old, latestCover, "image/png", { title: "Nova", artist: "MC AG" });
    const body = tagBody(updated);
    expect(body.includes(Buffer.from("old-cover"))).toBe(false);
    expect(body.includes(latestCover)).toBe(true);
    expect(updated.includes(Buffer.from("AUDIO-FRAME-DATA"))).toBe(true);
  });

  it("remove caracteres problemáticos do nome de transferência", () => {
    expect(safeMusicFilename("Canção / nova", "MC AG")).toBe("MC_AG - Cancao__nova.mp3");
  });
});
