import { useSyncExternalStore } from 'react';
import {
  Calculator, Code, FileInput, FileOutput, FileScan, FileType, Globe, MessageSquare, MousePointerClick, Network, Newspaper, Search, type LucideIcon,
} from 'lucide-react';
import { APPS, type Tool } from './data';
import { LOGOS } from './logos';

/**
 * Every tool and every model there is, in one list. The Tool gateway and LLM gateway show it, and the same list opens
 * when a tool is picked for an agent or a SmartFlow step. Built-in tools and connectors follow what the product has;
 * the actions of Core Banking, Outlook, Case Archive and Risk Warehouse are examples.
 */
export type Effect = Tool['effect'];
export const JOBS = ['Search and web', 'KYC and screening', 'Identity and signing', 'Credit data', 'Bank accounts', 'Payments and cards', 'Property', 'Your own systems', 'Messages', 'Documents and files', 'Team and service', 'Data and code'] as const;
export type Job = (typeof JOBS)[number];

export interface CatalogTool {
  id: string; name: string; does: string; job: Job; effect: Effect;
  /** A connector from `APPS`, or left out when it is built into AuraCrew. */
  app?: string; icon?: LucideIcon;
  /** Built in, but nobody has switched it on yet. */
  off?: boolean;
  /** Reached through an MCP server. */
  mcp?: boolean;
}
const t = (job: Job, app: string | LucideIcon, id: string, name: string, does: string, effect: Effect = 'Reads', off = false, mcp = false): CatalogTool => ({ id, name, does, job, effect, off, mcp, ...(typeof app === 'string' ? { app } : { icon: app }) });

/** A tool that comes from another company's MCP server. */
const m = (job: Job, app: string, id: string, name: string, does: string, effect: Effect = 'Reads') => t(job, app, id, name, does, effect, false, true);

