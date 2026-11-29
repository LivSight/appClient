import { useCallback, useMemo, useRef, useState } from "react";
import LoadingState from "@/components/LoadingState";
import { View, Pressable } from "react-native";
import { router } from "expo-router";
import { useFocusEffect } from "expo-router/react-navigation";
import { colors, fonts, radii, spacing, typography } from "../../theme/tokens";
import ScreenLayout from "../../components/ScreenLayout";
import SectionHeader from "../../components/SectionHeader";
import AppText from "../../components/AppText";
import HomeTopBar from "../../components/HomeTopBar";
import TransactionCard from "../../components/TransactionCard";
import PromoBanner from "../../components/PromoBanner";
import CategoryGrid, { type CategoryItem } from "../../components/CategoryGrid";
import { listTransactions } from "@/lib/api/transactions";
import {
  mapTransactionToCardItem,
  sortTransactionsForDisplay,
} from "@/lib/api/transactionUi";
import type { User } from "@/lib/api/users";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { usePullToRefresh } from "@/lib/hooks/usePullToRefresh";
import { formatDbText } from "@/lib/formatDisplayText";
import { getUnreadInAppNotificationCount } from "@/lib/notifications/inAppNotifications";
import { shouldRefreshInAppNotifications } from "@/lib/push/notificationRouting";
import { usePushRefresh } from "@/lib/push/usePushRefresh";
import { useEcranChargeTracking } from "@/lib/analytics/useEcranChargeTracking";
import { logger } from "@/lib/logger";
const CATEGORIES: CategoryItem[] = [
  { title: "Livraison", iconName: "solar:delivery-bold-duotone", onPress: () => router.push("/ma-demande-livraison") },
  { title: "Expédition", iconName: "solar:rocket-bold-duotone", onPress: () => router.push({ pathname: "/ma-demande-expedition", params: { quartier: "" } }) },
  { title: "Course", iconName: "solar:routing-bold-duotone", onPress: () => router.push("/ma-demande-livraison") },
  { title: "Ramassage", iconName: "solar:hand-shake-bold-duotone", onPress: () => router.push({ pathname: "/ma-demande-livraison", params: { mode: "pickup", quartier: "" } }) },
];

