import assert from "node:assert/strict";
import { test } from "node:test";
import { expliquerErreur } from "./erreurs.ts";
import { lireUrl } from "./scanner.ts";

test("les erreurs techniques sont traduites, les nôtres sont gardées", () => {
  const introuvable = Object.assign(new Error("getaddrinfo ENOTFOUND"), { code: "ENOTFOUND" });
  assert.equal(expliquerErreur(introuvable), "Ce site est introuvable.");
  assert.equal(expliquerErreur(new Error("Message clair.")), "Message clair.");
});

test("une adresse invalide donne un message clair", () => {
  try {
    lireUrl("pas une adresse");
    assert.fail("lireUrl aurait dû refuser");
  } catch (erreur) {
    assert.equal(expliquerErreur(erreur), "Cette adresse n'est pas valide.");
  }
});
