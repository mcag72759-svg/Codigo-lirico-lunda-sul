export type Mp3Id3Metadata = {
  title: string;
  artist: string;
  album?: string;
};

function synchsafe(size: number): Buffer {
  if (!Number.isSafeInteger(size) || size < 0 || size > 0x0fffffff) {
    throw new RangeError("ID3 tag is too large.");
  }
  return Buffer.from([
    (size >> 21) & 0x7f,
    (size >> 14) & 0x7f,
    (size >> 7) & 0x7f,
    size & 0x7f,
  ]);
}

function frame(id: string, payload: Buffer): Buffer {
  if (!/^[A-Z0-9]{4}$/.test(id)) throw new Error("Invalid ID3 frame identifier.");
  const header = Buffer.alloc(10);
  header.write(id, 0, 4, "ascii");
  header.writeUInt32BE(payload.length, 4);
  return Buffer.concat([header, payload]);
}

function textFrame(id: "TIT2" | "TPE1" | "TALB", value: string): Buffer {
  // ID3v2.3 encoding 1 = UTF-16 with BOM (works with Portuguese accents).
  const text = Buffer.from(value.slice(0, 200), "utf16le");
  return frame(id, Buffer.concat([Buffer.from([1, 0xff, 0xfe]), text]));
}

function stripExistingId3v2(audio: Buffer): Buffer {
  if (audio.length < 10 || audio.toString("ascii", 0, 3) !== "ID3") return audio;
  const size =
    ((audio[6] & 0x7f) << 21) |
    ((audio[7] & 0x7f) << 14) |
    ((audio[8] & 0x7f) << 7) |
    (audio[9] & 0x7f);
  const footerSize = (audio[5] & 0x10) !== 0 ? 10 : 0;
  const offset = 10 + size + footerSize;
  return offset <= audio.length ? audio.subarray(offset) : audio;
}

function stripTrailingId3v1(audio: Buffer): Buffer {
  return audio.length >= 128 && audio.toString("ascii", audio.length - 128, audio.length - 125) === "TAG"
    ? audio.subarray(0, audio.length - 128)
    : audio;
}

export function createMp3WithCover(
  originalAudio: Buffer,
  cover: Buffer,
  coverMime: "image/jpeg" | "image/png",
  metadata: Mp3Id3Metadata,
): Buffer {
  if (originalAudio.length < 4 || cover.length === 0) {
    throw new Error("Audio or cover is empty.");
  }
  const pictureMime = Buffer.from(coverMime, "ascii");
  // APIC: ISO-8859-1 description, front-cover type (3), empty description, image bytes.
  const picturePayload = Buffer.concat([
    Buffer.from([0]),
    pictureMime,
    Buffer.from([0, 3, 0]),
    cover,
  ]);
  const frames = [
    textFrame("TIT2", metadata.title || "Faixa de música"),
    textFrame("TPE1", metadata.artist || "Artista independente"),
    textFrame("TALB", metadata.album || "Código Lírico Lunda Sul"),
    frame("APIC", picturePayload),
  ];
  const body = Buffer.concat(frames);
  const header = Buffer.concat([
    Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x00]),
    synchsafe(body.length),
  ]);
  const cleanAudio = stripTrailingId3v1(stripExistingId3v2(originalAudio));
  return Buffer.concat([header, body, cleanAudio]);
}

export function safeMusicFilename(title: string, artist: string): string {
  const clean = (value: string) => value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 _-]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, 60);
  const base = [clean(artist), clean(title)].filter(Boolean).join(" - ") || "codigo-lirico";
  return `${base}.mp3`;
}
