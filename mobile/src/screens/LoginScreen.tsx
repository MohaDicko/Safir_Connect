import React, { useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useDriverAuth } from "../context/AuthContext";

export default function LoginScreen() {
  const { lang, toggleLang, loginDemo, loginWithApi } = useDriverAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    setLoading(true);
    const res = await loginWithApi(email, password);
    setLoading(false);
    if (!res.ok && res.error) setError(res.error);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>SAFIR DRIVER</Text>
          <Text style={styles.subtitle}>
            {lang === "FR" ? "Feuille de route & Suivi GPS" : "Trip Sheet & GPS Tracking"}
          </Text>
        </View>
        <TouchableOpacity onPress={toggleLang} style={styles.langBtn}>
          <Text style={styles.langText}>{lang}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {lang === "FR" ? "Connexion Chauffeur" : "Driver Sign In"}
        </Text>

        {error && <Text style={styles.errorText}>{error}</Text>}

        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder={lang === "FR" ? "Email professionnel" : "Work Email"}
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder={lang === "FR" ? "Mot de passe" : "Password"}
          placeholderTextColor="#94A3B8"
          secureTextEntry
          style={styles.input}
        />

        <TouchableOpacity onPress={handleLogin} style={styles.primaryBtn} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>
              {lang === "FR" ? "Se connecter" : "Sign In"}
            </Text>
          )}
        </TouchableOpacity>

        <View style={styles.divider} />

        <Text style={styles.demoLabel}>
          {lang === "FR" ? "ACCÈS RAPIDE DÉMO" : "QUICK DEMO ACCESS"}
        </Text>

        <TouchableOpacity onPress={() => loginDemo("FLEET_DRIVER")} style={styles.demoBtn}>
          <Text style={styles.demoBtnTitle}>
            {lang === "FR" ? "Chauffeur Flotte (RBAC)" : "Fleet Driver (RBAC)"}
          </Text>
          <Text style={styles.demoBtnSub}>Amadou Traoré · Corridor Express Flotte</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => loginDemo("OWNER_DRIVER")} style={styles.demoBtn}>
          <Text style={styles.demoBtnTitle}>
            {lang === "FR" ? "Propriétaire-Chauffeur" : "Owner-Driver"}
          </Text>
          <Text style={styles.demoBtnSub}>Moussa Sidibé · Tarifs visibles</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0A1F44", padding: 20, justifyContent: "center" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  brand: { color: "#FFFFFF", fontSize: 24, fontWeight: "800", letterSpacing: 0.5 },
  subtitle: { color: "#F7931E", fontSize: 13, fontWeight: "600", marginTop: 2 },
  langBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.12)" },
  langText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 20, gap: 12 },
  cardTitle: { fontSize: 18, fontWeight: "800", color: "#0A1F44", marginBottom: 4 },
  errorText: { color: "#DC2626", fontSize: 12, fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: "#0F172A",
  },
  primaryBtn: { backgroundColor: "#1260EC", borderRadius: 12, paddingVertical: 13, alignItems: "center", marginTop: 4 },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  divider: { height: 1, backgroundColor: "#E2E8F0", marginVertical: 6 },
  demoLabel: { fontSize: 11, fontWeight: "700", color: "#64748B", letterSpacing: 0.8 },
  demoBtn: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 12, padding: 12 },
  demoBtnTitle: { fontSize: 14, fontWeight: "700", color: "#0A1F44" },
  demoBtnSub: { fontSize: 12, color: "#64748B", marginTop: 2 },
});
