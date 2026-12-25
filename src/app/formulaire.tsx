"use client"; // ce composant réagit dans le navigateur

import { useActionState } from "react";
import { lancerScan } from "./actions.ts";
import { Resultat } from "./resultat.tsx";

export function Formulaire() {
  // etat : la dernière réponse du serveur ; enCours : vrai pendant le scan.
  const [etat, envoyer, enCours] = useActionState(lancerScan, { saisie: "" });
  const { saisie, erreur, resultat } = etat;

  return (
    <>
      <label htmlFor="adresse">Adresse du site</label>
      <form action={envoyer}>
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
      </form>

      {/* aria-live : les lecteurs d'écran annoncent le résultat quand il arrive. */}
      <div aria-live="polite">
        {erreur && <p className="erreur">{erreur}</p>}
        {resultat && <Resultat {...resultat} />}
      </div>
    </>
  );
}
