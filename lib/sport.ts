// Which bucket a recorded workout belongs to, from the name Apple Health gives it. No imports, so the browser can use it too.
export function sportOfName(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("swim")) return "Swim";
  if (n.includes("cycl") || n.includes("bike") || n.includes("biking") || n.includes("ride")) return "Bike";
  if (n.includes("run")) return "Run";
  if (n.includes("walk") || n.includes("hik")) return "Walk";
  if (n.includes("strength") || n.includes("functional") || n.includes("core")) return "Strength";
  if (n.includes("hiit") || n.includes("interval")) return "HIIT";
  if (n.includes("yoga") || n.includes("stretch") || n.includes("flexib") || n.includes("pilates") || n.includes("cool") || n.includes("mind")) return "Stretch";
  return "Other";
}