const CATALOG: CatalogTool[] = [
  t('Search and web', Search, 'web-search', 'Search the web', 'News and pages, each answer with its link'),
  t('Search and web', Globe, 'web-read', 'Read a website', 'Turns one page into text', 'Reads', true),
  t('Search and web', Network, 'web-crawl', 'Collect a whole website', 'Every page under one address', 'Reads', true),
  t('Search and web', Newspaper, 'news', 'Follow the news', 'About a company, a person or a sector', 'Reads', true),
  t('Search and web', MousePointerClick, 'browser', 'Use a website like a person', 'Clicks and fills in forms on sites you allow', 'Changes data', true),

  t('KYC and screening', 'comply', 'screen', 'Screen a person or company', 'Sanctions, PEP lists and bad press'),
  t('KYC and screening', 'comply', 'screen-watch', 'Keep watching a customer', 'Tells you when a list changes', 'Changes data'),
  t('KYC and screening', 'companies', 'company', 'Look up a company', 'Directors, owners and filings in the UK'),
  t('KYC and screening', 'india', 'india-id', 'Check an Indian ID or company', 'Identity and company checks in India'),

  t('Identity and signing', 'signicat', 'eid', 'Confirm who someone is', 'BankID and other electronic IDs'),
  t('Identity and signing', 'signicat', 'eid-sign', 'Sign with electronic ID', 'Advanced signatures in the Nordics', 'Changes data'),
  t('Identity and signing', 'scrive', 'sign', 'Send for signature', 'Contracts and agreements', 'Changes data'),
  m('Identity and signing', 'docusign', 'docusign', 'Send with Docusign', 'Contracts and agreements', 'Changes data'),
  m('Identity and signing', 'okta', 'okta', 'Look up a colleague', 'Role, team and manager, from Okta'),

  t('Credit data', 'bureau', 'credit-score', 'Get a credit report', 'Score, debts and missed payments'),
  t('Credit data', 'uc', 'uc', 'Get a Swedish credit report', 'People and companies, from UC'),
  t('Credit data', 'asiakas', 'asiakas', 'Get a Finnish credit report', 'People and companies, from Asiakastieto'),

  t('Bank accounts', 'banking', 'statements', 'Read accounts at other banks', 'Balances and payments, with consent'),
  t('Bank accounts', 'psd2', 'psd2', 'Read Swedish bank accounts', 'Balances and payments, with consent'),

  m('Payments and cards', 'stripe', 'stripe', 'Read payments in Stripe', 'Charges, refunds and payouts'),
  m('Payments and cards', 'visa', 'visa', 'Answer a Visa dispute', 'Evidence in the scheme’s format', 'Changes data'),
  m('Payments and cards', 'mastercard', 'mastercard', 'Answer a Mastercard dispute', 'Evidence in the scheme’s format', 'Changes data'),

  t('Property', 'land', 'land', 'Look up who owns a property', 'Title, charges and restrictions'),
  t('Property', 'avm', 'avm', 'Value a home', 'An estimate from recent sales'),

  t('Your own systems', 'core', 'turnover', 'Read account turnover', 'Last 24 months'),
  t('Your own systems', 'core', 'customer', 'Read customer profile', 'Name, accounts and products'),
  t('Your own systems', 'core', 'core-open', 'Open an account', 'Creates the customer and the account', 'Changes data'),
  t('Your own systems', 'core', 'core-update', 'Update a record', 'Status, notes and terms', 'Changes data'),
  t('Your own systems', 'core', 'core-pay', 'Make or release a payment', 'Money leaves the bank', 'Moves money'),
  t('Your own systems', 'salesforce', 'crm', 'Update a case', 'Customers, cases and notes in Salesforce', 'Changes data'),
  m('Your own systems', 'sap', 'sap', 'Read the ledger', 'Accounts, invoices and cost centres'),
  m('Your own systems', 'hubspot', 'hubspot', 'Update a contact', 'Companies, contacts and notes in HubSpot', 'Changes data'),

  t('Messages', 'mail', 'mail', 'Send an email', 'From a mailbox you choose', 'Changes data'),
  t('Messages', MessageSquare, 'sms', 'Send a text message', 'To a number on file', 'Changes data', true),
  t('Messages', 'twilio', 'twilio', 'Send a text with Twilio', 'From your own number', 'Changes data'),
  t('Messages', 'whatsapp', 'whatsapp', 'Send a WhatsApp message', 'To a customer who agreed to it', 'Changes data'),
  m('Messages', 'teams', 'teams', 'Post in Microsoft Teams', 'To a channel or a colleague', 'Changes data'),
  m('Messages', 'slack', 'slack', 'Post in Slack', 'To a channel or a colleague', 'Changes data'),
  m('Messages', 'gcal', 'gcal', 'Book a meeting', 'In Google Calendar', 'Changes data'),
  m('Messages', 'zoom', 'zoom', 'Read a meeting transcript', 'Zoom meetings the person was in'),

  t('Documents and files', FileScan, 'parse', 'Read a document', 'Scans, PDFs and forms into fields'),
  t('Documents and files', FileType, 'pdf', 'Make a PDF', 'Letters, memos and reports'),
  t('Documents and files', FileInput, 'file-read', 'Open a file', 'From the case it works on'),
  t('Documents and files', FileOutput, 'file-write', 'Save a file', 'To the case it works on', 'Changes data'),
  t('Documents and files', 'docs', 'archive', 'Search the case archive', 'Earlier cases and their papers'),

  m('Documents and files', 'sharepoint', 'sharepoint', 'Search SharePoint', 'Files the person may already see'),
  m('Documents and files', 'gdrive', 'gdrive', 'Search Google Drive', 'Files the person may already see'),
  m('Documents and files', 'onedrive', 'onedrive', 'Search OneDrive', 'Files the person may already see'),
  m('Documents and files', 'box', 'box', 'Search Box', 'Files the person may already see'),
  m('Documents and files', 'confluence', 'confluence', 'Search Confluence', 'Pages the person may already see'),
  m('Documents and files', 's3', 's3', 'Read files in Amazon S3', 'Buckets you choose'),

  m('Team and service', 'jira', 'jira', 'Create or update a Jira issue', 'Projects you choose', 'Changes data'),
  m('Team and service', 'servicenow', 'servicenow', 'Open a ServiceNow request', 'IT, access and facilities', 'Changes data'),
  m('Team and service', 'zendesk', 'zendesk', 'Answer a Zendesk ticket', 'As a draft or sent', 'Changes data'),
  m('Team and service', 'notion', 'notion', 'Search Notion', 'Pages and tables'),
  m('Team and service', 'github', 'github', 'Read code and issues', 'Repositories you choose'),
  m('Team and service', 'asana', 'asana', 'Create or update an Asana task', 'Projects you choose', 'Changes data'),
  m('Team and service', 'linear', 'linear', 'Create or update a Linear issue', 'Teams you choose', 'Changes data'),
  m('Team and service', 'intercom', 'intercom', 'Answer an Intercom chat', 'As a draft or sent', 'Changes data'),
  m('Team and service', 'pagerduty', 'pagerduty', 'Page the person on call', 'For an incident you name', 'Changes data'),
  m('Team and service', 'datadog', 'datadog', 'Read alerts and logs', 'Services you choose, in Datadog'),

  t('Data and code', 'warehouse', 'sql', 'Ask a database', 'Reads only, from tables you allow'),
  m('Data and code', 'snowflake', 'snowflake', 'Ask Snowflake', 'Reads only, from tables you allow'),
  m('Data and code', 'databricks', 'databricks', 'Ask Databricks', 'Reads only, from tables you allow'),
  m('Data and code', 'bigquery', 'bigquery', 'Ask BigQuery', 'Reads only, from tables you allow'),
  m('Data and code', 'mongodb', 'mongodb', 'Ask MongoDB', 'Reads only, from collections you allow'),
  m('Data and code', 'elastic', 'elastic', 'Search Elasticsearch', 'Indexes you allow'),
  m('Data and code', 'kafka', 'kafka', 'Read an event stream', 'Topics you allow, in Kafka'),
  m('Data and code', 'tableau', 'tableau', 'Read a Tableau dashboard', 'Views the person may already see'),
  m('Data and code', 'powerbi', 'powerbi', 'Read a Power BI report', 'Reports the person may already see'),
  t('Data and code', Calculator, 'calc', 'Calculate', 'Exact sums, never guessed by a model'),
  t('Data and code', Code, 'code', 'Run code', 'In a closed room with no way out', 'Reads', true),
];
export const allTools = () => [...own, ...CATALOG];
export const toolById = (id?: string) => allTools().find((x) => x.id === id);
export const sourceOf = (x: CatalogTool) => (x.app ? APPS[x.app].name : 'Built in');

