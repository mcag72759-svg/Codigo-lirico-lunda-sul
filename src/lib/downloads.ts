/**
 * Builds a safe, explicit download URL for public media.
 * Vercel Blob honours ?download=1 and returns Content-Disposition: attachment.
 * External HTTPS files keep their original URL.
 */
export function getPublicDownloadUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:") return "";
    const hostname = url.hostname.toLowerCase();
    if (hostname === "blob.vercel-storage.com" || hostname.endsWith(".blob.vercel-storage.com")) {
      url.searchParams.set("download", "1");
    }
    return url.toString();
  } catch {
    return "";
  }
}
