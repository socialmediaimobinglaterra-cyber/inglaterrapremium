export type LancamentoHeroSettings = {
  alignment: "left" | "center" | "right";
  desktopX: number; desktopY: number;
  mobileX: number; mobileY: number;
  textColor: "light" | "dark";
  overlay: number;
};
export function normalizeHeroSettings(value: unknown): LancamentoHeroSettings {
  const raw = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const number = (key: string, fallback: number, max = 100) => {
    const value = raw[key];
    const n = typeof value === "number" || (typeof value === "string" && value.trim()) ? Number(value) : NaN;
    return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : fallback;
  };
  return {
    alignment: raw.alignment === "left" || raw.alignment === "center" ? raw.alignment : "right",
    desktopX: number("desktopX", 50), desktopY: number("desktopY", 50),
    mobileX: number("mobileX", 50), mobileY: number("mobileY", 50),
    textColor: raw.textColor === "light" ? "light" : "dark",
    overlay: number("overlay", 0, 60),
  };
}
