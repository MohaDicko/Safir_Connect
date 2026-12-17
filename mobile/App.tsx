import React, { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { AuthProvider, useDriverAuth } from "./src/context/AuthContext";
import LoginScreen from "./src/screens/LoginScreen";
import MissionsScreen from "./src/screens/MissionsScreen";
import MissionDetailScreen from "./src/screens/MissionDetailScreen";
import {
  API_BASE_URL,
  enqueueStatusUpdate,
  flushOfflineQueue,
  getOfflineQueue,
} from "./src/services/offlineSync";
import { DriverMission, MissionStatus } from "./src/types";

const INITIAL_DRIVER_MISSIONS: DriverMission[] = [
  {
    id: "bct-1",
    transportOrderNumber: "BCT-20261211-209",
    requestNumber: "TR-20261211-118",
    shipperName: "Bamako Négoce & Distribution",
    carrierName: "Corridor Express Flotte",
    route: "Kayes (ML) → Bamako (ML)",
    cargoSummary: "Ciment CEM II 42.5 · 40 tonnes (BE-USINE-8810)",
    agreedPrice: 820000,
    currencyCode: "XOF",
    missionStatus: "InTransit",
    currentLocationLabel: "À Ségou (Corridor RN1)",
    latitude: 13.4317,
    longitude: -6.2157,
    updatedAt: new Date().toISOString(),
  },
  {
    id: "bct-2",
    transportOrderNumber: "BCT-20261212-210",
    requestNumber: "TR-20261212-404",
    shipperName: "Bamako Négoce & Distribution",
    carrierName: "Corridor Express Flotte",
    route: "Kayes (ML) → Bamako (ML)",
    cargoSummary: "Ciment CEM II 42.5 · 40 tonnes (BE-USINE-8843)",
    agreedPrice: 815000,
    currencyCode: "XOF",
    missionStatus: "AtLoadingSite",
    currentLocationLabel: "À la Cimenterie du Sahel (Guérite Kayes)",
    latitude: 14.4469,
    longitude: -11.4443,
    updatedAt: new Date().toISOString(),
  },
];

function DriverAppContent() {
  const { session } = useDriverAuth();
  const [missions, setMissions] = useState<DriverMission[]>(INITIAL_DRIVER_MISSIONS);
  const [selectedMissionId, setSelectedMissionId] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    void getOfflineQueue().then((q) => setPendingCount(q.length));
  }, []);

  const handleSyncNow = async () => {
    const res = await flushOfflineQueue(session?.token);
    setPendingCount(res.remaining);
  };

  const handleUpdateStatus = async (
    orderId: string,
    status: MissionStatus,
    locationLabel: string,
    lat?: number,
    lng?: number
  ) => {
    setMissions((prev) =>
      prev.map((m) =>
        m.id === orderId
          ? {
              ...m,
              missionStatus: status,
              currentLocationLabel: locationLabel,
              latitude: lat ?? m.latitude,
              longitude: lng ?? m.longitude,
              updatedAt: new Date().toISOString(),
            }
          : m
      )
    );

    let sent = false;
    if (session?.token) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/transport/orders/${orderId}/status`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.token}`,
          },
          body: JSON.stringify({
            status,
            locationLabel,
            latitude: lat ?? null,
            longitude: lng ?? null,
            notes: "Safir Driver Mobile",
          }),
        });
        sent = res.ok;
      } catch {
        sent = false;
      }
    }

    if (!sent) {
      const next = await enqueueStatusUpdate({
        id: `sync-${Date.now()}`,
        orderId,
        status,
        locationLabel,
        latitude: lat,
        longitude: lng,
        createdAt: new Date().toISOString(),
      });
      setPendingCount(next.length);
    }
  };

  const handleAttachPod = (orderId: string, photoUri: string) => {
    setMissions((prev) =>
      prev.map((m) => (m.id === orderId ? { ...m, podPhotoUri: photoUri } : m))
    );
  };

  if (!session) {
    return <LoginScreen />;
  }

  const selectedMission = missions.find((m) => m.id === selectedMissionId);
  if (selectedMission) {
    return (
      <MissionDetailScreen
        mission={selectedMission}
        onBack={() => setSelectedMissionId(null)}
        onUpdateStatus={handleUpdateStatus}
        onAttachPod={handleAttachPod}
      />
    );
  }

  return (
    <MissionsScreen
      missions={missions}
      pendingCount={pendingCount}
      onSelectMission={(m) => setSelectedMissionId(m.id)}
      onSyncNow={handleSyncNow}
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <DriverAppContent />
    </AuthProvider>
  );
}
