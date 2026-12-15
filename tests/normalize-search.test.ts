import { describe, expect, it } from "vitest";
import { normalizeSearchText } from "@/lib/normalize-search";

describe("normalização da pesquisa pública", () => {
  it("ignora maiúsculas, acentos, espaços e underscores", () => {
    expect(normalizeSearchText("MC AG EIGI")).toBe("mcageigi");
    expect(normalizeSearchText("mc_ag_eigi")).toBe("mcageigi");
    expect(normalizeSearchText(" MC__AG   EIGI ")).toBe("mcageigi");
    expect(normalizeSearchText("MÚSICA")).toBe("musica");
  });

  it("aceita identificadores escritos com @", () => {
    expect(normalizeSearchText("@MC_AG_EIGI")).toBe("mcageigi");
    expect(normalizeSearchText("@MÚSICO")).toBe("musico");
  });

  it("preserva letras não latinas e remove acentos combinados", () => {
    expect(normalizeSearchText("  Eígi  ")).toBe("eigi");
    expect(normalizeSearchText("Músico Lunda")).toBe("musicolunda");
  });

  it("devolve texto vazio para consultas sem conteúdo", () => {
    expect(normalizeSearchText("   ___   ")).toBe("");
  });
});
