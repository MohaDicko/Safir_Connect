import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Safir Connect — Commerce & Transport B2B",
    short_name: "Safir Connect",
    description:
      "Plateforme B2B unifiée Safir Commerce & Safir Transport — Charte Tandem, SAP-ready",
    start_url: "/login",
    display: "standalone",
    background_color: "#0A1F44",
    theme_color: "#0A1F44",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
