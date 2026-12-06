import type { NextConfig } from "next";

const workerBuild = process.env.STOLOS_CLOUDFLARE === "1";

const nextConfig: NextConfig = {
  // OpenNext does not yet fully support Next.js Cache Components.
  ...(workerBuild ? { output: "standalone" as const, serverExternalPackages: ["@prisma/adapter-neon", "@neondatabase/serverless"] } : { cacheComponents: true, partialPrefetching: true }),
  turbopack: {
    rules: {
      // Component .module.css files need Next's native scoped class exports.
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
