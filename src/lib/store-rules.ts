// Pure rules of the store, kept free of I/O so they can be tested.

export const TUTORIAL_SECONDS = 60;
/** Version of the store itself, shown in the settings. */
export const STORE_VERSION = "8.6";
export const MIN_REASON_LENGTH = 5;

export type PublishForm = {
  name: string;
  version: string;
  download_url: string;
  description: string;
};

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

/** Returns the message to show, or null when the app can be published. */
export function validatePublish(form: PublishForm, hasIcon: boolean): string | null {
  if (!form.name.trim() || !form.version.trim() || !form.download_url.trim()) {
    return "Preencha nome, versão e o link do MediaFire.";
  }
  if (!isHttpUrl(form.download_url)) return "O link precisa começar com http:// ou https://";
  if (!hasIcon) return "Escolha uma foto para ser o ícone do app.";
  return null;
}

export function validateReason(reason: string): string | null {
  return reason.trim().length < MIN_REASON_LENGTH ? "Escreva o motivo (pelo menos 5 letras)." : null;
}

export function validateRating(rating: number): string | null {
  return Number.isInteger(rating) && rating >= 1 && rating <= 5 ? null : "Escolha de 1 a 5 estrelas.";
}

export function displayNameOf(input: {
  displayName?: string | null;
  email?: string | null;
}): string {
  const name = input.displayName?.trim();
  if (name) return name;
  const prefix = input.email?.split("@")[0];
  return prefix || "Usuário";
}

/** Only the owner removes without a reason; an admin removing someone else's app must give one. */
export function removalMode(input: {
  isOwner: boolean;
  isAdmin: boolean;
}): "owner" | "admin" | "none" {
  if (input.isOwner) return "owner";
  if (input.isAdmin) return "admin";
  return "none";
}

/** Sum of the downloads of every app a person has published. */
export function totalDownloads(apps: { downloads: number }[]): number {
  return apps.reduce((sum, app) => sum + Math.max(0, app.downloads), 0);
}

export const ACCENTS = [
  { id: "verde", label: "Verde neon" },
  { id: "azul", label: "Azul" },
  { id: "roxo", label: "Roxo" },
  { id: "rosa", label: "Rosa" },
  { id: "laranja", label: "Laranja" },
] as const;
export const TEXT_SIZES = [
  { id: "normal", label: "Normal" },
  { id: "grande", label: "Grande" },
  { id: "enorme", label: "Muito grande" },
] as const;
export type AccentId = (typeof ACCENTS)[number]["id"];
export type TextSizeId = (typeof TEXT_SIZES)[number]["id"];
export type Preferences = {
  accent: AccentId;
  textSize: TextSizeId;
  animations: boolean;
  /** Pure black background instead of the dark gray one. */
  blackBackground: boolean;
  /** Whether the big "Em destaque" card opens the home page. */
  showFeatured: boolean;
};

/** The look of the store for someone who never opened Ajustes. */
export const DEFAULT_PREFERENCES: Preferences = {
  accent: "verde",
  textSize: "normal",
  animations: true,
  blackBackground: false,
  showFeatured: true,
};

/** Reads saved preferences, falling back to the default for anything missing or unknown. */
export function normalizePreferences(raw: unknown): Preferences {
  const saved: Record<string, unknown> =
    raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const accent = ACCENTS.find((item) => item.id === saved["accent"])?.id;
  const textSize = TEXT_SIZES.find((item) => item.id === saved["textSize"])?.id;
  const flag = (key: "animations" | "blackBackground" | "showFeatured") => {
    const value = saved[key];
    return typeof value === "boolean" ? value : DEFAULT_PREFERENCES[key];
  };
  return {
    accent: accent ?? DEFAULT_PREFERENCES.accent,
    textSize: textSize ?? DEFAULT_PREFERENCES.textSize,
    animations: flag("animations"),
    blackBackground: flag("blackBackground"),
    showFeatured: flag("showFeatured"),
  };
}
