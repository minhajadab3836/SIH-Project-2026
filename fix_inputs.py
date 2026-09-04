import re

with open("web/src/components/MissionPlannerModal.tsx", "r") as f:
    content = f.read()

origin_regex = r'<select value=\{origin\} onChange=\{e => \{.*?setOrigin\(e\.target\.value\);.*?\}\}.*?</select>'
origin_input = '<input type="text" value={origin} onChange={e => setOrigin(e.target.value)} placeholder="e.g. Guwahati" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-blue-500" />'
content = re.sub(origin_regex, origin_input, content, flags=re.DOTALL)

dest_regex = r'<select value=\{destination\} onChange=\{e => setDestination\(e\.target\.value\)\}.*?</select>'
dest_input = '<input type="text" value={destination} onChange={e => setDestination(e.target.value)} placeholder="e.g. Shillong" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-blue-500" />'
content = re.sub(dest_regex, dest_input, content, flags=re.DOTALL)

with open("web/src/components/MissionPlannerModal.tsx", "w") as f:
    f.write(content)
