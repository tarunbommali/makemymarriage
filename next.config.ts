import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  logging: {
    incomingRequests: {
      ignore: [
        /\/(?:api\/(?:public\/)?member-invitations|member-invite)\//,
        /[?&]invite=/,
        /\/reset-password\?/,
      ],
    },
  },
};

export default nextConfig;
