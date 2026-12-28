import { VideoReviewer } from "@/components/video-review/reviewer";

/**
 * Page layout shared by the website (/video-review) and the installable apps.
 * Only the reviewer page uses this mint & beige theme.
 */
export function VideoReviewPage() {
  return (
    <div className="vr-page">
      <header className="border-b border-[color:var(--vr-line)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
          <span className="vr-serif text-lg font-semibold tracking-tight">Sceneio Studio</span>
          <span className="vr-kicker">Video review · simulated audience</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-7 sm:px-8 sm:py-10">
        <div className="max-w-2xl">
          <p className="vr-kicker">Before you post</p>
          <h1 className="vr-serif mt-2 text-3xl font-medium leading-[1.08] sm:text-4xl">
            Will viewers stop, save and share?
          </h1>
          <p className="mt-3 text-sm leading-6 text-[color:var(--vr-muted)] sm:text-base sm:leading-7">
            Upload your video or paste a link. 5,000 simulated viewers stop, watch, like, save and share. You get a
            score, reach targets and a short list of fixes — before the platform tests it on real people.
          </p>
          <p className="vr-note mt-4">
            This is a simulation from your video's text, not platform data or a forecast. Uploaded files stay in your
            browser. Nothing is sent to YouTube, TikTok or Instagram.
          </p>
        </div>

        <div className="mt-6 sm:mt-8">
          <VideoReviewer />
        </div>

        <footer className="mt-10 border-t border-[color:var(--vr-line)] pt-5 text-xs text-[color:var(--vr-muted)]">
          Sceneio Studio · Simulated Video Reviewer · open to everyone, no login needed
        </footer>
      </main>
    </div>
  );
}
