import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Pin tracing to this project so lockfiles in the home directory do not become
  // the inferred workspace root.
  outputFileTracingRoot: path.resolve(process.cwd()),
};

export default nextConfig;
