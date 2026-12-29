export default function manifest() {
  return { name: "Monday", short_name: "Monday", start_url: "/", display: "standalone" as const, background_color: "#f2f2f7", theme_color: "#ffb185", icons: [{ src: "/apple-icon", sizes: "180x180", type: "image/png" }, { src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
