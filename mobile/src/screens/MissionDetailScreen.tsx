import React, { useState } from "react";
import {
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useDriverAuth } from "../context/AuthContext";
import { DriverMission, MISSION_STEPS, MissionStatus } from "../types";

export default function MissionDetailScreen({
  mission,
  onBack,
  onUpdateStatus,
  onAttachPod,
}: {
  mission: DriverMission;
  onBack: () => void;
  onUpdateStatus: (
    orderId: string,
    status: MissionStatus,
    locationLabel: string,
    lat?: number,
    lng?: number
  ) => Promise<void>;
  onAttachPod: (orderId: string, photoUri: string) => void;
}) {
  const { lang } = useDriverAuth();
  const [locationLabel, setLocationLabel] = useState(mission.currentLocationLabel);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(
    mission.latitude !== undefined && mission.longitude !== undefined
      ? { lat: mission.latitude, lng: mission.longitude }
      : null
  );
  const [capturingGps, setCapturingGps] = useState(false);

  const captureGps = async () => {
    setCapturingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("GPS", lang === "FR" ? "Permission GPS refusée." : "GPS permission denied.");
        setCapturingGps(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setGpsCoords({ lat: Number(loc.coords.latitude.toFixed(5)), lng: Number(loc.coords.longitude.toFixed(5)) });
    } catch {
      Alert.alert("GPS", lang === "FR" ? "Position simulée corridor RN1." : "Simulated corridor RN1 position.");
      setGpsCoords({ lat: 13.4317, lng: -6.2157 });
    }
    setCapturingGps(false);
  };

  const capturePodPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Caméra", lang === "FR" ? "Permission caméra requise." : "Camera permission required.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!result.canceled && result.assets[0]?.uri) {
      onAttachPod(mission.id, result.assets[0].uri);
    }
  };

  const currentIdx = MISSION_STEPS.findIndex((s) => s.key === mission.missionStatus);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← {lang === "FR" ? "Retour" : "Back"}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{mission.transportOrderNumber}</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.routeTitle}>{mission.route}</Text>
          <Text style={styles.subText}>{mission.shipperName}</Text>
          <Text style={styles.subText}>{mission.cargoSummary}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {lang === "FR" ? "Position & GPS Corridor" : "Corridor Position & GPS"}
          </Text>
          <TextInput
            value={locationLabel}
            onChangeText={setLocationLabel}
            placeholder={lang === "FR" ? "Ex: À Ségou (Corridor RN1)" : "Ex: Segou (RN1 Corridor)"}
            style={styles.input}
          />
          <TouchableOpacity onPress={captureGps} style={styles.gpsBtn} disabled={capturingGps}>
            <Text style={styles.gpsBtnText}>
              {capturingGps
                ? "..."
                : lang === "FR"
                  ? "📡 Capturer position GPS actuelle"
                  : "📡 Capture Current GPS"}
            </Text>
          </TouchableOpacity>
          {gpsCoords && (
            <Text style={styles.coordsText}>
              GPS: {gpsCoords.lat}, {gpsCoords.lng}
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {lang === "FR" ? "Mettre à jour le jalon" : "Update Mission Milestone"}
          </Text>
          <View style={styles.stepsGrid}>
            {MISSION_STEPS.map((st, idx) => {
              const active = idx <= currentIdx;
              return (
                <TouchableOpacity
                  key={st.key}
                  onPress={() =>
                    onUpdateStatus(mission.id, st.key, locationLabel, gpsCoords?.lat, gpsCoords?.lng)
                  }
                  style={[styles.stepBtn, active ? styles.stepBtnActive : styles.stepBtnIdle]}
                >
                  <Text style={[styles.stepText, active ? styles.stepTextActive : styles.stepTextIdle]}>
                    {idx + 1}. {lang === "FR" ? st.fr : st.en}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {lang === "FR" ? "Preuve de Livraison (BL / POD Signé)" : "Proof of Delivery (Signed POD)"}
          </Text>
          <TouchableOpacity onPress={capturePodPhoto} style={styles.podBtn}>
            <Text style={styles.podBtnText}>
              📷 {lang === "FR" ? "Photographier le BL signé" : "Take POD Photo"}
            </Text>
          </TouchableOpacity>
          {mission.podPhotoUri && (
            <Image source={{ uri: mission.podPhotoUri }} style={styles.podPreview} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  topBar: {
    backgroundColor: "#0A1F44",
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  backText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  headerTitle: { color: "#FFFFFF", fontWeight: "800", fontSize: 16 },
  content: { padding: 16, gap: 14 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#E2E8F0", gap: 10 },
  routeTitle: { fontSize: 17, fontWeight: "800", color: "#0A1F44" },
  subText: { fontSize: 13, color: "#475569" },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A" },
  input: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  gpsBtn: { backgroundColor: "#EFF6FF", borderWidth: 1, borderColor: "#1260EC", borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  gpsBtnText: { color: "#1260EC", fontWeight: "700", fontSize: 13 },
  coordsText: { fontSize: 12, color: "#059669", fontWeight: "700" },
  stepsGrid: { gap: 8 },
  stepBtn: { paddingVertical: 11, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1 },
  stepBtnActive: { backgroundColor: "#0A1F44", borderColor: "#0A1F44" },
  stepBtnIdle: { backgroundColor: "#FFFFFF", borderColor: "#CBD5E1" },
  stepText: { fontSize: 13, fontWeight: "700" },
  stepTextActive: { color: "#FFFFFF" },
  stepTextIdle: { color: "#334155" },
  podBtn: { backgroundColor: "#F7931E", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  podBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
  podPreview: { width: "100%", height: 180, borderRadius: 12, marginTop: 8 },
});
