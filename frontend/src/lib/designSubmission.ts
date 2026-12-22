export function submitDesign(details: object, file: File | null) {
  const form = new FormData();
  form.set('details', JSON.stringify(details));
  if (file) form.set('plan', file);
  return fetch('/api/design-requests', {method:'POST', body:form});
}
