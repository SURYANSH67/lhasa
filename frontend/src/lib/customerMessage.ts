// MySQL JSON objects can return keys in a different order from the original template.
export function customerMessage(channel:string, payload:Record<string,unknown>) {
  if (payload.consent !== true) return null;
  const vars = payload.variables;
  if (!vars || typeof vars !== 'object') return null;
  const fields = vars as Record<string,unknown>;
  if (channel === 'email') {
    const {subject,body} = fields;
    if (typeof subject !== 'string' || typeof body !== 'string' || !subject.trim() || !body.trim()) return null;
    return {subject,body};
  }
  if (channel !== 'whatsapp' || typeof payload.templateKey !== 'string' || !payload.templateKey.trim()) return null;
  const parameters = Array.isArray(vars) ? vars : ['name','type','time','reference','instructions'].map(key=>fields[key]);
  if (!parameters.length || !parameters.every(value=>typeof value==='string' && value.trim())) return null;
  return {template:payload.templateKey,parameters:parameters as string[]};
}
