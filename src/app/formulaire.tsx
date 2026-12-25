"use client"; // ce composant réagit dans le navigateur

import { useActionState } from "react";
import { lancerScan } from "./actions.ts";

export function Formulaire() {
  // etat : la dernière réponse du serveur ; enCours : vrai pendant le scan.
  const [etat, envoyer, enCours] = useActionState(lancerScan, { saisie: "" });
  const { saisie, erreur, resultat } = etat;

  return (
    <>
      <form action={envoyer}>
        <label htmlFor="adresse">Adresse du site</label>
        <div className="ligne">
          <input
            id="adresse"
            name="adresse"
            defaultValue={saisie}
            placeholder="exemple.com"
            inputMode="url"
            autoCapitalize="none"
            maxLength={2000}
            required
          />
          <button disabled={enCours}>{enCours ? "Analyse..." : "Analyser"}</button>
        </div>
      </form>

      {/* aria-live : les lecteurs d'écran annoncent le résultat quand il arrive. */}
      <div aria-live="polite">
        {erreur && <p className="erreur">{erreur}</p>}

        {resultat && (
          <section>
            <h2>
              Note : {resultat.note} ({resultat.score}/100)
            </h2>
            <p>Site analysé : {resultat.urlFinale}</p>
            {resultat.problemes.length === 0 && <p>Aucun problème détecté</p>}
            {resultat.problemes.length >= 1 && <p>{resultat.problemes.length} problèmes détectés</p>}
            <ul>
              {resultat.problemes.map((probleme) => (
                <li key={probleme.titre}>

                  <h3>
                    {probleme.titre} <small>gravité {probleme.gravite}</small>
                  </h3>
                  <p>{probleme.risque}</p>
                  <p>
                    <strong>Correction :</strong> {probleme.correction}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
