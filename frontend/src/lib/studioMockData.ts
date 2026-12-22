export type PipelineStage =
  | 'New'
  | 'Contacted'
  | 'Requirement Reviewed'
  | 'Quote Generated'
  | 'Quote Sent'
  | 'Consultation Scheduled'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export const PIPELINE_STAGES: PipelineStage[] = [
  'New',
  'Contacted',
  'Requirement Reviewed',
  'Quote Generated',
  'Quote Sent',
  'Consultation Scheduled',
  'Negotiation',
  'Won',
  'Lost',
];

export interface StudioLead {
  revision?: number;
  customerId?: string;
  message?: string;
  id: string;
  name: string;
  phone: string;
  phoneVerified?: boolean;
  whatsappConsent?: boolean;
  emailConsent?: boolean;
  verifiedAt?: string;
  email: string;
  city: string;
  pincode: string;
  budget: string;
  timeline?: string;
  property: string;
  propertyType?: string;
  bhk?: string;
  areaSqft?: number;
  possessionStatus?: string;
  projectType?: string;
  rooms?: string;
  services: string;
  status: PipelineStage;
  assigned: string;
  assignedUserId?: string;
  leadSource?: string;
  created: string;
  followUp24hDue?: string;
  followUp48hDue?: string;
  followUp24hDone?: boolean;
  followUp48hDone?: boolean;
  followUpAt?: string;
  quoteAmount: number;
  quoteVersion: string;
  quotationVersions?: { version: string; amount: number; status: string; createdAt: string; notes?: string }[];
  approvalStatus: 'Indicative Estimate' | 'Approved Final Quotation';
  floorPlan: string;
  finishTier: string;
  notes?: string;
  designSelections?: { mood?: string; materials?: string; notes?: string };
  consultationIds?: string[];
  history: { time: string; action: string }[];
}

export const initialMockLeads: StudioLead[] = [
  {
    id: 'LHASA-2026-8921',
    name: 'Vishal Singh',
    phone: '+91 84483 33561',
    phoneVerified: true,
    email: 'client.noida@lhasainteriors.com',
    city: 'Noida',
    pincode: '201301',
    budget: '₹25L - ₹45L',
    timeline: 'Within 1–2 Months',
    property: 'Home Renovation (2,450 sq.ft)',
    propertyType: 'Apartment',
    bhk: '4BHK',
    areaSqft: 2450,
    possessionStatus: 'Resale / occupied',
    projectType: 'Full Renovation',
    leadSource: 'Website Quote Wizard',
    rooms: 'Full Home, Living & Dining, Kitchen, Master Bedroom, Bathrooms',
    services: 'Residential Interior Design, Modular Kitchen Design, Vastu-Based Interior Design',
    status: 'Quote Sent',
    assigned: 'Principal Design Desk',
    created: '2026-12-01',
    followUp24hDue: '2026-12-02',
    followUp48hDue: '2026-12-03',
    followUp24hDone: true,
    followUp48hDone: true,
    quoteAmount: 3240000,
    quoteVersion: 'v1.2',
    approvalStatus: 'Approved Final Quotation',
    floorPlan: 'Noida-Site-Floorplan.pdf',
    finishTier: 'Premium',
    notes: 'Sample CRM entry aligned with verified Noida home renovation scope.',
    history: [
      { time: '2026-12-01 10:15', action: 'Enquiry received via Lhasa quote engine' },
      { time: '2026-12-01 14:30', action: '24h discovery call completed' },
      { time: '2026-12-03 11:00', action: 'Approved Final Quotation v1.2 issued' },
    ],
  },
  {
    id: 'LHASA-2026-7419',
    name: 'Sample Inquiry — Sector 150',
    phone: '+91 90000 00102',
    email: 'sample.noida@lhasainteriors.com',
    city: 'Greater Noida',
    pincode: '201310',
    budget: '₹15L - ₹25L',
    timeline: 'Within 1–2 Months',
    property: '3BHK Apartment (1,680 sq.ft)',
    propertyType: 'Apartment',
    bhk: '3BHK',
    areaSqft: 1680,
    possessionStatus: 'New possession',
    projectType: 'New Possession',
    leadSource: 'Website Quote Wizard',
    rooms: 'Living & Dining, Kitchen, Master Bedroom',
    services: 'Modular Kitchen Design, Bedroom Interiors, Living Room Design',
    status: 'Consultation Scheduled',
    assigned: 'Senior Designer',
    created: '2026-12-05',
    followUp24hDue: '2026-12-06',
    followUp48hDue: '2026-12-07',
    followUp24hDone: true,
    followUp48hDone: false,
    quoteAmount: 2180000,
    quoteVersion: 'v1.0',
    approvalStatus: 'Indicative Estimate',
    floorPlan: 'Tower-Layout-Sample.jpg',
    finishTier: 'Premium',
    notes: 'Demo sandbox record for consultation tracking & 48h follow-up workflow.',
    history: [
      { time: '2026-12-05 16:45', action: 'Lead submitted from website wizard' },
      { time: '2026-12-06 11:00', action: '24h follow-up completed; studio consultation booked' },
    ],
  },
  {
    id: 'LHASA-2026-6134',
    name: 'Sample Inquiry — South Delhi Office',
    phone: '+91 90000 00103',
    email: 'sample.office@lhasainteriors.com',
    city: 'Delhi',
    pincode: '110016',
    budget: '₹25L - ₹45L',
    timeline: 'Immediate (Within 30 Days)',
    property: 'Commercial Office (2,100 sq.ft)',
    rooms: 'Commercial / Office Turnkey Build',
    services: 'Commercial Interior Design, Office Interiors',
    status: 'Negotiation',
    assigned: 'Commercial Desk',
    created: '2026-12-04',
    followUp24hDue: '2026-12-05',
    followUp48hDue: '2026-12-06',
    followUp24hDone: true,
    followUp48hDone: true,
    quoteAmount: 3690000,
    quoteVersion: 'v1.1',
    approvalStatus: 'Indicative Estimate',
    floorPlan: 'Office-CAD-Sample.pdf',
    finishTier: 'Luxury',
    notes: 'Demo sandbox record for commercial acoustic slat & boardroom scope.',
    history: [
      { time: '2026-12-04 09:20', action: 'Commercial inquiry logged' },
      { time: '2026-12-05 15:00', action: 'BOQ v1.1 shared for negotiation' },
    ],
  },
  {
    id: 'LHASA-2026-5512',
    name: 'Sample Inquiry — Gurugram Suite',
    phone: '+91 90000 00104',
    email: 'sample.gurugram@lhasainteriors.com',
    city: 'Gurugram',
    pincode: '122002',
    budget: '₹15L - ₹25L',
    timeline: '3–6 Months / Exploring',
    property: '3BHK Residence (1,850 sq.ft)',
    rooms: 'Full Home',
    services: 'Residential Interior Design, Bathroom Design',
    status: 'New',
    assigned: 'Lhasa Design Desk',
    created: '2026-12-08',
    followUp24hDue: '2026-12-09',
    followUp48hDue: '2026-12-10',
    followUp24hDone: false,
    followUp48hDone: false,
    quoteAmount: 2450000,
    quoteVersion: 'v1.0',
    approvalStatus: 'Indicative Estimate',
    floorPlan: 'Site measurement visit requested',
    finishTier: 'Classic',
    notes: 'Pending initial 24h designer call.',
    history: [{ time: '2026-12-08 18:05', action: 'Submitted via 7-stage Quote Wizard' }],
  },
];
