# LivSight — Analytics PostHog (App client)

Intégration de PostHog (EU cloud) dans l'**app client** : `$screen` à noms stables, identité liée à la session Keycloak, catalogue typé de **28** events métier/features/UX/fiabilité/stock, super property `app_source: "app_client"`, et capture scrubbée de `$exception` (projets PostHog partagés entre apps).

**Dernière mise à jour :** 2026-11-29  
**Région :** EU — `https://eu.i.posthog.com`  
**Plan LIV-132 :** [SCREEN_UX_ANALYTICS_PLAN.md](./SCREEN_UX_ANALYTICS_PLAN.md)  
**Plan LIV-133 :** [MOBILE_PERFORMANCE_RELIABILITY_PLAN.md](./MOBILE_PERFORMANCE_RELIABILITY_PLAN.md)  
**Plan LIV-135 :** [OPERATIONAL_ENGAGEMENT_ANALYTICS_PLAN.md](./OPERATIONAL_ENGAGEMENT_ANALYTICS_PLAN.md)  
**Plan LIV-130 :** [INVENTORY_ENGAGEMENT_PLAN.md](./INVENTORY_ENGAGEMENT_PLAN.md)  
**Voir aussi :** [PUSH_NOTIFICATIONS_CLIENT.md](./PUSH_NOTIFICATIONS_CLIENT.md) (events `notification_*`)

---

## État de l'intégration