/** What someone in IT needs before a connector works. */
export const NEEDS: Record<string, string> = {
  signicat: 'Client ID and secret from Signicat', land: 'Key from the Land Registry', avm: 'Key from your Hometrack contract', uc: 'User name and password from UC',
  asiakas: 'User name and password from Asiakastieto', psd2: 'Your licence certificate', india: 'Key from your provider',
  sharepoint: 'Sign-in from your Microsoft administrator', teams: 'Sign-in from your Microsoft administrator', gdrive: 'Sign-in from your Google administrator', jira: 'Key from your Atlassian administrator',
  servicenow: 'Service account in ServiceNow', zendesk: 'Key from Zendesk', notion: 'Key from Notion', github: 'App key from GitHub', snowflake: 'Read-only role in Snowflake', databricks: 'Read-only key from Databricks', sap: 'Service account in SAP',
  slack: 'App installed by your Slack administrator', whatsapp: 'Business account from Meta', twilio: 'Key from Twilio', gcal: 'Sign-in from your Google administrator', zoom: 'App approved by your Zoom administrator',
  docusign: 'Key from Docusign', okta: 'Read-only key from Okta', hubspot: 'Key from HubSpot', confluence: 'Key from your Atlassian administrator', box: 'Sign-in from your Box administrator',
  onedrive: 'Sign-in from your Microsoft administrator', s3: 'Read-only role in AWS', asana: 'Key from Asana', linear: 'Key from Linear', intercom: 'Key from Intercom', pagerduty: 'Key from PagerDuty',
  datadog: 'Read-only key from Datadog', bigquery: 'Read-only service account in Google Cloud', mongodb: 'Read-only user in MongoDB', elastic: 'Read-only key from Elastic', kafka: 'Read-only user on your cluster',
  tableau: 'Sign-in from your Tableau administrator', powerbi: 'Sign-in from your Microsoft administrator', stripe: 'Restricted key from Stripe', visa: 'Your acquirer credentials', mastercard: 'Your acquirer credentials',
};

/* ── On, off and connected: remembered until the page is reloaded ── */

export type ToolState = 'on' | 'ready' | 'connect';
interface Store { done: Set<string>; own: CatalogTool[]; providers: Record<string, Place> }
let store: Store = { done: new Set(), own: [], providers: {} };
let own: CatalogTool[] = store.own;
const listeners = new Set<() => void>();
const save = (patch: Partial<Store>) => { store = { ...store, ...patch }; own = store.own; listeners.forEach((l) => l()); };
/** Pass a tool id to switch it on, or an app id to connect the system behind it. */
export const turnOn = (id: string) => save({ done: new Set(store.done).add(id) });
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useCatalog() {
  const s = useSyncExternalStore(subscribe, () => store);
  const connected = (app: string) => !NEEDS[app] || s.done.has(app);
  const stateOf = (x: CatalogTool): ToolState => (x.app && !connected(x.app) ? 'connect' : x.off && !s.done.has(x.id) ? 'ready' : 'on');
  return { tools: [...s.own, ...CATALOG], stateOf, connected };
}

