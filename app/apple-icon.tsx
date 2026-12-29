import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", background: "linear-gradient(180deg, #232a5c, #3f4a96)" }}>
    <svg width="180" height="180" viewBox="0 0 32 32"><path d="M8 20a8 8 0 0116 0z" fill="#ffc04d" /><path d="M5 23.5h22" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" /><path d="M16 5.5v3M7.2 9.2l2 2.1M24.8 9.2l-2 2.1" stroke="#ffc04d" strokeWidth="2.4" strokeLinecap="round" /></svg>
  </div>, size);
}
