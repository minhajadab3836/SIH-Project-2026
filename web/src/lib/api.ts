const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options?.headers,
  };

  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
    if (!res.ok) {
      throw new Error(`API Error ${res.status}: ${res.statusText}`);
    }
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`API call failed for ${endpoint}, returning fallback mock:`, err);
    throw err;
  }
}

export interface VehicleData {
  id: string;
  registration_no: string;
  vehicle_type: string;
  max_load_kg: number;
  width_m: number;
  height_m: number;
  length_m: number;
  current_lat?: number;
  current_lon?: number;
  speed_kmh: number;
  heading_deg: number;
  connectivity_state: string;
  status: 'GREEN' | 'YELLOW' | 'RED' | 'GRAY';
}

export interface IncidentData {
  id: string;
  uuid_short: string;
  incident_type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  lat: number;
  lon: number;
  timestamp: string;
  source: 'DRIVER' | 'GOVERNMENT' | 'VERIFIED_COMMUNITY';
  verification_status: 'UNVERIFIED' | 'CORROBORATED' | 'VERIFIED' | 'RESOLVED';
  confidence_score: number;
  connectivity_state: string;
}

export interface AnalyticsData {
  metrics: {
    total_vehicles: number;
    active_trips: number;
    active_incidents: number;
    high_risk_zones: number;
    offline_vehicles: number;
    pending_syncs: number;
    sos_alerts: number;
  };
  trends: {
    incident_breakdown: Array<{ type: string; count: number; risk_level: string }>;
    fuel_saved_liters: number;
    time_saved_hours: number;
    disruption_reduction_pct: number;
    connectivity_reliability_pct: number;
  };
  data_mode: string;
}