export default function AccueilScreen() {
  const [txns, setTxns] = useState<Awaited<ReturnType<typeof listTransactions>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const loadTransactions = useCallback(async (mode: "initial" | "refresh" | "silent" = "initial") => {
    const t0 = Date.now();
    logger.info("perf", "accueil:loadTransactions start", { mode });
    try {
      if (mode === "initial") setLoading(true);
      setError(null);
      const data = await listTransactions({ limit: 5 });
      setTxns(data);
      logger.info("perf", "accueil:loadTransactions done", { mode, totalMs: Date.now() - t0, count: data.length });
    } catch (e: unknown) {
      logger.info("perf", "accueil:loadTransactions failed", { mode, totalMs: Date.now() - t0 });
      setError(String(e instanceof Error ? e.message : e ?? "Erreur"));
      // A failed background refresh must not blank the card the user is looking at.
      if (mode !== "silent") setTxns([]);
    } finally {
      if (mode === "initial") setLoading(false);
    }
  }, []);

  const loadUser = useCallback(async () => {
    try {
      const data = await getCurrentUser();
      setUser(data);
    } catch {
      setUser(null);
    }
  }, []);

  const loadUnreadNotifications = useCallback(async () => {
    try {
      setUnreadNotifications(await getUnreadInAppNotificationCount());
    } catch {
      setUnreadNotifications(0);
    }
  }, []);

  const refreshHome = useCallback(async () => {
    await Promise.all([loadTransactions("refresh"), loadUser(), loadUnreadNotifications()]);
  }, [loadTransactions, loadUser, loadUnreadNotifications]);

  const { refreshing, onRefresh } = usePullToRefresh(refreshHome);

  useEcranChargeTracking({ ecran: "accueil", ready: !loading });

  usePushRefresh(shouldRefreshInAppNotifications, () => {
    void loadUnreadNotifications();
  });

  // Full loader only on the very first load; later tab focuses refresh silently
  // so the recent-order card stays on screen instead of flashing a spinner.
  const hasLoadedOnceRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      void loadTransactions(hasLoadedOnceRef.current ? "silent" : "initial").finally(() => {
        hasLoadedOnceRef.current = true;
      });
    }, [loadTransactions]),
  );

  useFocusEffect(
    useCallback(() => {
      void loadUser();
    }, [loadUser]),
  );

  useFocusEffect(
    useCallback(() => {
      void loadUnreadNotifications();
    }, [loadUnreadNotifications]),
  );

  const displayName = useMemo(() => {
    const first = formatDbText(user?.first_name);
    const fullName = formatDbText(user?.name);
    return first || fullName || "—";
  }, [user?.first_name, user?.name]);

  const initials = useMemo(() => {
    const first = String(user?.first_name ?? "").trim();
    const last = String((user as any)?.last_name ?? "").trim();
    if (first || last) {
      const a = first ? first[0] : "";
      const b = last ? last[0] : "";
      const s = `${a}${b}`.trim();
      return s.length ? s : "A";
    }
    const name = String(user?.name ?? "").trim();
    if (!name) return "A";
    const parts = name.split(/\s+/).filter(Boolean);
    const a = parts[0]?.[0] ?? "";
    const b = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
    const s = `${a}${b}`.trim();
    return s.length ? s : "A";
  }, [user]);

  const recentUi = useMemo(() => {
    const sorted = sortTransactionsForDisplay(txns);
    const first = sorted[0];
    return first ? mapTransactionToCardItem(first) : null;
  }, [txns]);
  const hasRecent = Boolean(recentUi?.id);

  return (
    <ScreenLayout
      refreshing={refreshing}
      onRefresh={onRefresh}
      header={
        <View style={{ paddingBottom: 20 }}>
          <HomeTopBar
            onProfilePress={() => router.push("/profile")}
            onNotificationsPress={() => router.push("/notifications")}
            unreadNotificationCount={unreadNotifications}
            initials={initials}
          />
          <AppText style={[typography.screenTitle, { fontSize: 26, lineHeight: 34 }]} numberOfLines={2}>
            {displayName !== "—" ? `Bonjour ${displayName}` : "Bonjour"}
          </AppText>
        </View>
      }
    >
      {/* Category Grid */}
      <View style={{ marginBottom: spacing.sectionGap }}>
        <SectionHeader title="De quels services avez-vous besoin aujourd'hui ?" style={{ marginBottom: 16 }} />
        <CategoryGrid items={CATEGORIES} variant={hasRecent ? "row" : "grid"} />
      </View>

      {/* Recent Deliveries */}
      {loading || error || hasRecent ? (
        <View style={{ marginBottom: spacing.sectionGap }}>
          <SectionHeader
            title="Dernière commande"
            linkLabel="Voir tout"
            onLinkPress={() => router.push("/(tabs)/livraison")}
            style={{ marginBottom: 16 }}
          />

          {loading && !refreshing ? (
            <View style={{ borderRadius: radii.card, backgroundColor: colors.white, padding: 20 }}>
              <LoadingState />
            </View>
          ) : error ? (
            <View style={{ borderRadius: radii.card, backgroundColor: colors.white, padding: 20 }}>
              <AppText style={{ ...typography.cardTitle, fontSize: 16, lineHeight: 24 }} numberOfLines={2}>
                Impossible de charger vos commandes
              </AppText>
              <AppText style={{ ...typography.subtitle, marginTop: 6 }} numberOfLines={3} ellipsizeMode="tail">
                {error}
              </AppText>
              <Pressable
                onPress={() => {
                  void loadTransactions();
                }}
                style={{ marginTop: 14, alignSelf: "flex-start" }}
                hitSlop={10}
              >
                <AppText style={{ ...typography.bodyRegular, fontFamily: fonts.bodyBold, color: colors.primary }} numberOfLines={1}>
                  Réessayer
                </AppText>
              </Pressable>
            </View>
          ) : recentUi ? (
            <TransactionCard item={recentUi} />
          ) : null}
        </View>
      ) : null}

      {/* Promo Banner — welcome offer for new clients, re-order prompt for returning ones */}
      {!loading && !refreshing && !error ? (
        txns.length === 0 ? (
          <PromoBanner />
        ) : (
          <PromoBanner
            label="Besoin d'une livraison ?"
            title={"Commandez en 30 secondes,\non s'occupe du reste"}
            ctaLabel="Nouvelle livraison"
          />
        )
      ) : null}
    </ScreenLayout>
  );
}
