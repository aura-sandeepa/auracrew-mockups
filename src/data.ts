import { LOGOS } from './logos';
/** Mock data only. The bank, people, companies and figures are invented. */

export interface Agent {
  id: string;
  name: string;
  hue: number;
  does: string;
  team: string;
  owner: string;
  status: 'working' | 'waiting' | 'idle' | 'paused' | 'draft';
  risk: 'High' | 'Medium' | 'Low';
  model: string;
  version: string;
  mandate: { alone: number; ask: number; never: number };
  tasks: number;
  tokens: number; // millions, last 30 days
  pass: number; // evaluation pass rate, %
  updated: string;
  pinned?: boolean;
}

export const BANK = 'Nordhaven Bank';
export const ME = 'Elin Strand';

export const AGENTS: Agent[] = [
  { id: 'credit-memo', name: 'Credit Memo', hue: 292, does: 'Prepares SME credit files and drafts the memo', team: 'SME Lending', owner: 'Jonas Feld', status: 'waiting', risk: 'High', model: 'Claude Opus 5.6', version: 'v14', mandate: { alone: 4, ask: 3, never: 2 }, tasks: 412, tokens: 96, pass: 97, updated: '16 Dec 2026, 14:20', pinned: true },
  { id: 'aml-triage', name: 'AML Triage', hue: 255, does: 'Works transaction monitoring alerts', team: 'Financial Crime', owner: 'Elin Strand', status: 'working', risk: 'High', model: 'Claude Opus 5.6', version: 'v31', mandate: { alone: 9, ask: 3, never: 4 }, tasks: 3284, tokens: 148, pass: 94, updated: '17 Dec 2026, 07:02', pinned: true },
  { id: 'kyc-refresh', name: 'KYC Refresh', hue: 160, does: 'Keeps business customer files current and chases missing documents', team: 'Financial Crime', owner: 'Elin Strand', status: 'working', risk: 'High', model: 'Claude Sonnet 5.6', version: 'v22', mandate: { alone: 13, ask: 5, never: 2 }, tasks: 1906, tokens: 81, pass: 96, updated: '15 Dec 2026, 16:45', pinned: true },
  { id: 'payment-repair', name: 'Payment Repair', hue: 230, does: 'Fixes rejected SEPA and SWIFT payments and resubmits them', team: 'Payments', owner: 'Tove Lindahl', status: 'working', risk: 'High', model: 'Claude Sonnet 5.6', version: 'v9', mandate: { alone: 6, ask: 6, never: 2 }, tasks: 2741, tokens: 52, pass: 98, updated: '12 Dec 2026, 10:11' },
  { id: 'disputes', name: 'Card Disputes', hue: 25, does: 'Builds chargeback cases and answers scheme deadlines', team: 'Cards', owner: 'Marek Olin', status: 'idle', risk: 'Medium', model: 'Claude Sonnet 5.6', version: 'v17', mandate: { alone: 10, ask: 3, never: 1 }, tasks: 1188, tokens: 44, pass: 93, updated: '14 Dec 2026, 09:30' },
  { id: 'covenant-watch', name: 'Covenant Watch', hue: 75, does: 'Reads quarterly accounts and flags covenant breaches early', team: 'SME Lending', owner: 'Jonas Feld', status: 'idle', risk: 'Medium', model: 'Claude Sonnet 5.6', version: 'v6', mandate: { alone: 8, ask: 1, never: 1 }, tasks: 264, tokens: 19, pass: 95, updated: '9 Dec 2026, 13:05' },
  { id: 'collections', name: 'Early Collections', hue: 340, does: 'Agrees payment plans with late customers', team: 'Retail', owner: 'Sofia Brandt', status: 'paused', risk: 'High', model: 'Claude Sonnet 5.6', version: 'v11', mandate: { alone: 5, ask: 5, never: 4 }, tasks: 640, tokens: 27, pass: 88, updated: '17 Dec 2026, 08:15' },
  { id: 'reg-reporting', name: 'Regulatory Reporting', hue: 200, does: 'Assembles monthly returns and explains every variance', team: 'Finance', owner: 'Anders Rehn', status: 'idle', risk: 'Medium', model: 'Claude Opus 5.6', version: 'v8', mandate: { alone: 12, ask: 2, never: 2 }, tasks: 58, tokens: 31, pass: 99, updated: '3 Dec 2026, 11:48' },
  { id: 'registry-lookup', name: 'Registry Lookup', hue: 130, does: 'Finds owners, directors and filings in public registers', team: 'Shared', owner: 'Jonas Feld', status: 'working', risk: 'Low', model: 'Claude Haiku 5.5', version: 'v12', mandate: { alone: 7, ask: 0, never: 0 }, tasks: 5120, tokens: 22, pass: 99, updated: '28 Nov 2026, 15:22' },
  { id: 'document-reader', name: 'Document Reader', hue: 50, does: 'Turns accounts, contracts and IDs into checked fields', team: 'Shared', owner: 'Tove Lindahl', status: 'working', risk: 'Low', model: 'Claude Sonnet 5.6', version: 'v19', mandate: { alone: 5, ask: 0, never: 1 }, tasks: 7431, tokens: 63, pass: 97, updated: '10 Dec 2026, 08:54' },
  { id: 'screening', name: 'Sanctions Screening', hue: 5, does: 'Checks people and companies against sanctions and PEP lists', team: 'Shared', owner: 'Elin Strand', status: 'working', risk: 'High', model: 'Claude Sonnet 5.6', version: 'v15', mandate: { alone: 4, ask: 1, never: 2 }, tasks: 6022, tokens: 29, pass: 99, updated: '11 Dec 2026, 17:39' },
  { id: 'complaints', name: 'Complaints', hue: 310, does: 'Classifies complaints, drafts replies and tracks the 15-day deadline', team: 'Retail', owner: 'Sofia Brandt', status: 'draft', risk: 'Medium', model: 'Claude Sonnet 5.6', version: 'v1', mandate: { alone: 6, ask: 4, never: 1 }, tasks: 0, tokens: 0, pass: 0, updated: '17 Dec 2026, 09:04' },
];
export const agentById = (id: string) => AGENTS.find((a) => a.id === id) ?? AGENTS[0];

