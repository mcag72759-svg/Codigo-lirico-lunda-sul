import { describe, expect, it } from "vitest";
import { displayUsername } from "@/lib/display-username";

describe("identificador apresentado no perfil", () => {
  it("esconde o sufixo técnico antigo de 16 caracteres", () => {
    expect(displayUsername("mc_ag_eigi_e6921e9131124625")).toBe("mc_ag_eigi");
  });

  it("preserva identificadores escolhidos sem sufixo técnico", () => {
    expect(displayUsername("mc_ag_eigi")).toBe("mc_ag_eigi");
  });

  it("não altera sufixos que não correspondem ao formato legado", () => {
    expect(displayUsername("artista_2026")).toBe("artista_2026");
  });
});
