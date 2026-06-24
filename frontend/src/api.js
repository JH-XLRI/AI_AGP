import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

export async function processInvoice(invoicePayload) {
  const { data } = await api.post('/invoices/process', invoicePayload);
  return data;
}

export async function submitReview(auditId, reviewerName, decision) {
  const { data } = await api.post(`/audit/${auditId}/review`, {
    reviewerName,
    decision,
  });
  return data;
}

export async function getAuditReport(auditId) {
  const { data } = await api.get(`/audit/${auditId}`);
  return data;
}

export default api;
