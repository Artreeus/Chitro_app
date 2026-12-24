import type { MetadataRoute } from "next";

// Written once, while the app is built.
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Chitro, motion graphics studio",
    short_name: "Chitro",
    description: "Turn words or a voiceover into an animated or interactive video, in English or Bangla.",
    start_url: "/app",
    display: "standalone",
    background_color: "#041e19",
    theme_color: "#041e19",
    categories: ["graphics", "video", "productivity"],
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "New video", url: "/studio?new=1" },
      { name: "Templates", url: "/templates" },
      { name: "My videos", url: "/videos" },
    ],
  };
}
