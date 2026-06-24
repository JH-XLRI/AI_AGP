const BASE = '/api/welfare';

export async function assessWelfareCase(caseData) {
  const res = await fetch(`${BASE}/assess`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(caseData),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Assessment failed (${res.status}): ${txt}`);
  }
  return res.json();
}

export async function submitWelfareReview(caseId, review) {
  const res = await fetch(`${BASE}/${caseId}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(review),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Review failed (${res.status}): ${txt}`);
  }
  return res.json();
}

export async function getWelfareAudit(caseId) {
  const res = await fetch(`${BASE}/${caseId}`);
  if (!res.ok) throw new Error(`Audit fetch failed (${res.status})`);
  return res.json();
}
