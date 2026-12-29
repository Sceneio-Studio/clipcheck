import { INTERESTS, type Interest } from "./simulate";

export type LinkPlatform = "YouTube" | "TikTok" | "Vimeo";

export type LinkResult = {
  ok: boolean;
  title?: string;
  creator?: string;
  thumbnail?: string;
  /** Length in seconds. Only some platforms give it (Vimeo does). */
  duration?: number;
  /** True for a vertical 9:16 video, when the platform gives the real size. */
  vertical?: boolean;
  platform?: LinkPlatform;
  /** Topics guessed from the title and creator words. */
  tags?: Interest[];
  message?: string;
};

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"]);
const TIKTOK_HOSTS = new Set(["tiktok.com", "www.tiktok.com", "m.tiktok.com", "vm.tiktok.com", "vt.tiktok.com"]);
const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com"]);

type OEmbed = {
  title?: string;
  author_name?: string;
  thumbnail_url?: string;
  duration?: number;
  width?: number;
  height?: number;
};

/** Extra words that point to a topic, next to the topic names themselves. */
const TOPIC_WORDS: Partial<Record<Interest, string[]>> = {
  food: ["recipe", "cook", "cooking", "bake", "baking", "meal", "kitchen", "dish", "restaurant"],
  travel: ["trip", "flight", "hotel", "city", "country", "beach", "tour", "vacation"],
  tech: ["technology", "ai", "phone", "gadget", "code", "coding", "software", "computer", "app"],
  fitness: ["workout", "gym", "exercise", "training", "run", "running", "muscle", "diet"],
  fashion: ["outfit", "style", "clothes", "wear", "dress", "shoes"],
  business: ["startup", "money", "marketing", "sales", "brand", "company", "entrepreneur"],
  comedy: ["funny", "joke", "prank", "meme", "laugh"],
  education: ["learn", "lesson", "study", "school", "exam", "explain", "history", "science"],
  music: ["song", "singer", "album", "beat", "guitar", "piano", "concert"],
  gaming: ["game", "games", "gamer", "minecraft", "roblox", "fortnite", "gta", "playstation", "xbox"],
  diy: ["build", "craft", "repair", "make", "woodwork", "renovation"],
  beauty: ["makeup", "skin", "skincare", "hair", "lipstick"],
  finance: ["stock", "stocks", "invest", "investing", "crypto", "budget", "saving", "tax"],
  sports: ["football", "soccer", "cricket", "basketball", "match", "goal", "boxing", "tennis"],
  art: ["paint", "painting", "draw", "drawing", "sketch", "design", "sculpture"],
  parenting: ["baby", "kid", "kids", "child", "children", "parent", "mom", "dad"],
  cars: ["car", "cars", "truck", "engine", "drive", "driving", "racing"],
  home: ["house", "room", "clean", "cleaning", "decor", "garden", "furniture"],
  pets: ["dog", "cat", "puppy", "kitten", "animal", "animals"],
  motivation: ["mindset", "success", "habit", "habits", "discipline", "goal", "life"],
};

/** Guesses topics from the words in the title and creator name. */
export function guessTopics(text: string): Interest[] {
  const words = new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean),
  );
  const found: Interest[] = [];
  for (const topic of INTERESTS) {
    const wordsForTopic = [topic, ...(TOPIC_WORDS[topic] ?? [])];
    if (wordsForTopic.some((w) => words.has(w) || words.has(`${w}s`))) found.push(topic);
  }
  return found.slice(0, 3);
}

async function fetchOEmbed(endpoint: string): Promise<OEmbed | null> {
  try {
    const res = await fetch(endpoint, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(7000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as OEmbed;
    return data.title?.trim() ? data : null;
  } catch {
    return null;
  }
}

function fail(message: string): LinkResult {
  return { ok: false, message };
}

function readLink(
  endpoint: string,
  platform: LinkPlatform,
  failMessage: string,
): Promise<LinkResult> {
  return fetchOEmbed(endpoint).then((data) => {
    if (!data?.title) return fail(failMessage);
    const title = data.title.trim().slice(0, 160);
    const creator = data.author_name?.trim().slice(0, 80) || undefined;
    const thumbnail = /^https:\/\//.test(data.thumbnail_url ?? "") ? data.thumbnail_url : undefined;
    const duration =
      typeof data.duration === "number" && Number.isFinite(data.duration) && data.duration > 0
        ? Math.round(data.duration)
        : undefined;
    const vertical =
      platform === "Vimeo" && data.width && data.height ? data.height > data.width : undefined;
    const tags = guessTopics(`${title} ${creator ?? ""}`);
    const what =
      platform === "Vimeo"
        ? "title, creator, thumbnail and length"
        : "title, creator and thumbnail";
    const message =
      duration !== undefined
        ? `Read the ${what} from ${platform}. Add the first line under Hook so the simulation can score it.`
        : `Read the ${what} from ${platform}. ${platform} does not give the length or first line here, so set Length and Hook for a closer score.`;
    return {
      ok: true,
      title,
      creator,
      thumbnail,
      duration,
      vertical,
      platform,
      tags,
      message,
    };
  });
}

/**
 * Reads public video details for a link through the platform's own oEmbed
 * endpoint. It never fetches the user's URL directly and never downloads the
 * video. Runs in the browser for the website and the installable apps.
 *
 * What the link gives depends on the platform. YouTube and TikTok share the
 * title, creator and thumbnail. Vimeo also shares the length and real size.
 * The hook (first line) is never in the link; the user types it.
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
      return readLink(
        `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(canonical)}`,
        "YouTube",
        failMessage,
      );
    }
    return readLink(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(pageUrl)}`,
      "YouTube",
      failMessage,
    );
  }

  if (TIKTOK_HOSTS.has(host)) {
    return readLink(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(pageUrl)}`,
      "TikTok",
      "TikTok blocked the read. Paste the caption and hook yourself.",
    );
  }

  if (VIMEO_HOSTS.has(host)) {
    return readLink(
      `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(pageUrl)}`,
      "Vimeo",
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
