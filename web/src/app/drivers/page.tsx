"use client";

import { Navbar } from "@/components/Navbar";
import { Truck, User, Phone, ShieldCheck } from "lucide-react";

export default function DriversPage() {
  const drivers = [
    { name: "Rahul Das", phone: "+91 98640 12345", license: "AS-01-2021-00981", exp: "8 Yrs", status: "ON_TRIP", vehicle: "AS-01-GC-4921" },
    { name: "Tashi Lepcha", phone: "+91 97330 98765", license: "SK-02-2019-00432", exp: "12 Yrs", status: "ON_TRIP", vehicle: "ML-05-AB-1102" },
    { name: "Kima Ralte", phone: "+91 98620 54321", license: "MZ-01-2020-00123", exp: "6 Yrs", status: "STANDBY", vehicle: "MN-01-CD-8843" }
  ];

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#f4f6f9]">
      <Navbar
        title="Fleet & Driver Directory"
        description="Assigned drivers, commercial licenses, mountain terrain experience, and emergency contacts."
      />

      <main className="p-6 space-y-6 overflow-y-auto max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {drivers.map((drv, idx) => (
            <div key={idx} className="bg-white border border-black/[0.06] p-5 rounded-2xl space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs">
                  {drv.name.split(" ").map(n => n[0]).join("")}
                </div>
                <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-mono font-bold border ${
                  drv.status === "ON_TRIP"
                    ? "bg-blue-50 text-blue-700 border-blue-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}>
                  {drv.status.replace(/_/g, " ")}
                </span>
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{drv.name}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-1 font-mono">
                  <Phone className="w-3 h-3 text-blue-600" />
                  {drv.phone}
                </p>
              </div>
              <div className="pt-3 border-t border-black/[0.04] text-xs text-slate-600 space-y-1.5 font-mono">
                <div className="flex justify-between"><span className="text-slate-400">License:</span> <span className="text-slate-900 font-semibold">{drv.license}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Experience:</span> <span className="text-slate-900 font-semibold">{drv.exp}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Assigned Truck:</span> <span className="text-blue-700 font-bold">{drv.vehicle}</span></div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
