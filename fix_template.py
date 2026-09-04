import re

with open("web/src/components/MissionPlannerModal.tsx", "r") as f:
    content = f.read()

fallback = """  const template    = CORRIDORS[corridorKey] || {
    originCoords: [91.7362, 26.1445], destCoords: [91.8683, 27.5855],
    predictedConditions: { rainfallRisk:"MODERATE", landslideProb:34, floodRisk:"LOW", roadDisruptionProb:28, accessibility:72, terrainGrade:"MODERATE" },
    options: []
  };"""

content = re.sub(r'const template\s*=\s*CORRIDORS\[corridorKey\];', fallback, content)

# Fix map options: template.options.map -> options.map
content = content.replace("template.options.map", "options.map")

with open("web/src/components/MissionPlannerModal.tsx", "w") as f:
    f.write(content)
