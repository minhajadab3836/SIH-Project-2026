import re

with open("web/src/components/MissionPlannerModal.tsx", "r") as f:
    content = f.read()

new_analyze = """
  const [aiRoutes, setAiRoutes] = useState<MissionRouteOption[]>([]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep("ANALYZING");

    try {
      const { calculateCandidateRoutes } = await import("@/services/routingEngine");
      const routes = await calculateCandidateRoutes({
        origin, destination, 
        truckWidthM: 2.5, truckHeightM: 3.5, truckWeightTons: 15, currentLoadTons: 10,
        convoySize: 1, isHazardous: false, activeIncidents: []
      });
      if (routes.length > 0) {
        setAiRoutes(routes);
        setSelectedRouteLabel(routes[0].label);
      } else {
        setSelectedRouteLabel(recommended?.label || template?.options[0]?.label || null);
      }
    } catch(err) {
      setSelectedRouteLabel(recommended?.label || template?.options[0]?.label || null);
    }
    setStep("ROUTES");
  };
"""

content = re.sub(r'const \[aiRoutes, setAiRoutes\].*?const handleAssign = \(\) => {', new_analyze + "\n  const handleAssign = () => {", content, flags=re.DOTALL)

with open("web/src/components/MissionPlannerModal.tsx", "w") as f:
    f.write(content)
