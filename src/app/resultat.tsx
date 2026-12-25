import type { Etat } from "./actions.ts";

type Props = NonNullable<Etat["resultat"]>;

export function Resultat(props: Props) {
  const { site, note, score, problemes, redirectionHttps, joursCertificat, nombreCookies } = props;
  const redirection = redirectionHttps === null ? "non vérifiable" : redirectionHttps ? "oui" : "non";

  return (
    <section>
      {/* La classe note-A, note-B... choisit la couleur de toute la page. */}
      <div className={`bilan note-${note}`}>
        <p className="lettre" aria-label={`Note ${note}`}>
          {note}
        </p>
        <div>
          <h2>{site}</h2>
          <p>{score}/100</p>
          <p>
            Redirection HTTPS : {redirection}
            <br />
            Certificat : {joursCertificat === null ? "aucun" : `expire dans ${joursCertificat} jours`}
            <br />
            Cookies : {nombreCookies}
          </p>
        </div>
      </div>

      {problemes.length === 0 && <p className="total">Aucun problème détecté</p>}
      {problemes.length === 1 && <p className="total">1 problème détecté</p>}
      {problemes.length > 1 && <p className="total">{problemes.length} problèmes détectés</p>}

      {problemes.map((probleme) => (
        <div key={probleme.titre} className="probleme">
          <div>
            <h3>{probleme.titre}</h3>
            <p className={probleme.gravite}>Gravité {probleme.gravite}</p>
          </div>
          <div>
            <p>{probleme.risque}</p>
            <p>
              <strong>À faire :</strong> {probleme.correction}
            </p>
          </div>
        </div>
      ))}
    </section>
  );
}