/** Any API or MCP server becomes a system with tools of its own. */
export type OwnKind = 'mcp' | 'api';
export const FOUND: Record<OwnKind, { name: string; address: string; tools: [name: string, does: string, effect: Effect][] }> = {
  mcp: { name: 'Treasury desk', address: 'https://mcp.treasury.nordhaven.example', tools: [['Read currency positions', 'What the bank holds right now', 'Reads'], ['Read today’s rates', 'Every hour, from the desk', 'Reads'], ['Book a currency trade', 'Binding at once', 'Moves money']] },
  api: { name: 'Leasing system', address: 'https://leasing.nordhaven.example/openapi.json', tools: [['Read a lease', 'Terms, payments and documents', 'Reads'], ['List a customer’s leases', 'Open and closed', 'Reads'], ['End a lease', 'Sends the final invoice', 'Changes data']] },
};
export function addOwn(kind: OwnKind, name: string, picked: string[]) {
  const id = `own-${store.own.length + 1}`, code = name.trim().split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  APPS[id] = { name: name.trim(), code, hue: kind === 'mcp' ? 300 : 90, kind: kind === 'mcp' ? 'Your MCP server' : 'Your API' };
  save({ own: [...FOUND[kind].tools.filter((x) => picked.includes(x[0])).map(([n, does, effect], i): CatalogTool => ({ id: `${id}-${i}`, name: n, does, effect, app: id, job: 'Your own systems', mcp: kind === 'mcp' })), ...store.own] });
}

/* ── Models, and the providers they come from ── */

