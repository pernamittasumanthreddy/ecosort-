export function buildHistoryQuery(params: { category?: string; feedback?: string; page?: number }): string {
  const qs = new URLSearchParams();
  if (params.category) qs.set('category', params.category);
  if (params.feedback) qs.set('feedback_status', params.feedback);
  if (params.page) qs.set('page', String(params.page));
  return qs.toString();
}
