import AsyncStorage from "@react-native-async-storage/async-storage";
import { PendingStatusSync } from "../types";

const QUEUE_KEY = "safir_driver_offline_queue_v1";
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:5000";

export async function getOfflineQueue(): Promise<PendingStatusSync[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as PendingStatusSync[]) : [];
  } catch {
    return [];
  }
}

export async function enqueueStatusUpdate(item: PendingStatusSync): Promise<PendingStatusSync[]> {
  const queue = await getOfflineQueue();
  const next = [...queue, item];
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  return next;
}

export async function flushOfflineQueue(token?: string): Promise<{ synced: number; remaining: number }> {
  const queue = await getOfflineQueue();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  if (!token) {
    return { synced: 0, remaining: queue.length };
  }

  const remaining: PendingStatusSync[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/transport/orders/${item.orderId}/status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: item.status,
          locationLabel: item.locationLabel,
          latitude: item.latitude ?? null,
          longitude: item.longitude ?? null,
          notes: item.notes ?? "Safir Driver Mobile",
        }),
      });
      if (res.ok) {
        synced += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
  return { synced, remaining: remaining.length };
}
