import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [{
      source: "/invite/:token",
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex" },
      ],
    }];
  },
  logging: {
    incomingRequests: {
      ignore: [
        /\/(?:api\/(?:public\/)?member-invitations|member-invite)\//,
        /\/(?:api\/public\/invitations|invite)\//,
        /[?&]invite=/,
        /\/reset-password\?/,
      ],
    },
  },
};

export default nextConfig;
