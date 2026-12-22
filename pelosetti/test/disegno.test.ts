import { expect, it } from "vitest";
import { VESTITI } from "../src/data/negozio";
import { disegnaPelosetto, type Ctx } from "../src/pet/disegno";
import { generaDNA } from "../src/pet/dna";
import { ESPRESSIONI } from "../src/sim/tipi";

/** Un finto contesto: registra le chiamate e si arrabbia per numeri o colori non validi. */
export function finto() {
  let chiamate = 0, livello = 0;
  const stato: Record<string, unknown> = {};
  const ctx = new Proxy(stato, {
    get: (_, nome: string) => (...a: unknown[]) => {
      chiamate++;
      if (nome === "save") livello++;
      if (nome === "restore" && --livello < 0) throw new Error("restore di troppo");
      for (const x of a.flat()) if (typeof x === "number" && !Number.isFinite(x)) throw new Error(`${nome}(${a})`);
      if (nome === "ellipse" && ((a[2] as number) < 0 || (a[3] as number) < 0)) throw new Error("raggio negativo");
      if (nome === "arc" && (a[2] as number) < 0) throw new Error("raggio negativo");
    },
    set: (_, nome: string, v) => {
      if (/Style$/.test(nome) && !/^(#[0-9a-f]{3,8}|rgba?\([\d., ]+\))$/i.test(String(v))) throw new Error(`${nome} = ${v}`);
      if (nome === "lineWidth" && !(v > 0)) throw new Error("lineWidth");
      return true;
    },
  }) as unknown as Ctx;
  return { ctx, fatto: () => ({ chiamate, livello }) };
}

it("1000 DNA generati si disegnano senza errori, in ogni espressione, fase e vestito", () => {
  for (let i = 0; i < 1000; i++) {
    const f = finto();
    const v = VESTITI[i % VESTITI.length]!.id;
    disegnaPelosetto(f.ctx, generaDNA(i), { espressione: ESPRESSIONI[i % 8], fase: i % 4, indossa: i % 2 ? [v] : [], ombra: true, spalle: i % 5 === 0, posa: { t: i / 7, passo: i % 3 ? undefined : (i % 10) / 10, parla: (i % 4) / 3 } });
    expect(f.fatto().livello).toBe(0);
    expect(f.fatto().chiamate).toBeGreaterThan(150);
  }
});
