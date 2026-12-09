import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, verifyPassword } from "./password";

test("hash e verifica password", async () => {
  const h = await hashPassword("una-password-lunga");
  assert.match(h, /^scrypt\$/);
  assert.equal(await verifyPassword("una-password-lunga", h), true);
  assert.equal(await verifyPassword("sbagliata", h), false);
  assert.equal(await verifyPassword("x", "non-un-hash"), false);
});
