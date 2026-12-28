import type { Metadata } from "next";
import { VideoReviewPage } from "@/components/video-review/page-shell";

export const metadata: Metadata = {
  title: "Simulated Video Reviewer · Sceneio Studio",
  description:
    "Upload a video or paste a link. 5,000 simulated viewers predict views, likes, saves and shares before you post.",
};

export default function VideoReviewRoute() {
  return <VideoReviewPage />;
}
