import { analyser, calculerNote } from "./regles.ts";
import { lireUrl, scanner } from "./scanner.ts";

// process.argv contient les mots de la commande ; l'adresse est le troisième.
const saisie = process.argv[2];

if (!saisie) {
  console.error("Utilisation : npm run scan -- exemple.com");
  process.exitCode = 1;
} else {
  try {
    const resultat = await scanner(lireUrl(saisie));

    console.log(`\nSite analysé : ${resultat.urlFinale} (statut ${resultat.statut})\n`);
    for (const { nom, valeur } of resultat.enTetes) {
      console.log(valeur === null ? `❌ ${nom} : absent` : `✅ ${nom} : ${valeur.slice(0, 80)}`);
    }

    const problemes = analyser(resultat);
    const { score, note } = calculerNote(problemes);

    console.log(`\nNote : ${note} (${score}/100)`);
    for (const { titre, gravite, risque, correction } of problemes) {
      console.log(`\n[${gravite}] ${titre}`);
      console.log(`  Risque     : ${risque}`);
      console.log(`  Correction : ${correction}`);
    }
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : String(erreur);
    console.error(`Scan impossible : ${message}`);
    process.exitCode = 1;
  }
}