/** Who may hand work to whom. An agent that is not listed calls nobody. */
export const TEAMS: Record<string, string[]> = {
  'credit-memo': ['document-reader', 'registry-lookup', 'screening'],
  'kyc-refresh': ['registry-lookup', 'document-reader', 'screening'],
  'aml-triage': ['registry-lookup', 'screening'],
  'payment-repair': ['screening'],
  disputes: ['document-reader'],
};

export type Mode = 'alone' | 'limit' | 'ask' | 'never';
export interface Tool {
  id: string;
  name: string;
  plain: string;
  effect: 'Reads' | 'Changes data' | 'Moves money';
  app: string;
  mode: Mode;
  limit?: string;
  approver?: string;
  /** The same tool in the list of all tools (`catalog.ts`). */
  cat?: string;
}

export const APPS: Record<string, { name: string; code: string; hue: number; kind: string; logo?: string }> = {
  core: { name: 'Core Banking', code: 'CB', hue: 285, kind: 'Internal system' },
  salesforce: { name: 'Salesforce', code: 'Sf', hue: 235, kind: 'CRM' },
  companies: { name: 'Companies House', code: 'CH', hue: 160, kind: 'Public register' },
  comply: { name: 'ComplyAdvantage', code: 'CA', hue: 25, kind: 'Screening' },
  bureau: { name: 'Credit Bureau', code: 'Bu', hue: 75, kind: 'Credit data' },
  signicat: { name: 'Signicat', code: 'Si', hue: 200, kind: 'Identity and signing' },
  scrive: { name: 'Scrive', code: 'Sc', hue: 130, kind: 'Signing' },
  banking: { name: 'Enable Banking', code: 'EB', hue: 255, kind: 'Open banking' },
  land: { name: 'Land Registry', code: 'LR', hue: 100, kind: 'Public register' },
  avm: { name: 'Hometrack AVM', code: 'Ht', hue: 340, kind: 'Property valuation' },
  uc: { name: 'UC Sweden', code: 'UC', hue: 50, kind: 'Credit data' },
  warehouse: { name: 'Risk Warehouse', code: 'RW', hue: 215, kind: 'PostgreSQL' },
  asiakas: { name: 'Asiakastieto', code: 'As', hue: 215, kind: 'Credit data' },
  psd2: { name: 'PSD2 Sweden', code: 'P2', hue: 185, kind: 'Open banking' },
  india: { name: 'India Stack', code: 'IS', hue: 35, kind: 'Identity checks' },
  sharepoint: { name: 'SharePoint', code: 'SP', hue: 190, kind: 'Documents' },
  gdrive: { name: 'Google Drive', code: 'GD', hue: 140, kind: 'Documents' },
  teams: { name: 'Microsoft Teams', code: 'Te', hue: 275, kind: 'Messages' },
  jira: { name: 'Jira', code: 'Ji', hue: 250, kind: 'Work tracking' },
  servicenow: { name: 'ServiceNow', code: 'SN', hue: 150, kind: 'IT and requests' },
  notion: { name: 'Notion', code: 'No', hue: 60, kind: 'Notes' },
  github: { name: 'GitHub', code: 'GH', hue: 290, kind: 'Code' },
  zendesk: { name: 'Zendesk', code: 'Ze', hue: 165, kind: 'Customer service' },
  snowflake: { name: 'Snowflake', code: 'Sn', hue: 225, kind: 'Data warehouse' },
  databricks: { name: 'Databricks', code: 'Db', hue: 30, kind: 'Data warehouse' },
  sap: { name: 'SAP', code: 'SA', hue: 240, kind: 'Finance system' },
  mail: { name: 'Outlook', code: 'Ou', hue: 245, kind: 'Email' },
  docs: { name: 'Case Archive', code: 'Ar', hue: 310, kind: 'Documents' },
  slack: { name: 'Slack', code: 'Sl', hue: 300, kind: 'Messages' },
  whatsapp: { name: 'WhatsApp Business', code: 'Wa', hue: 150, kind: 'Messages' },
  twilio: { name: 'Twilio', code: 'Tw', hue: 20, kind: 'Text messages' },
  gcal: { name: 'Google Calendar', code: 'GC', hue: 250, kind: 'Calendar' },
  zoom: { name: 'Zoom', code: 'Zo', hue: 245, kind: 'Meetings' },
  docusign: { name: 'Docusign', code: 'Ds', hue: 280, kind: 'Signing' },
  okta: { name: 'Okta', code: 'Ok', hue: 250, kind: 'Sign-in and access' },
  hubspot: { name: 'HubSpot', code: 'Hs', hue: 40, kind: 'CRM' },
  confluence: { name: 'Confluence', code: 'Co', hue: 250, kind: 'Wiki' },
  box: { name: 'Box', code: 'Bx', hue: 240, kind: 'Documents' },
  onedrive: { name: 'OneDrive', code: 'OD', hue: 240, kind: 'Documents' },
  s3: { name: 'Amazon S3', code: 'S3', hue: 140, kind: 'File storage' },
  asana: { name: 'Asana', code: 'An', hue: 15, kind: 'Work tracking' },
  linear: { name: 'Linear', code: 'Li', hue: 270, kind: 'Work tracking' },
  intercom: { name: 'Intercom', code: 'Ic', hue: 250, kind: 'Customer service' },
  pagerduty: { name: 'PagerDuty', code: 'PD', hue: 145, kind: 'On call' },
  datadog: { name: 'Datadog', code: 'Dd', hue: 295, kind: 'Monitoring' },
  bigquery: { name: 'BigQuery', code: 'BQ', hue: 245, kind: 'Data warehouse' },
  mongodb: { name: 'MongoDB', code: 'Mg', hue: 145, kind: 'Database' },
  elastic: { name: 'Elasticsearch', code: 'Es', hue: 80, kind: 'Search' },
  kafka: { name: 'Apache Kafka', code: 'Kf', hue: 0, kind: 'Event stream' },
  tableau: { name: 'Tableau', code: 'Tb', hue: 235, kind: 'Dashboards' },
  powerbi: { name: 'Power BI', code: 'PB', hue: 85, kind: 'Dashboards' },
  stripe: { name: 'Stripe', code: 'St', hue: 270, kind: 'Payments' },
  visa: { name: 'Visa', code: 'Vi', hue: 255, kind: 'Card scheme' },
  mastercard: { name: 'Mastercard', code: 'Mc', hue: 40, kind: 'Card scheme' },
};
for (const id in APPS) if (id in LOGOS) APPS[id].logo = id;

