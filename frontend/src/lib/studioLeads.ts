import { initialMockLeads, PipelineStage, StudioLead } from '@/lib/studioMockData';

export const STUDIO_LEADS_KEY = 'lhasa_leads';
export const STUDIO_TEAM_KEY = 'lhasa_studio_team';
export const TEAM_MEMBERS = ['Principal Design Desk', 'Senior Designer', 'Senior Interior Architect', 'Commercial Desk', 'Lhasa Design Desk', 'Vastu Review Desk'];

export function loadStudioTeam(): string[] {
  try { const team = JSON.parse(localStorage.getItem(STUDIO_TEAM_KEY) || 'null'); if (Array.isArray(team) && team.every((name) => typeof name === 'string')) return team; } catch { /* use defaults */ }
  return TEAM_MEMBERS;
}

export function normalizeLead(value: StudioLead): StudioLead {
  const aliases: Record<string, PipelineStage> = {
    Consultation: 'Consultation Scheduled',
    Quotation: value.approvalStatus === 'Approved Final Quotation' ? 'Quote Sent' : 'Quote Generated',
  };
  const status = aliases[String(value.status)] || value.status;
  const version = value.quoteVersion || 'v1.0';
  const quotationVersions = value.quotationVersions?.length ? value.quotationVersions : value.quoteAmount ? [{ version, amount: value.quoteAmount, status: value.approvalStatus || 'Indicative Estimate', createdAt: value.created || new Date().toISOString() }] : [];
  return { ...value, status, assigned: value.assigned || TEAM_MEMBERS[4], leadSource: value.leadSource || 'Website', phoneVerified: value.phoneVerified ?? false, quotationVersions };
}

export function loadStudioLeads(): StudioLead[] {
  try {
    const stored = JSON.parse(localStorage.getItem(STUDIO_LEADS_KEY) || '[]') as StudioLead[];
    const normalized = stored.map(normalizeLead);
    const ids = new Set(normalized.map((lead) => lead.id));
    return [...normalized, ...initialMockLeads.filter((lead) => !ids.has(lead.id)).map(normalizeLead)];
  } catch { return initialMockLeads.map(normalizeLead); }
}

export function saveStudioLeads(leads: StudioLead[]) {
  localStorage.setItem(STUDIO_LEADS_KEY, JSON.stringify(leads.map(normalizeLead)));
}

export function addLeadActivity(lead: StudioLead, action: string): StudioLead {
  return { ...lead, history: [{ time: new Date().toLocaleString('en-IN'), action }, ...(lead.history || [])] };
}

export function updateLeadRecord(leads: StudioLead[], leadId: string, update: (lead: StudioLead) => StudioLead) {
  return leads.map((lead) => lead.id === leadId ? update(lead) : lead);
}

export function getNextFollowUpAt(lead: StudioLead): string | undefined {
  if (lead.followUpAt && !lead.followUp24hDone) return lead.followUpAt;
  if (!lead.followUp24hDone && lead.followUp24hDue) return lead.followUp24hDue;
  if (!lead.followUp48hDone && lead.followUp48hDue) return lead.followUp48hDue;
  return undefined;
}
