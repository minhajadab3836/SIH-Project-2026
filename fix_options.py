import re

with open("web/src/components/MissionPlannerModal.tsx", "r") as f:
    content = f.read()

# Insert currentOptions before return (
content = content.replace("  return (", "  const currentOptions = aiRoutes.length > 0 ? aiRoutes : template.options;\n\n  return (")

# Replace options.map with currentOptions.map
content = content.replace("options.map", "currentOptions.map")

with open("web/src/components/MissionPlannerModal.tsx", "w") as f:
    f.write(content)
