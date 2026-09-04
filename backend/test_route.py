from pyvrp import Model; from pyvrp.stop import MaxRuntime
m = Model(); l0 = m.add_location(x=0,y=0); l1 = m.add_location(x=1,y=1)
m.add_depot(location=l0); m.add_client(location=l1, delivery=1)
m.add_edge(l0, l1, distance=1, duration=1)
m.add_edge(l1, l0, distance=1, duration=1)
m.add_vehicle_type(1, 10)
res = m.solve(stop=MaxRuntime(0.1), display=False)
print(dir(res.best.routes()[0][0]))
