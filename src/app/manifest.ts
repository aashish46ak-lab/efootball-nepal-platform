import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "eFootball Nepal — Tournament & Registration Portal",
    short_name: "eFootball Nepal",
    description: "Official eFootball Nepal tournament registration and management system.",
    start_url: "/?pwa=1",
    display: "standalone",
    background_color: "#090A0F",
    theme_color: "#2563EB",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/api/brand/icon?size=192",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/api/brand/icon?size=512",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
