import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 7, paddingBottom: 46, background: "linear-gradient(180deg, #ff9a56, #ff4d6d)" }}>
    {[92, 44, 56, 38, 62, 32, 26].map((h, i) => <div key={i} style={{ width: 13, height: h, borderRadius: 7, background: i ? "rgba(255,255,255,.55)" : "#ffffff" }} />)}
  </div>, size);
}
