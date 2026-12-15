export function safeMusicFilename(title: string, artist: string): string {
  const clean = (value: string) => value.normalize("NFC")
    .replace(/[\u0000-\u001f\u007f\/\\<>:"|?*]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100) || "Música";
  return `${clean(title)} - ${clean(artist)}.mp3`;
}

export function isValidMp3Signature(buffer: Uint8Array): boolean {
  if (buffer.length < 4) return false;
  if (buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33) return true;
  return buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0;
}

export function readJpegDimensions(buffer: Uint8Array): { width: number; height: number } | null {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) { offset += 1; continue; }
    const marker = buffer[offset + 1];
    const length = (buffer[offset + 2] << 8) | buffer[offset + 3];
    if (length < 2 || offset + 2 + length > buffer.length) return null;
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      return {
        height: (buffer[offset + 5] << 8) | buffer[offset + 6],
        width: (buffer[offset + 7] << 8) | buffer[offset + 8],
      };
    }
    offset += 2 + length;
  }
  return null;
}
