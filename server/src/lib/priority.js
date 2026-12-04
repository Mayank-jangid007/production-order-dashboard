// Simple rule-based priority score (0-100).
// Idea: a big order that is still Pending needs attention first,
// a Completed/Cancelled order needs none.
const STATUS_WEIGHT = {
  'Pending': 50,
  'In Progress': 30,
  'Completed': 0,
  'Cancelled': 0,
};

function priorityScore(order) {
  const base = STATUS_WEIGHT[order.status] ?? 0;
  if (base === 0) return 0;
  // quantity contributes up to 50 points, capped so one huge
  // order doesn't drown out everything else
  const qtyPoints = Math.min(50, Math.round(order.quantity / 10));
  return base + qtyPoints;
}

function priorityLabel(score) {
  if (score >= 75) return 'High';
  if (score >= 45) return 'Medium';
  if (score > 0) return 'Low';
  return '-';
}

module.exports = { priorityScore, priorityLabel };
