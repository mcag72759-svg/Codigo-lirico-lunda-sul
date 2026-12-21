import Image from "next/image";

type LinkPreviewData = { url: string; host: string; title: string; thumbnail?: string };

function unwrapAndClean(raw: string): URL | null {
  try {
    let url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const host = url.hostname.toLowerCase();
      const isGoogleRedirect = (host === "google.com" || host === "www.google.com")
        && url.pathname === "/url";
      if (!isGoogleRedirect) break;
      const target = url.searchParams.get("url") || url.searchParams.get("q");
      if (!target) break;
      const next = new URL(target);
      if (next.protocol !== "https:" && next.protocol !== "http:") return null;
      url = next;
    }

    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|gclid$|dclid$|fbclid$|mc_cid$|mc_eid$|ref$|source$|feature$|si$)/i.test(key)) {
        url.searchParams.delete(key);
      }
    }
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

function youtubeId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (host === "youtu.be") return url.pathname.split("/").filter(Boolean)[0] ?? null;
  if (host === "youtube.com" || host === "m.youtube.com") {
    if (url.pathname === "/watch") return url.searchParams.get("v");
    const parts = url.pathname.split("/").filter(Boolean);
    if (["shorts", "embed", "live"].includes(parts[0] ?? "")) return parts[1] ?? null;
  }
  return null;
}

async function getPreview(url: URL): Promise<LinkPreviewData> {
  const host = url.hostname.replace(/^www\./, "");
  const id = youtubeId(url);
  if (!id || !/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
    return { url: url.toString(), host, title: host };
  }

  let title = "Ver vídeo no YouTube";
  try {
    const endpoint = new URL("https://www.youtube.com/oembed");
    endpoint.searchParams.set("url", url.toString());
    endpoint.searchParams.set("format", "json");
    const response = await fetch(endpoint, { next: { revalidate: 86400 } });
    if (response.ok) {
      const data = await response.json() as { title?: unknown };
      if (typeof data.title === "string" && data.title.trim()) title = data.title.trim().slice(0, 180);
    }
  } catch {
    // O cartão mantém título e miniatura de reserva quando o oEmbed não responde.
  }

  return {
    url: "https://www.youtube.com/watch?v=" + encodeURIComponent(id),
    host: "youtube.com",
    title,
    thumbnail: "https://img.youtube.com/vi/" + encodeURIComponent(id) + "/hqdefault.jpg",
  };
}

export async function LinkPreview({ href }: { href: string }) {
  const normalized = unwrapAndClean(href);
  if (!normalized) return null;
  const preview = await getPreview(normalized);

  return (
    <a className="link-card" href={preview.url} target="_blank" rel="noopener noreferrer nofollow" title={preview.title}>
      {preview.thumbnail && (
        <Image
          src={preview.thumbnail}
          alt=""
          width={160}
          height={90}
          unoptimized
          className="link-card-thumbnail"
        />
      )}
      <span className="link-card-copy">
        <strong>{preview.title}</strong>
        <small>{preview.host}</small>
      </span>
    </a>
  );
}
