import assert from "node:assert/strict";
import { test } from "node:test";
import { lireCookie } from "./cookies.ts";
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
function fauxScan(
  enTetes: Record<string, string>,
  urlFinale = "https://exemple.com/",
  autres: Partial<ResultatScan> = {},
): ResultatScan {
  return {
    urlFinale,
    statut: 200,
    enTetes: Object.entries(enTetes).map(([nom, valeur]) => ({ nom, valeur })),
    cookies: [],
    certificat: { emetteur: "Test", joursRestants: 60 },
    redirectionHttps: true,
    ...autres,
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

// Un site bien protégé, sauf pour ce qu'on lui passe en paramètre.
const scanAvec = (autres: Partial<ResultatScan>) => fauxScan(PROTEGE, undefined, autres);

test("lireCookie repère les options, sans tenir compte des majuscules", () => {
  assert.deepEqual(lireCookie("session=abc=123; Path=/; secure; HttpOnly; SameSite=Lax"), {
    nom: "session",
    secure: true,
    httpOnly: true,
    sameSite: "lax",
  });
});

test("un cookie sans Secure ni HttpOnly est signalé deux fois", () => {
  const scan = scanAvec({ cookies: [lireCookie("panier=42; SameSite=Lax")] });
  assert.deepEqual(titres(scan), ["Cookies sans Secure : panier", "Cookies sans HttpOnly : panier"]);
});

test("l'absence de redirection est signalée, mais pas le doute", () => {
  assert.deepEqual(titres(scanAvec({ redirectionHttps: false })), ["Pas de redirection vers HTTPS"]);
  assert.deepEqual(titres(scanAvec({ redirectionHttps: null })), []);
});

test("un certificat presque expiré est signalé", () => {
  const scan = scanAvec({ certificat: { emetteur: "Test", joursRestants: 2 } });
  assert.deepEqual(titres(scan), ["Certificat sur le point d'expirer"]);
});

test("un cookie sans SameSite est signalé", () => {
  const scan = scanAvec({ cookies: [lireCookie("panier=42; Secure; HttpOnly")] });
  assert.deepEqual(titres(scan), ["Cookies sans SameSite : panier"]);
});