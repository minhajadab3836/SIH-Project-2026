with open("main.py", "r") as f: code = f.read()
code = code.replace("sequence = [0] + [a.location.idx if hasattr(a, 'location') else a.idx for a in best_route] + [0]", "sequence = [0] + [a.location.idx if hasattr(a, 'location') else a.idx for a in best_route] + [0]")
code = code.replace("[a.location for a in best_route]", "[a.idx for a in best_route]")
with open("main.py", "w") as f: f.write(code)
