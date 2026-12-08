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
  it("starts with the neon green look, normal text and animations on", async () => {
    const { normalizePreferences } = await import("@/lib/store-rules");
    expect(normalizePreferences({})).toEqual({
      accent: "verde",
      textSize: "normal",
      animations: true,
    });
    expect(normalizePreferences(null).accent).toBe("verde");
  });
  it("keeps the choices a person saved", async () => {
    const { normalizePreferences } = await import("@/lib/store-rules");
    expect(normalizePreferences({ accent: "azul", textSize: "grande", animations: false })).toEqual(
      { accent: "azul", textSize: "grande", animations: false },
    );
  });
  it("ignores a color or size the store does not offer", async () => {
    const { normalizePreferences } = await import("@/lib/store-rules");
    expect(normalizePreferences({ accent: "amarelo", textSize: "enorme", animations: "sim" })).toEqual(
      { accent: "verde", textSize: "normal", animations: true },
    );
  });
});
