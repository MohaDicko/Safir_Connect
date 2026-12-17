"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { missionStatusLabels } from "@/lib/i18n";
import { TransportOrder } from "@/lib/types";

function getFallbackCoords(order: TransportOrder): {
  orig: [number, number];
  dest: [number, number];
  curr: [number, number];
} {
  const route = order.route.toLowerCase();
  const orig: [number, number] =
    order.originCoords ??
    (route.startsWith("dakar") || route.startsWith("port de dakar")
      ? [14.7167, -17.4677]
      : route.startsWith("koulikoro")
        ? [12.8627, -7.5599]
        : [14.4469, -11.4443]);

  const dest: [number, number] = order.destinationCoords ?? [12.6392, -8.0029];

  const curr: [number, number] =
    order.latitude !== undefined && order.longitude !== undefined
      ? [order.latitude, order.longitude]
      : order.missionStatus === "Delivered"
        ? dest
        : order.missionStatus === "InTransit"
          ? [
              (orig[0] + dest[0]) / 2,
              (orig[1] + dest[1]) / 2,
            ]
          : orig;

  return { orig, dest, curr };
}

export default function CorridorMap({
  orders,
  lang,
}: {
  orders: TransportOrder[];
  lang: "FR" | "EN";
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: [13.5, -11.5],
      zoom: 6,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 18,
    }).addTo(map);

    const bounds: [number, number][] = [];

    orders.forEach((order) => {
      const { orig, dest, curr } = getFallbackCoords(order);
      bounds.push(orig, dest, curr);

      // Ligne du corridor
      L.polyline([orig, dest], {
        color: order.missionStatus === "Delivered" ? "#10B981" : "#1260EC",
        weight: 3,
        opacity: 0.65,
        dashArray: order.missionStatus === "Delivered" ? undefined : "6 6",
      }).addTo(map);

      // Marqueur camion
      const hasGps = order.hasGpsTracker !== false;
      const badgeColor =
        order.missionStatus === "Delivered"
          ? "#10B981"
          : hasGps
            ? "#1260EC"
            : "#F7931E";

      const icon = L.divIcon({
        className: "safir-truck-marker",
        html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${badgeColor};color:#fff;font-weight:800;font-size:13px;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.3);">🚛</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const statusText = missionStatusLabels[order.missionStatus][lang];
      const gpsText = hasGps
        ? lang === "FR"
          ? "Traceur GPS actif"
          : "Active GPS Tracker"
        : lang === "FR"
          ? "Jalon manuel (sans GPS)"
          : "Manual Milestone (No GPS)";

      L.marker(curr, { icon })
        .addTo(map)
        .bindPopup(
          `<div style="font-family:sans-serif;font-size:12px;line-height:1.45;min-width:180px;">
            <div style="font-weight:800;color:#1260EC;">${order.transportOrderNumber}</div>
            <div style="font-weight:600;margin-top:2px;">${order.route}</div>
            <div style="color:#475569;">${order.carrierName}</div>
            <div style="margin-top:4px;"><strong>${statusText}</strong> · ${order.currentLocationLabel}</div>
            <div style="margin-top:4px;font-size:11px;color:${badgeColor};font-weight:700;">● ${gpsText}</div>
          </div>`
        );
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [35, 35], maxZoom: 8 });
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [orders, lang]);

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden shadow-sm">
      <div className="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="font-bold text-sm">
          {lang === "FR"
            ? "Carte Interactive Corridor & Position GPS"
            : "Interactive Corridor Map & GPS Tracking"}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 text-[#1260EC]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#1260EC]" />
            {lang === "FR" ? "Traceur GPS actif" : "Active GPS"}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#F7931E]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F7931E]" />
            {lang === "FR" ? "Jalon manuel (sans GPS)" : "Manual Milestone"}
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-600">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            {lang === "FR" ? "Livré" : "Delivered"}
          </span>
        </div>
      </div>
      <div ref={containerRef} className="h-[340px] w-full z-0" />
    </div>
  );
}
