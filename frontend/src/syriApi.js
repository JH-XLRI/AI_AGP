export async function runSyriPipeline(caseData) {
  const res = await fetch('/api/syri/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(caseData),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Pipeline failed (${res.status}): ${txt}`);
  }
  return res.json();
}

export async function submitHumanReview(caseId, review) {
  const res = await fetch(`/api/syri/${caseId}/human-review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(review),
  });
  if (!res.ok) throw new Error(`Review failed (${res.status})`);
  return res.json();
}
