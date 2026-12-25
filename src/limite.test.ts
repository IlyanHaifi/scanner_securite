import assert from "node:assert/strict";
import { test } from "node:test";
import { creerLimite } from "./limite.ts";

test("un visiteur est bloqué après 10 scans, mais pas les autres", () => {
  const autoriser = creerLimite();
  for (let i = 0; i < 10; i++) assert.equal(autoriser("alice", 0), true);

  assert.equal(autoriser("alice", 0), false);
  assert.equal(autoriser("bob", 0), true);
});

test("le serveur accepte 60 scans par minute au total", () => {
  const autoriser = creerLimite();
  for (let i = 0; i < 60; i++) assert.equal(autoriser(`visiteur ${i}`, 0), true);

  assert.equal(autoriser("un de plus", 0), false);
});

test("un visiteur bloqué peut recommencer une minute plus tard", () => {
  const autoriser = creerLimite();
  for (let i = 0; i < 10; i++) assert.equal(autoriser("alice", 0), true);

  assert.equal(autoriser("alice", 59_999), false);
  assert.equal(autoriser("alice", 60_000), true);
});