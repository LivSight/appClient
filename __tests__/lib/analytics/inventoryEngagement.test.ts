import {
  buildStockConsulteProps,
  produitRechercheDecision,
} from "@/lib/analytics/inventoryEngagement";

describe("buildStockConsulteProps", () => {
  const counts = {
    nbProduits: 4,
    qteTotale: 12,
    nbRupture: 1,
    nbDefectueux: 2,
    nbAlerte: 3,
  };

  it("marks a first load with products as an open consultation", () => {
    expect(buildStockConsulteProps({ mode: "initial", failed: false, ...counts })).toEqual({
      action: "ouverture",
      resultat: "ok",
      nb_produits: 4,
      qte_totale: 12,
      nb_rupture: 1,
      nb_defectueux: 2,
      nb_alerte: 3,
    });
  });

  it("treats a silent tab return as another open, and pull-to-refresh as a refresh", () => {
    expect(buildStockConsulteProps({ mode: "silent", failed: false, ...counts }).action).toBe(
      "ouverture",
    );
    expect(buildStockConsulteProps({ mode: "refresh", failed: false, ...counts }).action).toBe(
      "rafraichissement",
    );
  });

  it("uses vide when the load succeeds with no products", () => {
    expect(
      buildStockConsulteProps({
        mode: "initial",
        failed: false,
        ...counts,
        nbProduits: 0,
      }).resultat,
    ).toBe("vide");
  });

  it("reports erreur with zero counts when the load fails", () => {
    expect(
      buildStockConsulteProps({
        mode: "refresh",
        failed: true,
        ...counts,
      }),
    ).toEqual({
      action: "rafraichissement",
      resultat: "erreur",
      nb_produits: 0,
      qte_totale: 0,
      nb_rupture: 0,
      nb_defectueux: 0,
      nb_alerte: 0,
    });
  });

  it("clamps counts to non-negative integers", () => {
    expect(
      buildStockConsulteProps({
        mode: "initial",
        failed: false,
        nbProduits: 1.8,
        qteTotale: -4,
        nbRupture: Number.NaN,
        nbDefectueux: 2.2,
        nbAlerte: -1,
      }),
    ).toMatchObject({
      nb_produits: 1,
      qte_totale: 0,
      nb_rupture: 0,
      nb_defectueux: 2,
      nb_alerte: 0,
    });
  });
});

describe("produitRechercheDecision", () => {
  it("does not emit while the list is not ready or the query is empty", () => {
    expect(
      produitRechercheDecision({
        ready: false,
        query: "riz",
        nbResultats: 2,
        lastKey: null,
      }),
    ).toEqual({ nextKey: null, props: null });

    expect(
      produitRechercheDecision({
        ready: true,
        query: "   ",
        nbResultats: 2,
        lastKey: "riz\u00002",
      }),
    ).toEqual({ nextKey: null, props: null });
  });

  it("emits a hit or a miss with the result count and never the query", () => {
    const hit = produitRechercheDecision({
      ready: true,
      query: "  Riz  ",
      nbResultats: 2,
      lastKey: null,
    });
    expect(hit.props).toEqual({ nb_resultats: 2, resultat: "trouve" });
    expect(hit.props && "query" in hit.props).toBe(false);
    expect(hit.nextKey).not.toContain("query");

    const miss = produitRechercheDecision({
      ready: true,
      query: "absent",
      nbResultats: 0,
      lastKey: null,
    });
    expect(miss.props).toEqual({ nb_resultats: 0, resultat: "vide" });
  });

  it("emits once per distinct settled query and count, then again after the field is cleared", () => {
    const first = produitRechercheDecision({
      ready: true,
      query: "riz",
      nbResultats: 2,
      lastKey: null,
    });
    const repeat = produitRechercheDecision({
      ready: true,
      query: "riz",
      nbResultats: 2,
      lastKey: first.nextKey,
    });
    expect(repeat.props).toBeNull();

    const cleared = produitRechercheDecision({
      ready: true,
      query: "",
      nbResultats: 8,
      lastKey: first.nextKey,
    });
    const again = produitRechercheDecision({
      ready: true,
      query: "riz",
      nbResultats: 2,
      lastKey: cleared.nextKey,
    });
    expect(again.props).toEqual({ nb_resultats: 2, resultat: "trouve" });
  });

  it("emits again when the same query settles on a different result count", () => {
    const first = produitRechercheDecision({
      ready: true,
      query: "riz",
      nbResultats: 2,
      lastKey: null,
    });
    const changed = produitRechercheDecision({
      ready: true,
      query: "riz",
      nbResultats: 1,
      lastKey: first.nextKey,
    });
    expect(changed.props).toEqual({ nb_resultats: 1, resultat: "trouve" });
  });
});
