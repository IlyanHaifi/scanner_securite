import { Formulaire } from "./formulaire.tsx";

export default function Page() {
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