export const MANDATE_TOOLS: Tool[] = [
  { id: 't1', name: 'Read company accounts', plain: 'Filed and management accounts', effect: 'Reads', app: 'docs', mode: 'alone' },
  { id: 't2', cat: 'credit-score', name: 'Look up credit score', plain: 'Leaves a soft footprint only', effect: 'Reads', app: 'bureau', mode: 'alone' },
  { id: 't3', cat: 'turnover', name: 'Read account turnover', plain: 'Last 24 months, own customers', effect: 'Reads', app: 'core', mode: 'alone' },
  { id: 't4', cat: 'crm', name: 'Update the application', plain: 'Status, notes and attachments', effect: 'Changes data', app: 'salesforce', mode: 'alone' },
  { id: 't5', cat: 'mail', name: 'Email the applicant', plain: 'From the relationship mailbox', effect: 'Changes data', app: 'mail', mode: 'ask', approver: 'Relationship manager' },
  { id: 't6', name: 'Create a facility offer', plain: 'Binding once the customer signs', effect: 'Changes data', app: 'core', mode: 'limit', limit: '250,000', approver: 'Credit officer' },
  { id: 't7', cat: 'sign', name: 'Send for signature', plain: 'Loan agreement and security deed', effect: 'Changes data', app: 'scrive', mode: 'ask', approver: 'Credit officer' },
  { id: 't8', name: 'Pay out the loan', plain: 'Credits the customer account', effect: 'Moves money', app: 'core', mode: 'never' },
  { id: 't9', name: 'Change the interest margin', plain: 'Overrides the pricing table', effect: 'Changes data', app: 'core', mode: 'never' },
];