| Maillon | Statut |
|---------|--------|
| SDK `posthog-react-native` + provider | ✅ |
| `$screen` manuel (noms stables + dedupe) — `captureScreens: false` | ✅ (LIV-132) |
| `identify(keycloakId)` au login / `reset()` au logout | ✅ |
| Catalogue typé des **28** events (P1–P6) | ✅ |
| Super property `app_source: "app_client"` | ✅ |
| Perf / fiabilité (`demarrage_app`, `ecran_charge`, API, offline, `$exception`) | ✅ (LIV-133) |
| Dev local → *LivSight Development* (clé dans `.env`) | ✅ |
| Staging / preview (EAS) → *LivSight Development* | ✅ clé présente (confirmé produit) |
| Build production → *LivSight Production* (expo.dev, env `production`) | ✅ |
| Dashboard engagement opérationnel (Development) | ✅ référence design seulement — [board Dev](https://eu.posthog.com/project/309706/dashboard/1159076) |
| Dashboard engagement opérationnel (Production) | ✅ **canonique** — [board Prod](https://eu.posthog.com/project/309875/dashboard/1159090) (`1159090`, TZ UTC) |

**Après rollout store :** confirmer sur *LivSight Production → Activity* que les events arrivent avec `app_source: app_client` (y compris LIV-133).

---

## Architecture

```
lib/analytics/
├── posthogConfig.ts             # Lit EXPO_PUBLIC_POSTHOG_API_KEY/HOST ; null = désactivé
├── client.ts                    # Singleton PostHog + register(app_source)
├── AnalyticsProvider.tsx        # <PostHogProvider> ; captureScreens: false
├── events.ts                    # Catalogue typé AnalyticsEvents + track()
├── mappers.ts                   # Raisons d'échec, normalisation endpoint, scroll
├── performance.ts               # duree_s, seuil API lente (3 s)
├── demarrage.ts                 # Bootstrap → demarrage_app (1×)
├── ecranCharge.ts               # Décision d'émission ecran_charge
├── connexionPerdue.ts           # Online→offline + debounce
├── scrubException.ts            # Scrub + capture $exception
├── installExceptionCapture.ts   # Chaîne sur ErrorUtils après Sentry
├── screenNames.ts               # Pathname → nom d'écran stable + dedupe $screen
├── emptyUx.ts                   # Classification recherche vide / état vide
├── useAnalyticsIdentity.ts      # identify / reset
├── useScreenAnalytics.ts        # $screen sur navigation Expo Router
├── useEmptyUxTracking.ts        # recherche_sans_resultat / etat_vide_affiche
├── useEcranChargeTracking.ts    # ecran_charge (prêt données)
├── useDemarrageAppTracking.ts   # demarrage_app
├── useConnexionPerdueTracking.ts# NetInfo → connexion_perdue
└── useQuartierLookupTracking.ts # quartier_recherche
```

**Principes :**

1. **Clé absente = tout désactivé.** `getPostHogConfig()` → `null` sans `EXPO_PUBLIC_POSTHOG_API_KEY` → pas de provider, `track()` / `screen()` no-op.
2. **Noms d'events figés.** Tout nouvel event s'ajoute d'abord dans `AnalyticsEvents` (`lib/analytics/events.ts`).
3. **Zéro PII.** Pas de noms, téléphones, adresses, montants, **ni requête de recherche brute**. `erreur_api` / latence masquent les IDs (`normalizeEndpoint`). `$exception` scrubbe URLs, Bearer, emails, UUIDs. Identité = `keycloakId` (UUID technique).
4. **Fire-and-forget.** `track()` / capture écran / exception n'échouent jamais vers l'UI.
5. **Un event = un point de capture** (+ dedupe explicite pour `$screen`, empty/search, `demarrage_app`, `ecran_charge`, offline).
6. **`app_source: "app_client"`** via `client.register()` — filtrer tous les insights dessus.

## Architecture des projets PostHog

| Projet PostHog | Contenu |
|----------------|---------|
| **LivSight Development** (`309706`) | apps en dev / staging |
| **LivSight Production** (`309875`) | apps en production |

Filtrer par `app_source` (`app_client` pour cette app).

## Séparation des environnements

| Build | Source de la clé | Projet PostHog |
|-------|------------------|----------------|
| Dev (Xcode/Metro) | `.env` local (jamais commité) | LivSight Development |
| Staging / preview (EAS) | variable expo.dev (clé Development) | LivSight Development |
| Production (EAS) | expo.dev → env **production** | LivSight Production |

⚠️ **Repo public** : pas de clés dans `eas.json` (seul `EXPO_PUBLIC_POSTHOG_HOST` y est). Clés d'ingestion sur expo.dev / `.env` local uniquement.

```bash
# .env (dev) — jamais commité
EXPO_PUBLIC_POSTHOG_API_KEY=phc_...
EXPO_PUBLIC_POSTHOG_HOST=https://eu.i.posthog.com
```

## Navigation — `$screen`

- **Pas** d'autocapture d'écrans (`captureScreens: false`) pour éviter les doublons.
- `useScreenAnalytics(pathname)` appelle `client.screen(stableName)` une fois par navigation réelle (dedupe re-render).
- Noms stables : table dans [SCREEN_UX_ANALYTICS_PLAN.md — appendix C](./SCREEN_UX_ANALYTICS_PLAN.md#c-proposed-stable-screen-names-phase-2) (`accueil`, `courses`, `livraison_detail`, …). Les segments dynamiques (id, uuid) sont exclus du nom.
- Toujours avec `app_source: app_client` (super property).
- Autres lifecycle SDK : Application Opened/Backgrounded/Installed/Updated, device context, `$identify` / `reset`.
- **`$screen` ≠ `ecran_charge`** — navigation vs temps jusqu’à prêt (données / état vide).

## Catalogue des events (26)

### P1 — Métier

| Event | Déclencheur | Propriétés |
|-------|-------------|------------|
| `demande_soumise` | succès `createTransaction` (écrans resume) | `flow`, `source`, `nb_produits` |
| `demande_echouee` | échec `createTransaction` | `flow`, `source`, `erreur` (≤120c) |
| `demande_abandonnee` | démontage resume sans soumission | `flow`, `etape` (`resume`) |
| `connexion_reussie` | succès `login()` | — |
| `connexion_echouee` | échec `login()` | `raison` : identifiants / serveur / reseau / inconnue |
| `annulation_demandee` | succès `cancelTransaction` | `raison` |
| `ajout_stock_soumis` | succès `createPackage` | `nb_produits` |
| `ajout_stock_echoue` | échec `createPackage` | `erreur` |

### P2 — Features

| Event | Déclencheur | Propriétés |
|-------|-------------|------------|
| `quartier_recherche` | lookup tarif résolu (resume), 1×/quartier | `terme`, `trouve` — `trouve: false` = hors couverture (expansion) |
| `rapport_visualise` | PDF chargé | `type_rapport`, `periode` |
| `document_telecharge` | partage ou téléchargement PDF | `type_rapport`, `periode`, `action` |
| `document_echec` | échec PDF | `type_rapport`, `erreur` |
| `courses_filtrees` | filtre Mes Courses | `filtre_statut`, `filtre_periode` |
| `notification_recue` | push reçue | `type` |
| `notification_ouverte` | tap push | `type`, `ecran_cible` |
| `tarif_zone_consulte` | ouverture tarifs-zone | `zone` (id) |

### P3 — Profondeur

| Event | Déclencheur | Propriétés |
|-------|-------------|------------|
| `rapport_scroll` | paliers 50/100 sur Rapports | `profondeur` |
| `conversation_ouverte` | montage inbox/[id] | — |
| `erreur_api` | 5xx **ou** échec réseau (`statut: 0`) dans `apiFetch` | `endpoint` normalisé, `statut`, `duree_s` |

### P4 — UX empty / search (LIV-132)

| Event | Déclencheur | Propriétés |
|-------|-------------|------------|
| `recherche_sans_resultat` | recherche libre → 0 résultat (stock, tarifs, conversations) | `contexte` uniquement — **pas** la requête |
| `etat_vide_affiche` | liste / filtre vide affiché | `ecran`, `motif` (`liste_vide` \| `filtre`) |

**Exclusion mutuelle :** si une recherche active explique le vide → seulement `recherche_sans_resultat`, jamais les deux.

Écrans `etat_vide_affiche` : `stock`, `tarifs`, `courses`, `conversations`, `notifications`, `tarifs_zone`, `rapports`.

### P5 — Performance / fiabilité (LIV-133)

Durées client en **`duree_s`** (secondes, éventuellement fractionnaires). Les apps sœurs (`app_agent`, `app_livreur`) utilisent souvent **`duree_ms`** — **ne pas mélanger** dans un insight sans conversion.

| Event | Déclencheur | Propriétés |
|-------|-------------|------------|
| `demarrage_app` | 1× : bootstrap JS → première UI interactive (splash auth terminé) | `duree_s` |
| `ecran_charge` | Montage écran → prêt (fin chargement initial) | `ecran` (nom `$screen` stable), `duree_s` |
| `api_latence_lente` | Fin d’un `apiFetch` avec `duree_s` ≥ **3** | `endpoint`, `statut`, `duree_s` |
| `requete_reessayee` | 401 → refresh silencieux → retry | `endpoint`, `motif: "auth_refresh"` |
| `connexion_perdue` | Online → offline (NetInfo), debounce ~2 s | `type_reseau` (wifi / cellular / …). **Needs a native rebuild** after adding `@react-native-community/netinfo`; until then the hook no-ops (app still boots). |

**Écrans `ecran_charge` v1 :** `accueil`, `courses`, `stock`, `rapports`, `livraison_detail`, `expedition_detail`.

**API :** chaque `apiFetch` est **chronométré** (dénominateur interne / latence), mais **aucun event n’est émis sur succès rapide** (évite le flood). Seuls lenteur, erreur 5xx/réseau et retry auth partent vers PostHog.

### P6 — Engagement stock (LIV-130)

Comptes sûrs, type d'action et statut de résultat uniquement. Pas de nom de produit, pas de texte de recherche.

| Event | Déclencheur | Propriétés |
|-------|-------------|------------|
| `stock_consulte` | Fin de chaque chargement de l'onglet Stock (`listPackages`) : premier affichage et retour sur l'onglet = `ouverture` ; pull-to-refresh = `rafraichissement` | `action` (`ouverture` \| `rafraichissement`), `resultat` (`ok` \| `vide` \| `erreur`), `nb_produits`, `qte_totale`, `nb_rupture`, `nb_defectueux`, `nb_alerte` (lignes qty &lt; 3, même règle que le badge). Échec → `erreur` et comptes à 0 |
| `produit_recherche` | Recherche libre de l'onglet Stock, une fois par texte saisi stabilisé (~400 ms) et par nombre de résultats. Le champ vidé réarme le dedupe | `nb_resultats`, `resultat` (`trouve` \| `vide`). **Pas** la requête |

Un échec de recherche (0 résultat) émet aussi `recherche_sans_resultat` (`contexte: stock`). Les deux events restent : l'un décrit l'action de recherche, l'autre l'état UX vide. `$screen` = `stock` et `ecran_charge` restent des signaux de navigation / temps de chargement, pas des alias de `stock_consulte`.

### Hors catalogue typé `track()`

| Signal | Déclencheur | Notes |
|--------|-------------|--------|
| `$screen` | Navigation Expo Router | Voir section Navigation |
| `$exception` | Handler global RN (après Sentry) | Message scrubbé ; **pas** d’autocapture PostHog Error Tracking ; Sentry reste l’outil crash |
| `Application Opened` etc. | Lifecycle SDK | Opens / user (LIV-135) |

## Alias et features indisponibles

| Nom demandé / générique | Statut |
|-------------------------|--------|
| `action_echouee` | **Non ajouté** — utiliser `demande_echouee`, `connexion_echouee`, `ajout_stock_echoue`, `document_echec`, `erreur_api` |
| `support_contacte` | **Indisponible** — pas de surface « contacter le support » dans l'app |
| Recherche quartier hors zone | Rester sur `quartier_recherche` + `trouve: false` (pas `recherche_sans_resultat`) |
| Notification lifecycle avancé | **LIV-23** |
| Session replay | **LIV-31** |
| `rapport_consulte` (legacy) | **Ne pas utiliser** pour l'app client — trafic `app_agent` ; client = `rapport_visualise` |
| Taux d'erreur API (%) dans PostHog | **Toujours indisponible en v1** — pas d’event « succès » ; board LIV-135 = **count** `erreur_api`. Latence observable via `api_latence_lente` + `duree_s` sur erreurs. Un % complet demanderait un compteur de volume (hors scope LIV-133). |
| `duration_ms` (libellé Linear) | Client = **`duree_s`** ; sœurs = souvent `duree_ms` |
| Livraisons terminées / user | **Indisponible** — utiliser « demandes soumises » (`demande_soumise`), pas le statut transporteur |
| Autocapture exceptions PostHog | **Désactivée** — capture manuelle scrubbée uniquement |
| `produit_consulte` | **Indisponible** (LIV-130) — les cartes stock ne s'ouvrent pas ; `info-produit-en-stock` est une étape de demande |
| `historique_stock_consulte` | **Indisponible** — pas d'écran d'historique. Le PDF du jour reste `rapport_visualise` (`type_rapport: stock`) |
| `alerte_stock_consultee` | **Indisponible** — badge / puce / pastille rouge seulement. Le volume est `nb_alerte` sur `stock_consulte`. Un push stock reste `notification_ouverte` |
| `reapprovisionnement_demande` | **Indisponible** — « Ajouter un produit » est masqué. Le submit caché reste `ajout_stock_soumis` / `ajout_stock_echoue` |

---

## Dashboard engagement opérationnel (LIV-135)

Board PostHog pour mesurer l'usage opérationnel réel (pas seulement les opens).  
**Production (canonique, Prod-only) :** [Client operational engagement](https://eu.posthog.com/project/309875/dashboard/1159090) (projet `309875`, TZ **UTC**, `week_start_day` = Monday).  
**Development (référence design) :** [Client operational engagement](https://eu.posthog.com/project/309706/dashboard/1159076) (projet `309706`, TZ **UTC**).

### Règles communes

- Filtrer **toujours** `app_source = app_client` (projets partagés avec d'autres apps).
- Semaines **lundi–dimanche** (documenter le TZ du projet PostHog — UTC sur Dev `309706`).
- Identité = utilisateur Keycloak (`keycloakId`) — **pas** d'entité « merchant ».
- Board v1 : catalogue métier/UX + `$screen` + `Application Opened` (LIV-133 n’impose pas de nouveaux tiles sur ce board).

### Métriques → events

| Métrique (board) | Signal | Dénominateur / notes |
|------------------|--------|----------------------|
| Active users (W/M) | Unique users avec `$screen` | Semaine / mois complets |
| Engaged users (hebdo) | Unique users avec `demande_soumise` **OU** (`$screen` ∧ `$screen_name = stock`) **OU** `stock_consulte` **OU** `rapport_visualise` **OU** `courses_filtrees` **OU** `notification_ouverte` | OR PostHog `GroupNode`. `$screen` stock conservé pour l'historique |
| Consultations stock | Unique users `stock_consulte`, découpage `resultat` | Filtre `app_source` |
| Recherches produit | Unique users `produit_recherche`, découpage `resultat` | Pas de texte recherché |
| Consultations avec alerte basse | Unique users `stock_consulte` où `nb_alerte` &gt; 0 | Proxy de `alerte_stock_consultee`, qui n'existe pas |
| Rapports consultés | Unique users `rapport_visualise`, découpage `type_rapport` | Distinct des téléchargements (`document_telecharge`) |
| Demandes non abouties | Unique users `demande_echouee` et `demande_abandonnee` | Deux séries sur le même graphique |
| Filtres livraisons | Unique users `courses_filtrees`, découpage `filtre_statut` | Signal livraison déjà capturé |
| Notifications ouvertes | Unique users `notification_ouverte`, découpage `ecran_cible` | Lifecycle avancé reste **LIV-23** |
| Feature adoption | Unique users par `$screen_name` | Breakdown sur `$screen` |
| Active days | Stickiness sur `$screen` | Jours d'activité sur 30 j |
| Rétention 30 j | Retention `$screen` → `$screen` | First-time cohorts |
| Inactive | Lifecycle `$screen` — statut **dormant** | Proxy « inactif » |
| Opens / user | `Application Opened` total ÷ unique openers | Formule `A/B` |
| Report downloads | `document_telecharge` | Peut être vide si flux non exercé en Dev |
| API reliability | Count `erreur_api` | **Pas** un % |
| Demandes / user | `demande_soumise` total ÷ unique requesters | Soumissions, pas livraisons terminées |

Détail phases / handoff agents : [OPERATIONAL_ENGAGEMENT_ANALYTICS_PLAN.md](./OPERATIONAL_ENGAGEMENT_ANALYTICS_PLAN.md).  
Perf / fiabilité (instrumentation) : [MOBILE_PERFORMANCE_RELIABILITY_PLAN.md](./MOBILE_PERFORMANCE_RELIABILITY_PLAN.md).

## Ajouter un nouvel event

1. Déclarer le nom + propriétés dans `AnalyticsEvents` (`lib/analytics/events.ts`).
2. Appeler `track("mon_event", { ... })` au point de capture **unique**.
3. Logique non triviale → helper pur (`mappers.ts`, `emptyUx.ts`, `screenNames.ts`, `performance.ts`, …) + test sous `__tests__/lib/analytics/`.

## Latence & debug

- Batch SDK : ~20 events ou ~10 s ; flush en arrière-plan.
- Visible dans **Activity** (eu.posthog.com) en < 1 min.
- VPN / bloqueurs DNS peuvent empêcher `eu.i.posthog.com`.

## Tests

`__tests__/lib/analytics/` — config, client (`app_source`), `track`, mappers, identité, **screenNames**, **emptyUx**, **performance**, **demarrage**, **ecranCharge**, **connexionPerdue**, **scrubException**, **inventoryEngagement**.

```bash
npm test -- --testPathPattern=lib/analytics
```

## Historique (résumé)

1. SDK + env + identité + catalogue métier/features/profondeur.
2. Projets partagés Development/Production + `app_source: app_client`.
3. **LIV-132** — `$screen` stable + dedupe ; `recherche_sans_resultat` / `etat_vide_affiche` ; docs alias / indisponibles.
4. **LIV-135** — dashboard engagement opérationnel **Prod-only** ([1159090](https://eu.posthog.com/project/309875/dashboard/1159090)) ; métriques documentées ; Dev board = référence.
5. **LIV-133** — perf/fiabilité : `duree_s`, `demarrage_app`, `ecran_charge`, `api_latence_lente`, `requete_reessayee`, `connexion_perdue`, `$exception` scrubbé.
