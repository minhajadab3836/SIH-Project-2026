import re

with open("web/src/components/MissionPlannerModal.tsx", "r") as f:
    content = f.read()

assign_func = """  const handleAssign = () => {
    if (!selectedRouteLabel) return;
    const id = `msn_${Date.now()}`;
    const code = `MSN-${Math.floor(2000 + Math.random() * 8000)}`;
    
    const assignedOpt = currentOptions.find(o => o.label === selectedRouteLabel);
    if (!assignedOpt) return;

    const mission: Mission = {
      id,
      missionCode: code,
      vehicleRegistration: selectedVehicleReg,
      driverName: vehicle.driver,
      origin,
      originCoords: assignedOpt.geometry[0] as [number, number],
      destination,
      destinationCoords: assignedOpt.geometry[assignedOpt.geometry.length - 1] as [number, number],
      departureDatetime: `${departureDate}T${departureTime}:00`,
      cargoType,
      cargoDescription: cargoDesc,
      priority,
      status: "PLANNED",
      routeOptions: currentOptions,
      assignedRouteLabel: null,
      routeVersion: 1,
      missionRiskAlert: null,
      createdAt: new Date().toISOString()
    };
    
    addMission(mission);
    assignMissionRoute(mission.id, selectedRouteLabel);
    setStep("DONE");
  };"""

content = re.sub(r'const handleAssign = \(\) => \{.*?setStep\("DONE"\);\s*?\};', assign_func, content, flags=re.DOTALL)

with open("web/src/components/MissionPlannerModal.tsx", "w") as f:
    f.write(content)
