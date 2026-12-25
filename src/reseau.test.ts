import assert from "node:assert/strict";
import { test } from "node:test";
import { estAdressePublique, verifierUrl, visiter } from "./reseau.ts";

test("les adresses publiques sont acceptées", () => {
  for (const ip of ["8.8.8.8", "172.15.0.1", "172.32.0.1", "2606:4700:4700::1111"]) {
    assert.equal(estAdressePublique(ip), true, ip);
  }
});

test("les adresses internes sont refusées", () => {
  const internes = [
    "127.0.0.1",
    "10.0.0.5",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "::1",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1", // une IPv4 déguisée en IPv6
    "2002:7f00:1::",
  ];
  for (const ip of internes) assert.equal(estAdressePublique(ip), false, ip);
});

test("les écritures déguisées de 127.0.0.1 sont refusées", () => {
  for (const hote of ["127.1", "2130706433", "0x7f000001", "[::1]", "[::ffff:127.0.0.1]"]) {
    assert.throws(() => verifierUrl(new URL(`http://${hote}/`)), /réseau interne/, hote);
  }
});

test("les ports inhabituels et les autres protocoles sont refusés", () => {
  assert.throws(() => verifierUrl(new URL("http://exemple.com:5432/")), /ports/);
  assert.throws(() => verifierUrl(new URL("file:///etc/passwd")), /http et https/);
});

test("un nom qui mène à la machine locale est refusé", async () => {
  await assert.rejects(visiter(new URL("http://localhost/")), /mène à un réseau interne/);
});

test("une redirection vers une adresse interne est bloquée avant la requête", async () => {
  const visites: string[] = [];
  const fauxSite = async (url: URL) => {
    visites.push(url.href);
    return { statut: 302, enTetes: { location: "http://169.254.169.254/" } };
  };
  await assert.rejects(visiter(new URL("https://exemple.com/"), fauxSite), /réseau interne/);
  assert.deepEqual(visites, ["https://exemple.com/"]);
});

test("une boucle de redirections s'arrête", async () => {
  const boucle = async () => ({ statut: 301, enTetes: { location: "/encore" } });
  await assert.rejects(visiter(new URL("https://exemple.com/"), boucle), /trop de fois/);
});

test("une adresse avec des identifiants est refusée", () => {
  assert.throws(() => verifierUrl(new URL("https://github.com@exemple.com/")), /identifiants/);
});