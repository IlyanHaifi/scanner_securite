import { Formulaire } from "./formulaire.tsx";

export default function Page() {
  return (
    <main>
      <h1>Scanner de sécurité web</h1>
      <p>Entre l'adresse d'un site pour vérifier ses protections.</p>
      <Formulaire />
    </main>
  );
}
