import assert from "node:assert/strict";
import { test } from "node:test";
import { analyser, calculerNote } from "./regles.ts";
import type { ResultatScan } from "./scanner.ts";

const PROTEGE = {
  "strict-transport-security": "max-age=31536000",
  "content-security-policy": "default-src 'self'",
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin"
};

// Fabrique un faux scan : les tests n'ont pas besoin d'Internet.
function fauxScan(enTetes: Record<string, string>, urlFinale = "https://exemple.com/"): ResultatScan {
  return {
    urlFinale,
    statut: 200,
    enTetes: Object.entries(enTetes).map(([nom, valeur]) => ({ nom, valeur })),
  };
}

const titres = (scan: ResultatScan) => analyser(scan).map((probleme) => probleme.titre);

test("un site bien protégé obtient A", () => {
  const problemes = analyser(fauxScan(PROTEGE));
  assert.deepEqual(problemes, []);
  assert.deepEqual(calculerNote(problemes), { score: 100, note: "A" });
});

test("un site sans aucune protection obtient F", () => {
  const problemes = analyser(fauxScan({}));
  assert.equal(problemes.length, 5);
  assert.deepEqual(calculerNote(problemes), { score: 0, note: "F" });
});

test("HSTS trop court est signalé", () => {
  const scan = fauxScan({ ...PROTEGE, "strict-transport-security": "max-age=3600" });
  assert.deepEqual(titres(scan), ["HSTS trop court"]);
});

test("HSTS est inactif avec max-age=0 ou en HTTP", () => {
  const desactive = fauxScan({ ...PROTEGE, "strict-transport-security": "max-age=0" });
  const enHttp = fauxScan(PROTEGE, "http://exemple.com/");
  assert.deepEqual(titres(desactive), ["HSTS absent ou inactif"]);
  assert.deepEqual(titres(enHttp), ["HSTS absent ou inactif"]);
});

test("frame-ancestors remplace X-Frame-Options", () => {
  const { "x-frame-options": _, ...sansXfo } = PROTEGE;
  const scan = fauxScan({ ...sansXfo, "content-security-policy": "frame-ancestors 'none'" });
  assert.deepEqual(titres(scan), []);
});

test("frame-ancestors * ne protège pas, même avec X-Frame-Options", () => {
  const scan = fauxScan({ ...PROTEGE, "content-security-policy": "frame-ancestors *" });
  assert.deepEqual(titres(scan), ["Affichage dans une iframe non limité"]);
});