export type InboxTone = 'ask' | 'info' | 'brand' | 'neutral';
export const INBOX: { id: string; kind: string; agent: string; title: string; who: string; why: string; when: string; due: string; tone: InboxTone }[] = [
  { id: 'offer', kind: 'Approval', agent: 'credit-memo', title: 'Create a €480,000 facility offer', who: 'Fjordline Seafood AS', why: 'Over the €250,000 limit', when: '4 min', due: 'Due today, 16:00', tone: 'ask' },
  { id: 'sar', kind: 'Approval', agent: 'aml-triage', title: 'File a suspicious activity report', who: 'Customer 7741-220', why: 'Always asks first', when: '22 min', due: 'Due in 19 hours', tone: 'ask' },
  { id: 'login', kind: 'Takeover', agent: 'kyc-refresh', title: 'Sign in to the Land Registry portal', who: 'Hallberg Fastigheter', why: 'The site wants a person', when: '31 min', due: 'Agent is waiting', tone: 'info' },
  { id: 'learn', kind: 'Suggestion', agent: 'payment-repair', title: 'Learn a new fix for missing BIC codes', who: '14 payments repaired by hand', why: 'Changes its instructions', when: '2 h', due: 'No deadline', tone: 'brand' },
  { id: 'budget', kind: 'Request', agent: 'aml-triage', title: 'Raise the monthly budget to 200M tokens', who: 'Asked by Nils Aker', why: '87% used, 14 days left', when: '3 h', due: 'No deadline', tone: 'neutral' },
];

