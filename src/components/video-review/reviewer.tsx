"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { INTERESTS, simulateVideo, type ReviewResult } from "@/lib/video-review/simulate";
import { readVideoLink } from "@/lib/video-review/link";
import { ReachWorld } from "@/components/video-review/reach-world";

type Mode = "describe" | "upload" | "link";

type FileInfo = { name: string; duration: number; width: number; height: number; poster: string | null };

type LinkStatus = { state: "idle" | "loading" | "ok" | "error"; message: string };

const MODES: { id: Mode; label: string }[] = [
  { id: "describe", label: "Describe it" },
  { id: "upload", label: "Upload video" },
  { id: "link", label: "Paste link" },
];

function rating(score: number) {
  if (score >= 80) return { label: "Strong", tone: "text-[color:var(--vr-mint-strong)]" };
  if (score >= 60) return { label: "Decent", tone: "text-[color:var(--vr-ink)]" };
  return { label: "Needs work", tone: "text-[color:var(--vr-danger-ink)]" };
}

/** Reads duration, size and a first-frame poster from a local video file. Nothing is uploaded. */
function readVideo(url: string): Promise<Omit<FileInfo, "name">> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;

    let done = false;
    const finish = (poster: string | null) => {
      if (done) return;
      done = true;
      resolve({
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        width: video.videoWidth,
        height: video.videoHeight,
        poster,
      });
    };

    const capture = () => {
      try {
        const width = 320;
        const height = Math.max(1, Math.round((width * video.videoHeight) / Math.max(1, video.videoWidth)));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d")?.drawImage(video, 0, 0, width, height);
        finish(canvas.toDataURL("image/jpeg", 0.7));
      } catch {
        finish(null);
      }
    };

    video.onloadeddata = () => {
      try {
        video.currentTime = Math.min(0.2, (video.duration || 1) / 2);
      } catch {
        capture();
      }
    };
    video.onseeked = capture;
    video.onerror = () => finish(null);
    window.setTimeout(() => finish(null), 6000);
    video.src = url;
  });
}

