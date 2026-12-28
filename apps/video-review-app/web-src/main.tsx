import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { VideoReviewPage } from "@/components/video-review/page-shell";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <VideoReviewPage />
  </StrictMode>,
);
