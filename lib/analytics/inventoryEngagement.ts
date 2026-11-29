export type StockConsultMode = "initial" | "refresh" | "silent";
export type StockConsultAction = "ouverture" | "rafraichissement";
export type StockConsultResultat = "ok" | "vide" | "erreur";

export type StockConsulteProps = {
  action: StockConsultAction;
  resultat: StockConsultResultat;
  nb_produits: number;
  qte_totale: number;
  nb_rupture: number;
  nb_defectueux: number;
  nb_alerte: number;
};

export type ProduitRechercheProps = {
  nb_resultats: number;
  resultat: "trouve" | "vide";
};

function nonNegInt(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

/**
 * Properties for `stock_consulte`. A failed load reports `erreur` and zeros
 * so a stale on-screen snapshot is not sent as a successful consultation.
 */
export function buildStockConsulteProps(input: {
  mode: StockConsultMode;
  failed: boolean;
  nbProduits: number;
  qteTotale: number;
  nbRupture: number;
  nbDefectueux: number;
  nbAlerte: number;
}): StockConsulteProps {
  const action: StockConsultAction = input.mode === "refresh" ? "rafraichissement" : "ouverture";
  if (input.failed) {
    return {
      action,
      resultat: "erreur",
      nb_produits: 0,
      qte_totale: 0,
      nb_rupture: 0,
      nb_defectueux: 0,
      nb_alerte: 0,
    };
  }

  const nbProduits = nonNegInt(input.nbProduits);
  return {
    action,
    resultat: nbProduits === 0 ? "vide" : "ok",
    nb_produits: nbProduits,
    qte_totale: nonNegInt(input.qteTotale),
    nb_rupture: nonNegInt(input.nbRupture),
    nb_defectueux: nonNegInt(input.nbDefectueux),
    nb_alerte: nonNegInt(input.nbAlerte),
  };
}

/**
 * Decide whether a settled stock search should emit `produit_recherche`.
 * `nextKey` stays in memory for dedupe and is never sent. The query text is
 * not part of `props`.
 */
export function produitRechercheDecision(input: {
  ready: boolean;
  query: string;
  nbResultats: number;
  lastKey: string | null;
}): { nextKey: string | null; props: ProduitRechercheProps | null } {
  const query = input.query.trim();
  if (query.length === 0) return { nextKey: null, props: null };
  if (!input.ready) return { nextKey: input.lastKey, props: null };

  const nbResultats = nonNegInt(input.nbResultats);
  const nextKey = `${query}\u0000${nbResultats}`;
  if (nextKey === input.lastKey) return { nextKey, props: null };

  return {
    nextKey,
    props: {
      nb_resultats: nbResultats,
      resultat: nbResultats > 0 ? "trouve" : "vide",
    },
  };
}