export function VideoReviewer() {
  const [mode, setMode] = useState<Mode>("describe");

  const [title, setTitle] = useState("");
  const [hook, setHook] = useState("");
  const [duration, setDuration] = useState(24);
  const [tags, setTags] = useState<string[]>([]);
  const [captions, setCaptions] = useState(true);
  const [face, setFace] = useState(true);
  const [cta, setCta] = useState(true);

  const [fileInfo, setFileInfo] = useState<FileInfo | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const videoUrlRef = useRef<string | null>(null);

  const [link, setLink] = useState("");
  const [linkStatus, setLinkStatus] = useState<LinkStatus>({ state: "idle", message: "" });

  const [result, setResult] = useState<ReviewResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
    };
  }, []);

  function toggleTag(tag: string) {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
  }

  async function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (videoUrlRef.current) {
      URL.revokeObjectURL(videoUrlRef.current);
      videoUrlRef.current = null;
    }
    setFileInfo(null);
    setVideoUrl(null);
    setResult(null);
    setError("");
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError("Pick a video file, for example MP4, MOV or WebM.");
      return;
    }

    const url = URL.createObjectURL(file);
    videoUrlRef.current = url;
    setVideoUrl(url);
    const meta = await readVideo(url);
    setFileInfo({ name: file.name, ...meta });
    if (meta.duration > 0) setDuration(Math.max(3, Math.min(180, Math.round(meta.duration))));
    if (!title.trim()) {
      setTitle(
        file.name
          .replace(/\.[^.]+$/, "")
          .replace(/[_-]+/g, " ")
          .trim(),
      );
    }
  }

  async function fetchLink(): Promise<{ ok: boolean; title?: string } | null> {
    const raw = link.trim();
    if (!/^https?:\/\//i.test(raw)) {
      setLinkStatus({ state: "error", message: "Paste a full link that starts with https://" });
      return null;
    }
    setLinkStatus({ state: "loading", message: "Reading the link…" });
    const data = await readVideoLink(raw);
    if (!data.ok) {
      setLinkStatus({ state: "error", message: data.message ?? "Could not read this link." });
      return null;
    }
    if (data.title) setTitle(data.title);
    setLinkStatus({ state: "ok", message: data.message ?? "Link read." });
    return data;
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    let effectiveTitle = title;

    if (mode === "upload" && !fileInfo) {
      setError("Choose a video file first.");
      return;
    }
    if (mode === "link") {
      if (!link.trim()) {
        setError("Paste the video link first.");
        return;
      }
      setBusy(true);
      const info = await fetchLink();
      setBusy(false);
      if (!info) return;
      if (info.title) effectiveTitle = info.title;
    }

    if (!effectiveTitle.trim() && !hook.trim()) {
      setError("Add a title or a hook first.");
      return;
    }

    setResult(
      simulateVideo({
        title: effectiveTitle,
        hook,
        duration,
        tags,
        captions,
        face,
        cta,
        vertical: fileInfo ? fileInfo.height >= fileInfo.width : true,
      }),
    );
  }

  const r = result;
  const rk = r ? rating(r.score) : null;
  const vertical = fileInfo ? fileInfo.height >= fileInfo.width : true;
  const linkBusy = linkStatus.state === "loading" || busy;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
      <form onSubmit={onSubmit} className="vr-card space-y-6" noValidate>
        <div>
          <p className="vr-kicker mb-3">Add the video</p>
          <div role="group" aria-label="How do you want to add the video?" className="vr-tabs">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                className="vr-tab"
                onClick={() => switchMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {mode === "upload" ? (
          <div className="space-y-3">
            <label htmlFor="vr-file" className="vr-label">
              Video file
            </label>
            <input
              id="vr-file"
              type="file"
              accept="video/*"
              className="vr-input"
              onChange={(e) => void onFileChange(e)}
            />
            <p className="text-xs leading-5 text-[color:var(--vr-muted)]">
              MP4, MOV or WebM. The file stays in your browser. We read the length, shape and first frame.
            </p>
            {fileInfo ? (
              <div className="grid gap-3 border-t border-[color:var(--vr-line)] pt-4 sm:grid-cols-[132px_minmax(0,1fr)] sm:items-center">
                {videoUrl ? (
                  <video
                    src={videoUrl}
                    poster={fileInfo.poster ?? undefined}
                    muted
                    playsInline
                    controls
                    aria-label="Preview of the selected video"
                    className="h-36 w-full rounded-xl border border-[color:var(--vr-line)] object-cover sm:h-28"
                  />
                ) : null}
                <div className="min-w-0 text-sm">
                  <p className="break-all font-medium">{fileInfo.name}</p>
                  <p className="mt-1 text-xs text-[color:var(--vr-muted)]">
                    {Math.round(fileInfo.duration)}s · {vertical ? "Vertical" : "Horizontal"}
                    {fileInfo.width && fileInfo.height ? ` · ${fileInfo.width}×${fileInfo.height}` : ""}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {mode === "link" ? (
          <div className="space-y-3">
            <label htmlFor="vr-link" className="vr-label">
              Video link
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="vr-link"
                type="url"
                inputMode="url"
                className="vr-input"
                placeholder="https://www.youtube.com/watch?v=…"
                value={link}
                onChange={(e) => {
                  setLink(e.target.value);
                  if (linkStatus.state !== "idle") setLinkStatus({ state: "idle", message: "" });
                }}
              />
              <button type="button" className="vr-btn-ghost" onClick={() => void fetchLink()} disabled={linkBusy}>
                {linkStatus.state === "loading" ? "Reading…" : "Read link"}
              </button>
            </div>
            <p className="text-xs leading-5 text-[color:var(--vr-muted)]">
              YouTube, TikTok and Vimeo links work. We read the public title and creator. Add the first line under
              Hook so the simulation can score it.
            </p>
            {linkStatus.state === "ok" ? (
              <p className="vr-note" role="status">
                {linkStatus.message}
              </p>
            ) : null}
            {linkStatus.state === "error" ? (
              <p className="vr-error" role="alert">
                {linkStatus.message}
              </p>
            ) : null}
          </div>
        ) : null}

        <div>
          <label htmlFor="vr-title" className="vr-label">
            Title
          </label>
          <input
            id="vr-title"
            className="vr-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="3 mistakes new accounts make"
            maxLength={120}
          />
        </div>

        <div>
          <label htmlFor="vr-hook" className="vr-label">
            Hook · first sentence
          </label>
          <textarea
            id="vr-hook"
            className="vr-input min-h-24 resize-y"
            value={hook}
            onChange={(e) => setHook(e.target.value)}
            placeholder="Stop posting at the wrong time. Here is why the first 2 seconds decide everything."
            maxLength={300}
            rows={3}
          />
          <p className="mt-1 text-xs text-[color:var(--vr-muted)]">What do viewers hear in the first 2 seconds?</p>
        </div>

        <div>
          <label htmlFor="vr-duration" className="vr-label">
            Length in seconds
          </label>
          <input
            id="vr-duration"
            type="number"
            inputMode="numeric"
            min={3}
            max={180}
            className="vr-input"
            value={duration}
            onChange={(e) => setDuration(Math.max(3, Math.min(180, Number(e.target.value) || 3)))}
          />
        </div>

        <fieldset>
          <legend className="vr-label">Topics</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {INTERESTS.map((tag) => (
              <label key={tag} className="vr-chip" data-active={tags.includes(tag)}>
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[color:var(--vr-mint-strong)]"
                  checked={tags.includes(tag)}
                  onChange={() => toggleTag(tag)}
                />
                {tag}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="vr-label">Video details</legend>
          <div>
            <label htmlFor="vr-captions" className="vr-check">
              <input
                id="vr-captions"
                type="checkbox"
                checked={captions}
                onChange={(e) => setCaptions(e.target.checked)}
              />
              Captions on screen
            </label>
            <label htmlFor="vr-face" className="vr-check">
              <input id="vr-face" type="checkbox" checked={face} onChange={(e) => setFace(e.target.checked)} />A
              face in the first frame
            </label>
            <label htmlFor="vr-cta" className="vr-check">
              <input id="vr-cta" type="checkbox" checked={cta} onChange={(e) => setCta(e.target.checked)} />
              Clear ask (save or share)
            </label>
          </div>
        </fieldset>

        {error ? (
          <p role="alert" className="vr-error">
            {error}
          </p>
        ) : null}

        <button type="submit" className="vr-btn" disabled={linkBusy}>
          {busy ? "Reading link…" : "Run the simulation"}
        </button>
      </form>

      <section aria-live="polite" aria-label="Simulation result">
        {!r ? (
          <div className="vr-card flex min-h-64 items-center justify-center text-center">
            <p className="max-w-xs text-sm leading-6 text-[color:var(--vr-muted)]">
              Fill in the video and run the simulation. Your score and fixes show here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="vr-card">
              <p className="vr-kicker">Cold-start rank score</p>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="vr-serif text-6xl font-medium leading-none">{r.score.toFixed(0)}</span>
                <span className="text-sm text-[color:var(--vr-muted)]">/ 100</span>
                {rk ? <span className={`ml-auto text-sm font-semibold ${rk.tone}`}>{rk.label}</span> : null}
              </div>
              <p className="mt-3 text-xs text-[color:var(--vr-muted)]">
                {r.audience.toLocaleString()} simulated viewers · seed {r.seed}
              </p>
            </div>

            <ReachWorld result={r} />

            <div className="vr-card">
              <p className="vr-kicker">Predicted per 1,000 feed impressions</p>
              <dl className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {[
                  { k: "Views", v: r.per1000.views, sub: `${(r.rates.view * 100).toFixed(1)}% stopped` },
                  {
                    k: "Watched to end",
                    v: r.per1000.completions,
                    sub: `${(r.rates.completion * 100).toFixed(1)}% of viewers`,
                  },
                  { k: "Likes", v: r.per1000.likes, sub: `${(r.rates.like * 100).toFixed(1)}% of viewers` },
                  { k: "Saves", v: r.per1000.saves, sub: `${(r.rates.save * 100).toFixed(1)}% of viewers` },
                  { k: "Shares", v: r.per1000.shares, sub: `${(r.rates.share * 100).toFixed(1)}% of viewers` },
                  {
                    k: "Average watch time",
                    v: `${r.avgWatchSeconds.toFixed(1)}s`,
                    sub: `of ${r.duration}s · ${r.duration ? Math.round((r.avgWatchSeconds / r.duration) * 100) : 0}% watched`,
                  },
                ].map((m) => (
                  <div key={m.k} className="vr-stat">
                    <dt className="vr-stat-k">{m.k}</dt>
                    <dd className="vr-stat-v">{m.v}</dd>
                    <dd className="vr-stat-sub">{m.sub}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="vr-card">
              <p className="vr-kicker">Views over time</p>
              <p className="mt-2 text-sm text-[color:var(--vr-muted)]">
                Predicted cumulative views if reach grows to 1,000 feed impressions.
              </p>
              <div className="mt-3 overflow-x-auto">
                <table className="vr-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Impressions</th>
                      <th>Views</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.timeline.map((row) => (
                      <tr key={row.label}>
                        <td>{row.label}</td>
                        <td>{row.impressions}</td>
                        <td>{row.views}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="vr-card">
              <p className="vr-kicker">Who watches</p>
              <p className="mt-2 text-sm text-[color:var(--vr-muted)]">
                Predicted viewers by age range, gender and country, out of {r.totals.views.toLocaleString()} simulated
                viewers.
              </p>
              {[
                { title: "Age range", rows: r.demographics.age },
                { title: "Gender", rows: r.demographics.gender },
                { title: "Country", rows: r.demographics.country },
              ].map((group) => (
                <div key={group.title} className="mt-5">
                  <p className="vr-label">{group.title}</p>
                  <div className="overflow-x-auto">
                    <table className="vr-table">
                      <thead>
                        <tr>
                          <th>{group.title}</th>
                          <th>Viewers</th>
                          <th>Share</th>
                          <th>Saves</th>
                          <th>Shares</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.rows.map((row) => (
                          <tr key={row.label}>
                            <td>{row.label}</td>
                            <td>{row.viewers}</td>
                            <td>{(row.viewerShare * 100).toFixed(1)}%</td>
                            <td>{(row.saveRate * 100).toFixed(1)}%</td>
                            <td>{(row.shareRate * 100).toFixed(1)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>

            {tags.length > 0 ? (
              <div className="vr-card">
                <p className="vr-kicker">Interest match</p>
                <p className="mt-2 text-sm">
                  {r.totals.matched.toLocaleString()} of {r.audience.toLocaleString()} viewers share a topic with the
                  video.
                </p>
                <div className="mt-3 overflow-x-auto">
                  <table className="vr-table">
                    <thead>
                      <tr>
                        <th>Viewer group</th>
                        <th>Viewers</th>
                        <th>Saves</th>
                        <th>Shares</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Matched</td>
                        <td>{r.segments.matched.viewers}</td>
                        <td>
                          {r.segments.matched.viewers
                            ? `${((r.segments.matched.saves / r.segments.matched.viewers) * 100).toFixed(1)}%`
                            : "0.0%"}
                        </td>
                        <td>
                          {r.segments.matched.viewers
                            ? `${((r.segments.matched.shares / r.segments.matched.viewers) * 100).toFixed(1)}%`
                            : "0.0%"}
                        </td>
                      </tr>
                      <tr>
                        <td>Cold</td>
                        <td>{r.segments.cold.viewers}</td>
                        <td>
                          {r.segments.cold.viewers
                            ? `${((r.segments.cold.saves / r.segments.cold.viewers) * 100).toFixed(1)}%`
                            : "0.0%"}
                        </td>
                        <td>
                          {r.segments.cold.viewers
                            ? `${((r.segments.cold.shares / r.segments.cold.viewers) * 100).toFixed(1)}%`
                            : "0.0%"}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            <div className="vr-card">
              <p className="vr-kicker">What to improve</p>
              <ul className="mt-3 space-y-2.5">
                {r.fixes.map((fix) => (
                  <li key={fix} className="flex gap-3 text-sm leading-6">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--vr-mint-strong)]" />
                    <span>{fix}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
