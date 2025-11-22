// src/api/solver.ts
export type Location = { id: string; lat: number; lon: number; demand: number };
export type Agent = { id: string; capacity: number };

// call solver
export async function callSolver(
  depot: Location,
  locations: Location[],
  agents: Agent[]
) {
  const payload = {
    depot,
    locations: locations.map((loc) => {
      return {
        ...loc,
        demand: 1,
      };
    }),
    agents,
    metric: "duration",
  };
  const res = await fetch("http://localhost:8000/solve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Solver failed: ${res.status} ${txt}`);
  }
  return res.json(); // { routes: [...] }
}
