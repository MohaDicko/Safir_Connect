import React from "react";
import {
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useDriverAuth } from "../context/AuthContext";
import { DriverMission, MISSION_STEPS } from "../types";

export default function MissionsScreen({
  missions,
  pendingCount,
  onSelectMission,
  onSyncNow,
}: {
  missions: DriverMission[];
  pendingCount: number;
  onSelectMission: (mission: DriverMission) => void;
  onSyncNow: () => void;
}) {
  const { session, lang, toggleLang, logout } = useDriverAuth();
  const isFleetDriver = session?.role === "FLEET_DRIVER";

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>Safir Driver</Text>
          <Text style={styles.userSub}>
            {session?.fullName} · {session?.carrierName}
          </Text>
        </View>
        <View style={styles.topActions}>
          <TouchableOpacity onPress={toggleLang} style={styles.pillBtn}>
            <Text style={styles.pillText}>{lang}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={logout} style={styles.pillBtn}>
            <Text style={styles.pillText}>{lang === "FR" ? "Quitter" : "Exit"}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {isFleetDriver && (
        <View style={styles.rbacBanner}>
          <Text style={styles.rbacText}>
            {lang === "FR"
              ? "RBAC Chauffeur Flotte : Tarifs masqués. Seules vos feuilles de route sont affichées."
              : "Fleet Driver RBAC: Rates hidden. Only assigned trip sheets are shown."}
          </Text>
        </View>
      )}

      {pendingCount > 0 && (
        <TouchableOpacity onPress={onSyncNow} style={styles.syncBanner}>
          <Text style={styles.syncText}>
            {lang === "FR"
              ? `${pendingCount} mise(s) à jour hors-ligne en attente · Toucher pour synchroniser`
              : `${pendingCount} offline update(s) queued · Tap to sync`}
          </Text>
        </TouchableOpacity>
      )}

      <FlatList
        data={missions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const stepLabel =
            MISSION_STEPS.find((s) => s.key === item.missionStatus)?.[lang === "FR" ? "fr" : "en"] ??
            item.missionStatus;
          return (
            <TouchableOpacity onPress={() => onSelectMission(item)} style={styles.card}>
              <View style={styles.cardRow}>
                <Text style={styles.bctNum}>{item.transportOrderNumber}</Text>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>{stepLabel}</Text>
                </View>
              </View>
              <Text style={styles.routeText}>{item.route}</Text>
              <Text style={styles.cargoText}>{item.cargoSummary}</Text>
              <Text style={styles.locText}>📍 {item.currentLocationLabel}</Text>
              {!isFleetDriver && item.agreedPrice !== undefined && (
                <Text style={styles.priceText}>
                  {item.agreedPrice.toLocaleString("fr-FR")} {item.currencyCode}
                </Text>
              )}
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  topBar: {
    backgroundColor: "#0A1F44",
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  userSub: { color: "#CBD5E1", fontSize: 12, marginTop: 2 },
  topActions: { flexDirection: "row", gap: 8 },
  pillBtn: { backgroundColor: "rgba(255,255,255,0.14)", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  pillText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  rbacBanner: { backgroundColor: "#FEF3C7", paddingHorizontal: 16, paddingVertical: 10 },
  rbacText: { color: "#92400E", fontSize: 12, fontWeight: "600" },
  syncBanner: { backgroundColor: "#DBEAFE", paddingHorizontal: 16, paddingVertical: 10 },
  syncText: { color: "#1E40AF", fontSize: 12, fontWeight: "700" },
  listContent: { padding: 16, gap: 12 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#E2E8F0", gap: 6 },
  cardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bctNum: { color: "#1260EC", fontSize: 15, fontWeight: "800" },
  statusBadge: { backgroundColor: "#FFF7ED", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusText: { color: "#EA580C", fontSize: 11, fontWeight: "700" },
  routeText: { fontSize: 15, fontWeight: "700", color: "#0F172A" },
  cargoText: { fontSize: 13, color: "#475569" },
  locText: { fontSize: 12, color: "#1260EC", fontWeight: "600", marginTop: 2 },
  priceText: { fontSize: 13, color: "#059669", fontWeight: "800", marginTop: 4 },
});
