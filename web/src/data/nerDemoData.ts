export interface Vehicle {
  id: string;
  registration: string;
  status: "NORMAL" | "DELAYED" | "AT_RISK" | "EMERGENCY";
  driver: string;
  driverPhone: string;
  origin: string;
  destination: string;
  location: [number, number]; // [lon, lat]
  route: [number, number][]; // geometry
  speedKmh: number;
  etaMinutes: number;
  currentRoad: string;
  connectivity: string;
  riskScore: number;
}

export type Incident = any;
export type NERStateData = any;
export const WEATHER_DATA: any[] = [];
export const TERRAIN_PROFILES: any[] = [];
export const EMERGENCY_RESOURCES: any[] = [];
export const generateDemoVehicles = () => [];
export const generateDemoIncidents = () => [];
export const NER_STATES_DATA: any[] = [];

export const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: "v1",
    registration: "AS-01-HC-1122",
    status: "NORMAL",
    driver: "Amit Sharma",
    driverPhone: "+91 98765 43210",
    origin: "Guwahati",
    destination: "Shillong",
    location: [25.85, 91.815],
    route: [[91.7362, 26.1445], [91.792, 26.01], [91.815, 25.85], [91.85, 25.7], [91.8905, 25.5788]],
    speedKmh: 45,
    etaMinutes: 120,
    currentRoad: "NH-6",
    connectivity: "ONLINE",
    riskScore: 10
  },
  {
    id: "v2",
    registration: "AS-12-BC-9988",
    status: "DELAYED",
    driver: "Saurav Das",
    driverPhone: "+91 99887 76655",
    origin: "Tezpur",
    destination: "Itanagar",
    location: [26.85, 93.15],
    route: [[92.7844, 26.6528], [92.89, 26.75], [93.15, 26.85], [93.4, 26.95], [93.6053, 27.0844]],
    speedKmh: 30,
    etaMinutes: 180,
    currentRoad: "NH-15",
    connectivity: "LIMITED",
    riskScore: 35
  },
  {
    id: "v3",
    registration: "WB-73-DC-4455",
    status: "NORMAL",
    driver: "Rajiv Thapa",
    driverPhone: "+91 88990 01122",
    origin: "Siliguri",
    destination: "Gangtok",
    location: [27.05, 88.45],
    route: [[88.3953, 26.7271], [88.42, 26.9], [88.45, 27.05], [88.55, 27.2], [88.6065, 27.3389]],
    speedKmh: 40,
    etaMinutes: 150,
    currentRoad: "NH-10",
    connectivity: "ONLINE",
    riskScore: 15
  },
  {
    id: "v4",
    registration: "AS-03-EC-5544",
    status: "NORMAL",
    driver: "Bikash Gogoi",
    driverPhone: "+91 77665 54433",
    origin: "Jorhat",
    destination: "Dibrugarh",
    location: [27.1, 94.6],
    route: [[94.2037, 26.7509], [94.4, 26.9], [94.6, 27.1], [94.8, 27.3], [94.912, 27.4728]],
    speedKmh: 50,
    etaMinutes: 90,
    currentRoad: "NH-715",
    connectivity: "ONLINE",
    riskScore: 5
  },
  {
    id: "v5",
    registration: "AS-11-FC-2233",
    status: "AT_RISK",
    driver: "Ratan Nath",
    driverPhone: "+91 66554 43322",
    origin: "Silchar",
    destination: "Aizawl",
    location: [24.2, 92.75],
    route: [[92.7989, 24.8333], [92.78, 24.5], [92.75, 24.2], [92.73, 23.9], [92.7176, 23.7271]],
    speedKmh: 20,
    etaMinutes: 240,
    currentRoad: "NH-306",
    connectivity: "OFFLINE",
    riskScore: 65
  }
];

export const INITIAL_INCIDENTS: any[] = [];
export const ROAD_SEGMENTS: any[] = [];
export const getVehicleRiskCategory = (v: any): FleetRiskCategory => "NORMAL";
export const getVehicleRiskCause = (...args: any[]): any => ({ isDisrupted: false, description: "" });
export type RoadSegment = any;
export type EmergencyResource = any;
export type FleetRiskCategory = "NORMAL" | "LOW_RISK" | "MODERATE_RISK" | "HIGH_RISK" | "EMERGENCY" | "OFFLINE";
