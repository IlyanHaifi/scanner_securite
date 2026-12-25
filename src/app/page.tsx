import { connection } from "next/server";
import { Formulaire } from "./formulaire.tsx";

export default async function Page() {
  await connection(); // crée la page à chaque visite, pour que le nonce de la CSP soit unique

  return (
    <>
      <main>
        <h1>Scanner de sécurité web</h1>
        <p>
          Entrez l'adresse d'un site
        </p>
        <Formulaire />
      </main>
    </>
  );
}
