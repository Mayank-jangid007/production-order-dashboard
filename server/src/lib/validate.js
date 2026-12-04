const STATUSES = ['Pending', 'In Progress', 'Completed', 'Cancelled'];

function validateOrderBody(body, { partial = false } = {}) {
  const errors = [];
  if (!partial || body.productName !== undefined) {
    if (!body.productName || typeof body.productName !== 'string' || !body.productName.trim()) {
      errors.push('productName is required');
    }
  }
  if (!partial || body.quantity !== undefined) {
    const q = Number(body.quantity);
    if (!Number.isInteger(q) || q <= 0) {
      errors.push('quantity must be a positive integer');
    }
  }
  if (body.status !== undefined && !STATUSES.includes(body.status)) {
    errors.push(`status must be one of: ${STATUSES.join(', ')}`);
  }
  return errors;
}

module.exports = { STATUSES, validateOrderBody };
