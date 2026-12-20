const P = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
export function SportIcon({ sport }: { sport: string }) {
  if (sport === "Swim") return <svg viewBox="0 0 24 24" {...P}><path d="M2 9c2.5-2.4 5-2.4 7.5 0s5 2.4 7.5 0 3.5-1.6 5-1.3" /><path d="M2 15c2.5-2.4 5-2.4 7.5 0s5 2.4 7.5 0 3.5-1.6 5-1.3" /></svg>;
  if (sport === "Bike" || sport === "Brick") return <svg viewBox="0 0 24 24" {...P}><circle cx="6" cy="16" r="4" /><circle cx="18" cy="16" r="4" /><path d="M6 16l4-8h5l3 8M10 8l3 8M9 5h3" /></svg>;
  if (sport === "Run") return <svg viewBox="0 0 24 24" {...P}><path d="M4 17l4-5 5 2 3-6" /><path d="M13 6l3 2 4-1" /><path d="M9 20l4-6" /></svg>;
  if (sport === "RACE") return <svg viewBox="0 0 24 24" {...P}><path d="M5 21V4M5 4h13l-3 4 3 4H5" /></svg>;
  if (sport === "HIIT") return <svg viewBox="0 0 24 24" {...P}><path d="M13 2L5 14h6l-1 8 8-12h-6z" /></svg>;
  if (sport === "Stretch") return <svg viewBox="0 0 24 24" {...P}><circle cx="12" cy="5" r="2" /><path d="M4 11c4 2 12 2 16 0M12 12v5l-4 4M12 17l4 4" /></svg>;
  return <svg viewBox="0 0 24 24" {...P}><path d="M3 9v6M7 6v12M17 6v12M21 9v6M7 12h10" /></svg>;
}
export const Check = () => <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.5l5 5 11-12" /></svg>;
export const Camera = () => <svg viewBox="0 0 24 24" {...P}><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>;
export const Bowl = () => <svg viewBox="0 0 24 24" width="22" height="22" {...P}><path d="M4 11h16a8 8 0 01-16 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4" /></svg>;
