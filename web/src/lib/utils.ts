import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatSeverityColor(severity: string) {
  switch (severity?.toUpperCase()) {
    case "CRITICAL":
      return "bg-red-500/20 text-red-400 border-red-500/40";
    case "HIGH":
      return "bg-orange-500/20 text-orange-400 border-orange-500/40";
    case "MEDIUM":
      return "bg-amber-500/20 text-amber-400 border-amber-500/40";
    default:
      return "bg-emerald-500/20 text-emerald-400 border-emerald-500/40";
  }
}

export function formatVehicleStatusColor(status: string) {
  switch (status?.toUpperCase()) {
    case "RED":
      return "bg-red-500 text-white shadow-red-500/50";
    case "YELLOW":
      return "bg-amber-500 text-black shadow-amber-500/50";
    case "GREEN":
      return "bg-emerald-500 text-white shadow-emerald-500/50";
    default:
      return "bg-gray-500 text-white";
  }
}
