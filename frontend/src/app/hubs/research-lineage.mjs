export function hasLineageCycle(edges) {
  const adjacency = new Map();
  for (const edge of edges) {
    const current = adjacency.get(edge.sourceId) || [];
    current.push(edge.targetId);
    adjacency.set(edge.sourceId, current);
  }
  const visiting = new Set();
  const visited = new Set();
  function visit(node) {
    if (visiting.has(node)) return true;
    if (visited.has(node)) return false;
    visiting.add(node);
    for (const next of adjacency.get(node) || []) if (visit(next)) return true;
    visiting.delete(node);
    visited.add(node);
    return false;
  }
  for (const node of adjacency.keys()) if (visit(node)) return true;
  return false;
}

export function calculateReproducibilityCoverage(record = {}) {
  const checks = [
    Boolean(record.datasetVersion?.trim()),
    Boolean(record.protocolVersion?.trim()),
    Boolean(record.analysisMethod?.trim()),
    Boolean(record.software?.trim()),
    Boolean(record.parameters?.trim()),
    Boolean(record.outputReference?.trim()),
    Boolean(record.limitations?.trim()),
  ];
  const documented = checks.filter(Boolean).length;
  return { documented, total: checks.length, percentage: Math.round((documented / checks.length) * 100) };
}

export function validateArtifactGraph(artifacts, edges) {
  const ids = new Set(artifacts.map((item) => item.id));
  const errors = [];
  const seen = new Set();
  for (const edge of edges) {
    if (!ids.has(edge.sourceId) || !ids.has(edge.targetId)) errors.push("missing-artifact");
    if (edge.sourceId === edge.targetId) errors.push("self-reference");
    const key = [edge.sourceId, edge.targetId, edge.relationship].join("::");
    if (seen.has(key)) errors.push("duplicate-edge");
    seen.add(key);
  }
  if (hasLineageCycle(edges)) errors.push("cycle");
  return [...new Set(errors)];
}
