import { describe, expect, it } from "vitest";

import {
  displayNameOf,
  removalMode,
  validatePublish,
  validateRating,
  validateReason,
} from "@/lib/store-rules";

const form = {
  name: "Meu app",
  version: "1.0",
  download_url: "https://www.mediafire.com/file/abc",
  description: "",
};

describe("publishing an app", () => {
  it("needs name, version and the download link", () => {
    expect(validatePublish({ ...form, name: " " }, true)).toBe(
      "Preencha nome, versão e o link do MediaFire.",
    );
  });
  it("needs a link starting with http:// or https://", () => {
    expect(validatePublish({ ...form, download_url: "mediafire.com/x" }, true)).toBe(
      "O link precisa começar com http:// ou https://",
    );
  });
  it("needs an icon", () => {
    expect(validatePublish(form, false)).toBe("Escolha uma foto para ser o ícone do app.");
  });
  it("accepts a complete form", () => {
    expect(validatePublish(form, true)).toBeNull();
  });
});

describe("reasons and ratings", () => {
  it("requires a reason of at least 5 letters", () => {
    expect(validateReason("abc ")).not.toBeNull();
    expect(validateReason("spam!")).toBeNull();
  });
  it("accepts only 1 to 5 stars", () => {
    expect(validateRating(0)).not.toBeNull();
    expect(validateRating(6)).not.toBeNull();
    expect(validateRating(5)).toBeNull();
  });
});

describe("who can remove an app", () => {
  it("lets the owner remove without a reason, an admin with one, nobody else", () => {
    expect(removalMode({ isOwner: true, isAdmin: true })).toBe("owner");
    expect(removalMode({ isOwner: false, isAdmin: true })).toBe("admin");
    expect(removalMode({ isOwner: false, isAdmin: false })).toBe("none");
  });
});

describe("display name", () => {
  it("falls back to the e-mail prefix, then to Usuário", () => {
    expect(displayNameOf({ displayName: " Ana ", email: "a@b.com" })).toBe("Ana");
    expect(displayNameOf({ displayName: "", email: "joao@b.com" })).toBe("joao");
    expect(displayNameOf({})).toBe("Usuário");
  });
});

describe("tutorial e perfil", () => {
  it("o tutorial dura 60 segundos", async () => {
    const { TUTORIAL_SECONDS } = await import("@/lib/store-rules");
    expect(TUTORIAL_SECONDS).toBe(60);
  });

  it("soma os downloads de todos os apps da conta", async () => {
    const { totalDownloads } = await import("@/lib/store-rules");
    expect(totalDownloads([{ downloads: 3 }, { downloads: 7 }, { downloads: 0 }])).toBe(10);
    expect(totalDownloads([])).toBe(0);
  });
});

describe("personalization in Ajustes", () => {
  const defaults = {
    accent: "verde",
    textSize: "normal",
    animations: true,
    blackBackground: false,
    showFeatured: true,
  };
  it("starts with the neon green look, normal text, animations on and the featured card", async () => {
    const { normalizePreferences } = await import("@/lib/store-rules");
    expect(normalizePreferences({})).toMatchObject(defaults);
    expect(normalizePreferences(null)).toMatchObject(defaults);
  });
  it("keeps the choices a person saved", async () => {
    const { normalizePreferences } = await import("@/lib/store-rules");
    const saved = {
      accent: "azul",
      textSize: "enorme",
      animations: false,
      blackBackground: true,
      showFeatured: false,
      radius: "retos",
      buttonShape: "quadrado",
      borderWidth: "grossa",
    };
    expect(normalizePreferences(saved)).toMatchObject(saved);
  });
  it("keeps choices saved before the newer options existed", async () => {
    const { normalizePreferences, DEFAULT_PREFERENCES } = await import("@/lib/store-rules");
    expect(normalizePreferences({ accent: "rosa", textSize: "grande", animations: false })).toEqual(
      { ...DEFAULT_PREFERENCES, accent: "rosa", textSize: "grande", animations: false },
    );
  });
  it("ignores a color, size or switch value the store does not offer", async () => {
    const { normalizePreferences, DEFAULT_PREFERENCES } = await import("@/lib/store-rules");
    expect(
      normalizePreferences({
        accent: "marrom",
        textSize: "gigante",
        animations: "sim",
        blackBackground: 1,
        showFeatured: "nao",
        radius: 3,
      }),
    ).toEqual(DEFAULT_PREFERENCES);
  });
  it("offers at least 45 things to personalize, each one only once", async () => {
    const { PREFERENCE_OPTIONS } = await import("@/lib/store-rules");
    const ids = PREFERENCE_OPTIONS.map((option) => option.id);
    expect(ids.length).toBeGreaterThanOrEqual(45);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("lets people change borders, sizes and buttons", async () => {
    const { PREFERENCE_OPTIONS } = await import("@/lib/store-rules");
    const ids: string[] = PREFERENCE_OPTIONS.map((option) => option.id);
    for (const id of ["borderWidth", "radius", "buttonShape", "buttonSize", "iconSize", "textSize"]) {
      expect(ids).toContain(id);
    }
  });
  it("names the attribute of each preference", async () => {
    const { preferenceAttribute, preferenceAttributeValue } = await import("@/lib/store-rules");
    expect(preferenceAttribute("textSize")).toBe("data-text-size");
    expect(preferenceAttribute("accent")).toBe("data-accent");
    expect(preferenceAttributeValue(false)).toBe("off");
    expect(preferenceAttributeValue("azul")).toBe("azul");
  });
  it("shows version 8.6 of the store", async () => {
    const { STORE_VERSION } = await import("@/lib/store-rules");
    expect(STORE_VERSION).toBe("8.6");
  });
});
