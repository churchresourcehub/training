export default function manifest() {
  return { name: "Monday", short_name: "Monday", start_url: "/", display: "standalone" as const, background_color: "#12152a", theme_color: "#12152a", icons: [{ src: "/apple-icon", sizes: "180x180", type: "image/png" }, { src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
