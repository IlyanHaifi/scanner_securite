const UNE_MINUTE = 60_000;
const MAX_PAR_VISITEUR = 10;
const MAX_TOTAL = 60; // tous visiteurs confondus

// Crée un compteur de scans. Il est gardé en mémoire : il repart de zéro
// si le serveur redémarre.
export function creerLimite() {
  let scans: { visiteur: string; date: number }[] = [];

  // Renvoie true et compte le scan si le visiteur a encore le droit d'en lancer un.
  return function autoriser(visiteur: string, maintenant = Date.now()): boolean {
    // On oublie les scans de plus d'une minute.
    scans = scans.filter((scan) => maintenant - scan.date < UNE_MINUTE);

    const nombre = scans.filter((scan) => scan.visiteur === visiteur).length;
    if (nombre >= MAX_PAR_VISITEUR || scans.length >= MAX_TOTAL) return false;

    scans.push({ visiteur, date: maintenant });
    return true;
  };
}
