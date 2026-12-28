import { VideoReviewer } from "@/components/video-review/reviewer";

/**
 * Page layout shared by the website (/video-review) and the installable apps.
 * Only the reviewer page uses this mint & beige theme.
 */
export function VideoReviewPage() {
  return (
    <div className="vr-page">
      <header className="border-b border-[color:var(--vr-line)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-8">
          <span className="vr-serif text-lg font-semibold tracking-tight">Sceneio Studio</span>
          <span className="vr-kicker">Video review · simulated audience</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="max-w-2xl">
          <p className="vr-kicker">Before you post</p>
          <h1 className="vr-serif mt-3 text-4xl font-medium leading-[1.08] sm:text-5xl">
            Will viewers stop, save and share?
          </h1>
          <p className="mt-5 text-base leading-7 text-[color:var(--vr-muted)]">
            Upload your video or paste a link. 5,000 simulated viewers stop, watch, like, save and share. You get
            a score and a short list of fixes — before the platform tests it on real people.
          </p>
          <p className="vr-note mt-6">
            This is a prediction from your video, not platform data. Uploaded files stay in your browser. Nothing is
            sent to YouTube, TikTok or Instagram.
          </p>
        </div>

        <div className="mt-10 sm:mt-12">
          <VideoReviewer />
        </div>

        <footer className="mt-14 border-t border-[color:var(--vr-line)] pt-5 text-xs text-[color:var(--vr-muted)]">
          Sceneio Studio · Simulated Video Reviewer · open to everyone, no login needed
        </footer>
      </main>
    </div>
  );
}