export type Place = 'Stockholm' | 'Frankfurt' | 'Oslo' | 'Paris' | 'In the EU' | 'Outside the EU';
export interface Provider { id: string; name: string; code: string; hue: number; how: string; needs?: string; since?: string; logo?: string }
export const PROVIDERS: Provider[] = [
  { id: 'bedrock', name: 'Amazon Bedrock', code: 'Be', hue: 55, how: 'Many makers, one contract', since: 'Stockholm, Frankfurt, Paris' },
  { id: 'own', name: 'Our own servers', code: 'Ow', hue: 200, how: 'Models you run yourself', since: 'Oslo' },
  { id: 'azure', name: 'Azure OpenAI', code: 'Az', hue: 235, how: 'OpenAI models from Microsoft', since: 'Outside the EU' },
  { id: 'anthropic', name: 'Anthropic', code: 'An', hue: 35, how: 'Claude, straight from the maker', needs: 'API key from Anthropic' },
  { id: 'vertex', name: 'Google Vertex AI', code: 'Ve', hue: 145, how: 'Gemini and others from Google', needs: 'Service account from Google Cloud' },
  { id: 'openai', name: 'OpenAI', code: 'OA', hue: 170, how: 'GPT, straight from the maker', needs: 'API key from OpenAI' },
  { id: 'mistral', name: 'Mistral', code: 'Mi', hue: 20, how: 'European maker', needs: 'API key from Mistral' },
  { id: 'other', name: 'Any other address', code: '··', hue: 280, how: 'Works like the OpenAI API', needs: 'Address and key' },
];
for (const p of PROVIDERS) if (p.id in LOGOS) p.logo = p.id;
/** The mark of whoever made a model. */
const MAKERS: Record<string, string> = { Anthropic: 'anthropic', 'Z.ai': 'zai', Mistral: 'mistral', Amazon: 'amazon', Cohere: 'cohere', OpenAI: 'openai', Google: 'google' };
export const makerOf = (maker: string) => ({ code: maker.slice(0, 2), hue: 260, logo: MAKERS[maker] });
export interface Model { name: string; maker: string; from: string; where: Place; good: string; state: 'on' | 'asked' | 'ready' }
const MODELS: Model[] = [
  { name: 'Claude Opus 5.6', maker: 'Anthropic', from: 'bedrock', where: 'Stockholm', good: 'Hard decisions, long cases', state: 'on' },
  { name: 'Claude Sonnet 5.6', maker: 'Anthropic', from: 'bedrock', where: 'Stockholm', good: 'Reading and writing', state: 'on' },
  { name: 'Claude Haiku 5.5', maker: 'Anthropic', from: 'bedrock', where: 'Frankfurt', good: 'Simple steps, fast', state: 'on' },
  { name: 'GLM-5.3', maker: 'Z.ai', from: 'own', where: 'Oslo', good: 'Data that may not leave the bank', state: 'asked' },
  { name: 'Mistral Large', maker: 'Mistral', from: 'bedrock', where: 'Paris', good: 'European languages', state: 'ready' },
  { name: 'Amazon Nova Pro', maker: 'Amazon', from: 'bedrock', where: 'Stockholm', good: 'Documents and pictures', state: 'ready' },
  { name: 'Cohere Embed', maker: 'Cohere', from: 'bedrock', where: 'Frankfurt', good: 'Finding the right page in knowledge', state: 'ready' },
  { name: 'GPT-6.3 Astra', maker: 'OpenAI', from: 'azure', where: 'Outside the EU', good: 'Hard decisions, long cases', state: 'ready' },
];
/** What a provider brings when it is connected. */
const BRINGS: Record<string, [name: string, maker: string, good: string][]> = {
  anthropic: [['Claude Opus 5.6', 'Anthropic', 'Hard decisions, long cases'], ['Claude Sonnet 5.6', 'Anthropic', 'Reading and writing'], ['Claude Haiku 5.5', 'Anthropic', 'Simple steps, fast']],
  vertex: [['Gemini Pro', 'Google', 'Pictures and very long files'], ['Gemini Flash', 'Google', 'Simple steps, fast']],
  openai: [['GPT-6.3 Astra', 'OpenAI', 'Hard decisions, long cases']],
  mistral: [['Mistral Large', 'Mistral', 'European languages'], ['Mistral Small', 'Mistral', 'Simple steps, fast']],
  other: [['Your model', 'Unknown maker', 'You decide after a test']],
};
export const bringsOf = (id: string) => BRINGS[id] ?? [];
export const keyOf = (m: Model) => `${m.name} from ${m.from}`;
export const addProvider = (id: string, where: Place) => save({ providers: { ...store.providers, [id]: where } });
export function useModels() {
  const { providers } = useSyncExternalStore(subscribe, () => store);
  const added = Object.entries(providers).flatMap(([from, where]) => bringsOf(from).map(([name, maker, good]): Model => ({ name, maker, from, where, good, state: 'ready' })));
  return { models: [...MODELS, ...added], providers };
}
export const APPROVED = MODELS.filter((x) => x.state === 'on').map((m) => m.name);

/** What each agent reaches, so a SmartFlow can show what comes in with its agents. */
export const AGENT_TOOLS: Record<string, string[]> = {
  'credit-memo': ['turnover', 'credit-score', 'mail', 'sign'], 'aml-triage': ['turnover', 'customer', 'sql'], 'kyc-refresh': ['statements', 'customer', 'mail'],
  'payment-repair': ['core-pay'], disputes: ['customer', 'mail'], 'covenant-watch': ['turnover', 'archive'], collections: ['customer', 'mail'], 'reg-reporting': ['sql', 'calc'],
  'registry-lookup': ['company', 'web-search'], 'document-reader': ['parse', 'archive'], screening: ['screen'], complaints: ['customer', 'mail'],
};
/** The mock of Aura choosing tools for a job from its words. */
export function guessTools(text: string): string[] {
  const by: [RegExp, string][] = [[/news|web|online|internet|market/i, 'web-search'], [/sanction|screen|pep\b|aml/i, 'screen'], [/compan|owner|director|kyc|register/i, 'company'], [/credit|loan|limit|borrower|score/i, 'credit-score'], [/account|turnover|payment|overdraft/i, 'turnover'], [/customer|policy|claim/i, 'customer'], [/document|contract|payslip|statement|accounts|read|pdf|invoice/i, 'parse'], [/home|property|house|valu/i, 'avm'], [/email|write to|reply|tell|warn|send/i, 'mail'], [/report|figure|sum|calculat/i, 'calc']];
  const hits = by.filter(([r]) => r.test(text)).map(([, id]) => id).slice(0, 5);
  return hits.length ? hits : ['web-search', 'parse'];
}
/** An agent drafted inside a SmartFlow gets these. */
export const DRAFT_TOOLS: Record<string, string[]> = { 'Claims Triage': ['archive', 'customer', 'calc'], 'Mortgage Valuation': ['avm', 'web-search'] };
