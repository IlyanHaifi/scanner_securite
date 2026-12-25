# Scanner de sécurité web

Entre l'adresse d'un site : le scanner vérifie ses protections, lui donne une note de A à F et explique quoi corriger.

**Essayer le scanner :** https://scanner-securite.vercel.app

![Résultat du scan d'example.com : note F et liste des problèmes](docs/capture.png)

Le scan est passif. Il fait quelques visites normales et lit ce que le site envoie à n'importe quel visiteur, sans rien attaquer.

## Ce qui est vérifié

| Élément | Vérifications |
|---|---|
| En-têtes HTTP | HSTS, Content-Security-Policy, protection contre les iframes, `X-Content-Type-Options`, `Referrer-Policy` |
| HTTPS | redirection depuis `http://`, certificat proche de l'expiration |
| Cookies | options `Secure`, `HttpOnly` et `SameSite` |

La note part de 100. Chaque problème retire 30, 20 ou 10 points selon sa gravité. Ce barème est propre au projet, ce n'est pas une norme.

## Lancer le projet

Il faut [Node.js](https://nodejs.org) 26.

```bash
npm install
npm run dev
```

L'application est ensuite sur http://localhost:3000. Le scanner marche aussi dans le terminal :

```bash
npm run scan -- example.com
```

Pour lancer les tests : `npm test`.

## Sécurité du scanner

Un outil qui visite les adresses données par des inconnus peut servir à atteindre le réseau interne de son serveur : c'est la faille SSRF. Pour l'éviter :

- seuls `http`, `https` et les ports 80 et 443 sont acceptés ;
- les adresses IP privées ou réservées sont refusées, en IPv4 et en IPv6 ;
- l'IP d'un nom de domaine est contrôlée au moment de la connexion, ce qui bloque le DNS rebinding ;
- chaque redirection repasse par les mêmes contrôles ;
- le nombre de scans est limité à 10 par minute et par visiteur, et à 60 au total.

## Organisation du code

| Fichier | Rôle |
|---|---|
| `src/scanner.ts` | visite le site et rassemble les informations |
| `src/regles.ts` | repère les problèmes et calcule la note |
| `src/reseau.ts` | envoie les requêtes et bloque les adresses internes |
| `src/https.ts`, `src/cookies.ts` | analysent le certificat, la redirection et les cookies |
| `src/limite.ts` | limite le nombre de scans |
| `src/index.ts` | version terminal |
| `src/app/` | interface web |

Le moteur ne dépend pas de l'interface : la version web et la version terminal utilisent le même code.

## Limites

- Le contenu de la CSP n'est pas évalué, seulement sa présence et `frame-ancestors`.
- Seuls les cookies de la page finale sont lus, pas ceux créés en JavaScript ou après une connexion.
- Un site dont le certificat est invalide n'est pas noté : le scan s'arrête et affiche la raison.
- Le compteur de scans est en mémoire, il n'est pas partagé entre plusieurs serveurs.

## Technologies

TypeScript, Next.js, React et le lanceur de tests intégré à Node.js.