export const TASKS = [
  { id: 'fjordline', title: 'Fjordline Seafood AS, €480,000 working capital', agent: 'credit-memo', state: 'Waiting on you', from: 'SmartFlow: SME credit decision', steps: '9 of 12', started: '17 Dec 2026, 09:12' },
  { id: 't-9102', title: 'Structuring pattern across four accounts', agent: 'aml-triage', state: 'Working', from: 'Trigger: monitoring alert', steps: '6 of 8', started: '17 Dec 2026, 09:31' },
  { id: 't-9098', title: 'Hallberg Fastigheter, three-year refresh', agent: 'kyc-refresh', state: 'Waiting on you', from: 'Schedule: weekdays 07:00', steps: '4 of 9', started: '17 Dec 2026, 07:00' },
  { id: 't-9095', title: 'Morning reject queue, 63 payments', agent: 'payment-repair', state: 'Working', from: 'Schedule: every 30 minutes', steps: '41 of 63', started: '17 Dec 2026, 09:30' },
  { id: 't-9087', title: 'Merchant refused refund, order 5518', agent: 'disputes', state: 'Done', from: 'Marek Olin', steps: '7 of 7', started: '17 Dec 2026, 08:44' },
  { id: 't-9081', title: 'Q3 covenant test, Brattvik Marine', agent: 'covenant-watch', state: 'Done', from: 'Trigger: accounts received', steps: '5 of 5', started: '17 Dec 2026, 08:02' },
  { id: 't-9066', title: 'November liquidity return', agent: 'reg-reporting', state: 'Done', from: 'Anders Rehn', steps: '11 of 11', started: '16 Dec 2026, 15:20' },
  { id: 't-9041', title: 'Payment plan calls, batch 212', agent: 'collections', state: 'Stopped', from: 'Schedule: weekdays 10:00', steps: '31 of 40', started: '16 Dec 2026, 10:00' },
];
/** Latest finished and open work for Credit Memo, newest first. */
export const MEMO_TASKS: { day: string; total: number; rows: { title: string; what: string; result: string; tone: 'ask' | 'allow' | 'neutral' | 'never'; asked: string; took: string; tokens: string; grade: string; at: string }[] }[] = [
  { day: 'Today', total: 7, rows: [
    { title: 'Fjordline Seafood AS', what: '€480,000 working capital', result: 'Waiting on you', tone: 'ask', asked: 'Over its limit', took: '28 min', tokens: '240K', grade: 'Not yet', at: '09:12' },
    { title: 'Lofoten Kelp', what: '€120,000 equipment finance', result: 'Offer sent', tone: 'allow', asked: '', took: '26 min', tokens: '182K', grade: '5 of 5', at: '08:20' },
    { title: 'Brattvik Marine', what: '€180,000 limit increase', result: 'Offer sent', tone: 'allow', asked: '', took: '22 min', tokens: '158K', grade: '5 of 5', at: '07:41' },
  ] },
  { day: 'Yesterday', total: 20, rows: [
    { title: 'Nordlys Bygg AS', what: '€350,000 property backed', result: 'Referred', tone: 'never', asked: '', took: '51 min', tokens: '702K', grade: '5 of 5', at: '16:18' },
    { title: 'Havgard Bakeri', what: '€85,000 working capital', result: 'Offer sent', tone: 'allow', asked: '', took: '24 min', tokens: '201K', grade: '5 of 5', at: '15:32' },
    { title: 'Tindra Dental', what: '€210,000 equipment finance', result: 'Offer sent', tone: 'allow', asked: 'Email to the applicant', took: '1 h 12 min', tokens: '196K', grade: '4 of 5', at: '13:08' },
    { title: 'Vestre Tak og Fasade', what: '€60,000 working capital', result: 'Declined', tone: 'neutral', asked: '', took: '19 min', tokens: '174K', grade: '5 of 5', at: '10:47' },
    { title: 'Solvik Camping', what: '€145,000 limit increase', result: 'Offer sent', tone: 'allow', asked: '', took: '21 min', tokens: '163K', grade: '5 of 5', at: '09:15' },
  ] },
  { day: 'Monday 14 December', total: 20, rows: [
    { title: 'Sund & Søn Oysters', what: '€290,000 working capital', result: 'With an officer', tone: 'ask', asked: 'Over its limit', took: '33 min', tokens: '228K', grade: '5 of 5', at: '14:26' },
    { title: 'Lindmo Transport', what: '€95,000 equipment finance', result: 'Offer sent', tone: 'allow', asked: '', took: '25 min', tokens: '188K', grade: '5 of 5', at: '11:02' },
  ] },
];
export const TASK_TONE: Record<string, 'ask' | 'allow' | 'neutral' | 'never' | 'info'> = { 'Waiting on you': 'ask', Working: 'info', Done: 'allow', Stopped: 'never' };

/** Jobs an agent can start from. */
export const TEMPLATES = [
  { name: 'Covenant Watch', hue: 75, goal: 'Test each borrower’s covenants every quarter and warn before a breach.' },
  { name: 'Claims Triage', hue: 95, goal: 'Check each home claim against the policy and say what to pay.' },
  { name: 'Mortgage Valuation', hue: 130, goal: 'Order a valuation and flag anything 10% off recent sales.' },
];
