export type LinkResult = {
  ok: boolean;
  title?: string;
  message?: string;
};

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"]);
const TIKTOK_HOSTS = new Set(["tiktok.com", "www.tiktok.com", "m.tiktok.com", "vm.tiktok.com", "vt.tiktok.com"]);
const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com"]);

async function fetchTitle(endpoint: string): Promise<string | null> {
  try {
    const res = await fetch(endpoint, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(7000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string };
    return data.title?.trim() || null;
  } catch {
    return null;
  }
}

function fail(message: string): LinkResult {
  return { ok: false, message };
}

async function read(endpoint: string, failMessage: string): Promise<LinkResult> {
  const title = await fetchTitle(endpoint);
  if (!title) return fail(failMessage);
  return {
    ok: true,
    title: title.slice(0, 160),
    message: "Link read. Add the first line under Hook so the simulation can score it.",
  };
}

/**
 * Reads the public title for a video link through the platform's own oEmbed
 * endpoint. It never fetches the user's URL directly and never downloads the
 * video. Runs in the browser for the website and the installable apps.
 */
export async function readVideoLink(rawInput: string): Promise<LinkResult> {
  const raw = rawInput.trim();
  if (!raw) return fail("Paste a video link first.");

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return fail("That is not a valid link.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return fail("Only http and https links work.");
  }

  const host = parsed.hostname.toLowerCase();
  const pageUrl = `https://${parsed.host}${parsed.pathname}${parsed.search}`;

  if (YOUTUBE_HOSTS.has(host)) {
    const failMessage = "YouTube blocked the read. Paste the video title and hook yourself.";
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (!id) return fail("This YouTube link has no video id.");
      const canonical = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
      return read(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(canonical)}`, failMessage);
    }
    return read(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(pageUrl)}`, failMessage);
  }

  if (TIKTOK_HOSTS.has(host)) {
    return read(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(pageUrl)}`,
      "TikTok blocked the read. Paste the caption and hook yourself.",
    );
  }

  if (VIMEO_HOSTS.has(host)) {
    return read(
      `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(pageUrl)}`,
      "Vimeo blocked the read. Paste the title and hook yourself.",
    );
  }

  if (
    host === "instagram.com" ||
    host.endsWith(".instagram.com") ||
    host === "facebook.com" ||
    host.endsWith(".facebook.com")
  ) {
    return fail("Instagram and Facebook links need a login to read. Paste the title and hook yourself.");
  }

  return fail("Only YouTube, TikTok and Vimeo links can be read right now.");
}
