import { AGENT_TOOLS, DRAFT_TOOLS } from './catalog';

/** Starting points for a new SmartFlow: the main jobs AuraCrew is sold for. Mock data. */
export type StepKind = 'trigger' | 'agent' | 'rules' | 'person' | 'tool' | 'wait';
export interface FlowStep {
  id: string; kind: StepKind; title: string; does: string;
  /** Who or what does it: an agent id, a role or a system. '' on an agent step means no agent yet. */
  by: string;
  /** The tool a system step uses, from `catalog.ts`. */
  tool?: string;
  /** Runs at the same time as the step before it. */
  with?: boolean;
  /** Afterwards the case goes back to this earlier step. */
  back?: string;
  /** Left out: the step always runs. */
  when?: string;
  /** How many of the 40 test cases took this step, when not all. */
  n?: number;
  /** What ends the route here. */
  stop?: string;
  /** A rule added after a test. */
  added?: string;
  /** The step that cannot be taken back: money leaves, or an account opens. */
  final?: boolean;
}
/** `at`: the step where the SmartFlow and the team parted. */
export interface Miss { who: string; want: string; got: string; why: string; at: string }
export interface FlowIdea {
  id: string; name: string; noun: string; goal: string; needs?: { name: string; hue: number; may: string; never: string };
  starts: string[]; person: { role: string; whens: [string, number][] }; missing: string;
  steps: FlowStep[]; stopped: number; misses: [Miss, Miss]; rule: string; signer: [string, string];
}

const start = (does: string): FlowStep => ({ id: 'start', kind: 'trigger', title: '', does, by: '' });
const person = (does: string): FlowStep => ({ id: 'person', kind: 'person', title: '', does, by: '' });
const missing = (n: number, back?: string): FlowStep => ({ id: 'missing', kind: 'wait', title: '', does: 'Sends one message and waits up to 5 days', by: 'Email', when: 'Something is missing', n, back });
const screen = (stop: string, side = false): FlowStep => ({ id: 'screen', kind: 'agent', title: 'Screen everyone involved', does: 'Checks sanctions and PEP lists', by: 'screening', stop, ...(side && { with: true }) });

export const IDEAS: FlowIdea[] = [
  {
    id: 'home-claim', name: 'Home claim', noun: 'claims', goal: 'When a customer sends in a home claim, read it, check it against their policy, and pay small, clear claims the same day. A claims handler decides the rest.',
    needs: { name: 'Claims Triage', hue: 95, may: 'Read the policy, the claim and past claims', never: 'Pay, or write to the customer' },
    starts: ['A claim arrives on the portal', 'Someone starts it by hand'], missing: 'Ask the customer for what is missing',
    person: { role: 'Claims handler', whens: [['Every time', 40], ['Over €2,000, or unsure', 12], ['Only when unsure', 5]] },
    steps: [start('Form, photos and receipts'),
      { id: 'read', kind: 'agent', title: 'Read the claim', does: 'Turns the form, photos and receipts into checked fields', by: 'document-reader' }, missing(6, 'read'),
      { id: 'check', kind: 'agent', title: 'Check it against the policy', does: 'Finds the cover and what to pay, and names the clause', by: '' },
      screen('A match stops the claim and goes to Financial Crime', true),
      { id: 'rules', kind: 'rules', title: 'Apply the claims rules', does: '9 rules. The same claim always gets the same answer', by: 'Claims rules' },
      person('Sees the claim, the clause and the amount'),
      { id: 'final', kind: 'tool', title: 'Pay the claim', does: 'Uses the exact amount that was decided', by: 'Core Banking', tool: 'core-pay', final: true },
      { id: 'tell', kind: 'tool', title: 'Tell the customer', does: 'The decision and the reason, in plain words', by: 'Outlook', tool: 'mail' }],
    stopped: 1, signer: ['Sofia Brandt', 'Retail'], rule: 'A receipt seen in an earlier claim always goes to a person.',
    misses: [{ who: 'Water damage, €1,850', want: 'Refused it', got: 'Paid it', why: 'The receipt was a copy from a claim in March. No step looked for that.', at: 'rules' }, { who: 'Broken window, €310', want: 'Paid it in full', got: 'Took off the excess', why: 'The handler was kinder than the policy. The route followed the policy.', at: 'check' }],
  },
  {
    id: 'onboarding', name: 'New business customer', noun: 'applications', goal: 'When a company applies for an account, confirm who is signing, find the owners, screen them and score the risk. An analyst decides unless the risk is low.',
    starts: ['An application arrives', 'Someone starts it by hand'], missing: 'Ask the company for what is missing',
    person: { role: 'KYC analyst', whens: [['Every time', 40], ['Medium or high risk', 14], ['Only high risk', 4]] },
    steps: [start('Company number and who applies'),
      { id: 'identity', kind: 'tool', title: 'Confirm who is signing', does: 'Electronic ID, checked against the register', by: 'Signicat', tool: 'eid' },
      { id: 'owners', kind: 'agent', title: 'Find the owners', does: 'Owners, directors and filings from public registers', by: 'registry-lookup' },
      { id: 'read', kind: 'agent', title: 'Read the documents', does: 'Turns accounts and contracts into checked fields', by: 'document-reader', with: true }, missing(11, 'read'),
      screen('A match stops the application and goes to Financial Crime'),
      { id: 'rules', kind: 'rules', title: 'Score the risk', does: '12 rules: country, business type, owners and money', by: 'Customer risk score' },
      person('Sees the owners, the score and every source'),
      { id: 'final', kind: 'tool', title: 'Open the account', does: 'Creates the customer and the account', by: 'Core Banking', tool: 'core-open', final: true },
      { id: 'tell', kind: 'tool', title: 'Welcome the customer', does: 'Account number and what happens next', by: 'Outlook', tool: 'mail' }],
    stopped: 2, signer: ['Marek Olin', 'Business banking'], rule: 'A company younger than 6 months always goes to a person.',
    misses: [{ who: 'Skagen Import, new company', want: 'Asked for more', got: 'Opened the account', why: 'It was three weeks old with no accounts. No rule looked at age.', at: 'rules' }, { who: 'Havn Studio', want: 'Low risk', got: 'Medium risk', why: 'One owner lives abroad. The analyst knew them already.', at: 'rules' }],
  },
  {
    id: 'mortgage', name: 'Mortgage decision', noun: 'applications', goal: 'When someone applies for a mortgage, read their payslips, get a credit report, value the home and test it against our lending rules. A credit officer decides large loans and every no.',
    needs: { name: 'Mortgage Valuation', hue: 130, may: 'Read sales nearby and order a valuation', never: 'Make an offer, or change a value by hand' },
    starts: ['An application arrives', 'An adviser starts it'], missing: 'Ask the applicant for what is missing',
    person: { role: 'Credit officer', whens: [['Every time', 40], ['Over €250,000, or a no', 21], ['Only when it is a no', 7]] },
    steps: [start('Income, home and loan amount'),
      { id: 'read', kind: 'agent', title: 'Read payslips and statements', does: 'Income and fixed costs, each with its page', by: 'document-reader' }, missing(9, 'read'),
      { id: 'report', kind: 'tool', title: 'Get the credit report', does: 'Score, debts and missed payments', by: 'Credit Bureau', tool: 'credit-score' },
      { id: 'check', kind: 'agent', title: 'Value the home', does: 'Compares the price with recent sales nearby', by: '', with: true },
      screen('A match stops the application and goes to Financial Crime', true),
      { id: 'rules', kind: 'rules', title: 'Apply the lending rules', does: '14 rules. The same case always gets the same answer', by: 'Lending rules' },
      person('Sees the figures, the failed rules and the offer'),
      { id: 'final', kind: 'tool', title: 'Send the offer', does: 'Uses the exact terms that were decided', by: 'Scrive', tool: 'sign', final: true }],
    stopped: 1, signer: ['Jonas Feld', 'Lending'], rule: 'Income from a job started in the last 3 months always goes to a person.',
    misses: [{ who: 'Flat in Bergen, €212,000', want: 'Asked for a contract', got: 'Sent the offer', why: 'The applicant changed job last month. No rule looked at that.', at: 'rules' }, { who: 'House in Moss, €198,000', want: 'Sent the offer', got: 'Asked an officer', why: 'One payslip was blurred, so it was unsure.', at: 'read' }],
  },
  {
    id: 'sanctions-alert', name: 'Sanctions alert', noun: 'alerts', goal: 'When a payment matches a name on a sanctions list, compare the two people and write it up. Release clear mistakes, and let Financial Crime decide the rest.',
    starts: ['A payment matches a list', 'Someone starts it by hand'], missing: 'Ask the branch for a date of birth',
    person: { role: 'Financial Crime analyst', whens: [['Every time', 40], ['Anything but a clear mistake', 9], ['Only when unsure', 4]] },
    steps: [start('The payment and the name it matched'),
      { id: 'owners', kind: 'agent', title: 'Find out who they are', does: 'Looks the name up in public registers', by: 'registry-lookup' }, missing(5, 'owners'),
      { ...screen('A true match keeps the payment blocked'), title: 'Compare the two people', does: 'Name, birth date, country and spelling' },
      { id: 'write', kind: 'agent', title: 'Write up the alert', does: 'What matched, what did not, and the sources', by: 'aml-triage' },
      { id: 'rules', kind: 'rules', title: 'Apply the match rules', does: '6 rules decide what counts as a clear mistake', by: 'Match rules' },
      person('Sees both people side by side'),
      { id: 'final', kind: 'tool', title: 'Release the payment', does: 'The payment goes on, with the reason kept', by: 'Core Banking', tool: 'core-pay', final: true }],
    stopped: 2, signer: ['Nils Aker', 'Financial Crime'], rule: 'A match with no birth date always goes to a person.',
    misses: [{ who: 'Payment 55-19812', want: 'Kept it blocked', got: 'Released it', why: 'The list had no birth date, and it read that as a difference.', at: 'rules' }, { who: 'Payment 55-19644', want: 'Released it', got: 'Asked an analyst', why: 'The name was spelled in two alphabets, so it was unsure.', at: 'screen' }],
  },
];

/** The answers from the first step decide what the route looks like. */
export function buildRoute(f: FlowIdea, picks: [start: number, person: number, missing: number]): FlowStep[] {
  const [when, n] = f.person.whens[picks[1]] ?? [];
  return f.steps.filter((s) => s.id !== 'person' || n !== 0).map((s) => {
    if (s.id === 'start') return { ...s, title: f.starts[picks[0]] };
    if (s.id === 'person') return { ...s, title: `${f.person.role} decides`, by: f.person.role, ...(picks[1] > 0 && { when, n }) };
    if (s.id === 'missing') return picks[2] === 0 ? { ...s, title: f.missing } : { ...s, kind: 'person', title: 'A person finds what is missing', does: 'Has 1 working day', by: f.person.role };
    return s;
  });
}

/* ── The shape of a route: side by side, only if, back, stop ── */

/** Steps that run at the same time are one group. The start always stands alone. */
export function groupsOf(route: FlowStep[]): FlowStep[][] {
  const out: FlowStep[][] = [];
  route.forEach((s, i) => { if (s.with && i > 1) out[out.length - 1].push(s); else out.push([s]); });
  return out;
}
const flat = (groups: FlowStep[][]) => groups.filter((g) => g.length).flatMap((g) => g.map((s, i) => ({ ...s, with: i > 0 || undefined })));
/** Where the group of this step begins. */
export const groupStart = (route: FlowStep[], i: number) => { let k = i; while (k > 1 && route[k]?.with) k--; return k; };
export const without = (route: FlowStep[], id: string) => flat(groupsOf(route).map((g) => g.filter((s) => s.id !== id)));
/** A step leaves its group first, then passes one whole group at a time. Nothing when there is nowhere to go. */
export function moved(route: FlowStep[], id: string, d: 1 | -1): FlowStep[] | null {
  const groups = groupsOf(route), g = groups.findIndex((x) => x.some((s) => s.id === id)), it = groups[g].find((s) => s.id === id)!;
  const rest = groups.map((x) => x.filter((s) => s.id !== id));
  if (groups[g].length > 1) rest.splice(d < 0 ? g : g + 1, 0, [it]);
  else { if (d < 0 ? g < 2 : g === groups.length - 1) return null; rest.splice(d < 0 ? g - 1 : g + 2, 0, [it]); }
  return flat(rest);
}
/** The earlier step a case goes back to, if it is still there and still earlier. */
export const backTo = (route: FlowStep[], i: number) => { const k = route.findIndex((s) => s.id === route[i].back); return k > 0 && k < groupStart(route, i) ? k : -1; };
/** In words: "2 side by side, 2 only if needed, 1 goes back, 1 can stop it". */
export function shapeOf(route: FlowStep[]) {
  const side = groupsOf(route).filter((g) => g.length > 1).reduce((n, g) => n + g.length, 0), only = route.filter((s) => s.when !== undefined).length;
  const back = route.filter((_, i) => backTo(route, i) > 0).length, stop = route.filter((s) => s.stop).length;
  return [side && `${side} side by side`, only && `${only} only if needed`, back && `${back} ${back === 1 ? 'goes' : 'go'} back`, stop && `${stop} can stop it`].filter(Boolean).join(', ');
}

/** Every tool the route needs: the one on each system step, and those its agents bring. */
export function toolsOf(route: FlowStep[], f: FlowIdea): { tool: string; by: FlowStep }[] {
  return route.flatMap((s) => {
    const ids = s.kind === 'tool' ? [s.tool ?? ''] : s.kind === 'wait' ? [s.by === 'Text message' ? 'sms' : s.by === 'Email' ? 'mail' : ''] : s.kind !== 'agent' ? [] : s.by === 'new' ? DRAFT_TOOLS[f.needs?.name ?? ''] ?? [] : AGENT_TOOLS[s.by] ?? [];
    return ids.filter(Boolean).map((tool) => ({ tool, by: s }));
  });
}

/* ── Your own words ── */

/** The mock of Aura reading a sentence. It knows common verbs and roles, no more. */
const AGENT = /^(read|check|compare|find|look|summari[sz]e|write|draft|review|classify|sort|analy[sz]e|extract|verify|screen|assess|value|translate)\b/i;
const TOOL = /^(send|collect|pay|block|unblock|open|create|book|update|save|release|close|refund|tell|email|notify|inform|order|register|file|move|transfer|print|cancel|get|fetch|log|store|reply|start|stop|issue|add)\b/i;
const RULES = /^(apply|score|calculate|test)\b/i;
const WAIT = /^(ask|wait)\b/i;
const PERSON = /^(?:an?|the|our|my|their)?\s*((?:[a-z]+ ){0,2}(?:handler|officer|analyst|manager|advis[eo]r|lead|team|person|someone|colleague|underwriter|specialist))\s+(?:decides?|approves?|signs?|checks?|reviews?|confirms?|must|has to|looks?)\b/i;
const FINAL = /^(pay|refund|transfer|release)\b|^open (an?|the|their) account|^send (the|an?) (offer|money|payment)/i;
const known = (s: string) => [AGENT, TOOL, RULES, WAIT, PERSON].some((r) => r.test(s));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function agentFor(s: string) {
  const by: [RegExp, string][] = [[/screen|sanction/i, 'screening'], [/complaint/i, 'complaints'], [/alert/i, 'aml-triage'], [/dispute|chargeback/i, 'disputes'], [/memo|credit/i, 'credit-memo'], [/^(find|look)|owner|director/i, 'registry-lookup']];
  return by.find(([r]) => r.test(s))?.[1] ?? 'document-reader';
}
function toStep(text: string, when?: string): Omit<FlowStep, 'id'> {
  const title = cap(text.replace(/^(an?|the) /i, '')), base = { title, ...(when && { when: cap(when), n: 8 }) };
  const who = text.match(PERSON)?.[1];
  if (who) return { ...base, kind: 'person', does: 'Has 1 working day, then it goes to their manager', by: /^(someone|person|colleague)$/i.test(who) ? 'Team lead' : cap(who), ...(/\bthe rest\b/i.test(text) && { when: 'Anything is left', n: 8 }) };
  if (WAIT.test(text)) return { ...base, kind: 'wait', does: 'Sends one message and waits up to 5 days', by: 'Email' };
  if (RULES.test(text)) return { ...base, kind: 'rules', does: 'The same case always gets the same answer', by: 'Lending rules' };
  if (AGENT.test(text)) return { ...base, kind: 'agent', does: 'Shows where every answer came from', by: agentFor(text) };
  const final = FINAL.test(text);
  const mail = !final && /^(tell|email|notify|inform|reply)|^send (it\b|.*(message|email|reply|letter|answer|confirmation|receipt))/i.test(text);
  const tool = mail ? 'mail' : /^open .*account/i.test(text) ? 'core-open' : final && !/offer/i.test(text) ? 'core-pay' : /offer|contract|agreement/i.test(text) ? 'sign' : 'core-update';
  return { ...base, kind: 'tool', does: 'Uses the exact values from the steps before', by: mail ? 'Outlook' : tool === 'sign' ? 'Scrive' : 'Core Banking', tool, ...(final && { final }) };
}
/** One sentence to steps. "If a, do b and c" gives two steps with the same condition. */
export function readSentence(text: string): Omit<FlowStep, 'id'>[] {
  const side = /^(at the same time|meanwhile|side by side|in parallel)\b/i.test(text.trim());
  let s = text.trim().replace(/^(at the same time|meanwhile|side by side|in parallel)[,\s]+/i, '').replace(/^(please|first|then|next|finally|also)[,\s]+/i, '').replace(/^(we|you|aura|it) (?=[a-z])/i, '').replace(/^add (?:a )?step (?:to|that|where)\s+/i, ''), when: string | undefined;
  const lead = s.match(/^(?:if|when|once|after)\s+(.+?),(?!\d)\s*(?:then\s+)?(.+)$/i), tail = s.match(/^(.+?)\s+(?:if|when)\s+(.+)$/i);
  let onlyLast = false;
  if (lead) [, when, s] = lead; else if (/^otherwise[,\s]+/i.test(s)) { when = 'none of that is true'; s = s.replace(/^otherwise[,\s]+/i, ''); } else if (tail) { [, s, when] = tail; onlyLast = true; }
  // Split at commas and "and", but only where a new action starts: "read the name and address" is one step.
  const parts = s.split(/(,(?!\d)\s*(?:and\s+then\s+|and\s+|then\s+)?|\s+and\s+then\s+|\s+and\s+|\s+then\s+)/i), out = [parts[0]];
  for (let i = 1; i < parts.length; i += 2) if (known(parts[i + 1])) out.push(parts[i + 1]); else out[out.length - 1] += parts[i] + parts[i + 1];
  return out.map((x) => x.trim()).filter(Boolean).map((x, i, all) => toStep(x, onlyLast && i < all.length - 1 ? undefined : when)).map((x) => (side ? { ...x, with: true } : x));
}

/** One job for one worker, or a route? Says why, so people learn the difference from their own words. */
export function suggest(text: string): { flow: boolean; why: string[] } {
  const lines = text.split(/[.;\n]+/).map((x) => x.trim()).filter(Boolean), steps = lines.flatMap(readSentence);
  const person = steps.some((s) => s.kind === 'person'), action = steps.filter((s) => s.kind === 'tool').length, only = steps.some((s) => s.when) && steps.length > 1;
  const why = [steps.length > 2 && 'Several steps follow each other', person && 'A person decides at a fixed point', action > 0 && steps.length > 1 && 'Something is sent, paid or changed along the way', only && steps.length > 2 && 'Some steps only happen in some cases'].filter((x): x is string => !!x);
  const flow = steps.length > 2 || (steps.length > 1 && (person || action > 1));
  return { flow, why: flow ? why : ['It is one job, with one result', 'How to do it can differ from case to case', 'One worker can do it from start to finish'] };
}

const BY_HAND = 'Someone starts it by hand';
export function readText(text: string): FlowIdea {
  const sentences = text.split(/[.;\n]+/).map((s) => s.trim()).filter(Boolean);
  const first = sentences[0]?.match(/^(?:when(?:ever)?|once|after|as soon as|every time|if)\s+((?:[^,]|,(?=\d))+)(?:,\s*(?:then\s+)?(.*))?$/i);
  if (first) sentences.splice(0, 1, ...(first[2] ? [first[2]] : []));
  // "Every Monday, collect the reports"
  const timed = first ? null : sentences[0]?.match(/^(every (?:working )?(?:day|week|month|quarter|year|hour|morning|evening|night|[a-z]+day))\b[,\s]*(.*)$/i);
  if (timed) sentences.splice(0, 1, ...(timed[2] ? [timed[2]] : []));
  const began = first ?? timed, trigger = began && cap(began[1]);
  const steps: FlowStep[] = sentences.flatMap(readSentence).map((s, i) => ({ id: `own-${i + 1}`, ...s }));
  const hasPerson = steps.some((s) => s.kind === 'person');
  if (steps.length) {
    if (!hasPerson) { const f = steps.findIndex((s) => s.final); steps.splice(f < 0 ? steps.length - 1 : f, 0, person('Sees everything found so far')); }
    // An agent has to read something before anyone can tell what is missing.
    if (steps[0].kind === 'agent' && !steps[1]?.with) steps.splice(1, 0, missing(4, steps[0].id)); else steps.unshift(missing(4));
  }
  const at = steps.findLast((s) => s.kind === 'agent' || s.kind === 'rules')?.id ?? 'missing';
  return {
    id: 'own', name: trigger ? cap(trigger.replace(/^(an?|the) /i, '')) : 'My SmartFlow', noun: 'cases', goal: text,
    starts: trigger ? [trigger, BY_HAND] : [BY_HAND, 'It runs every morning'], missing: 'Ask for what is missing',
    person: { role: 'Team lead', whens: hasPerson || !steps.length ? [] : [['Every time', 40], ['Only when unsure', 5], ['Never', 0]] },
    steps: [start('Starts a new case'), ...steps],
    stopped: 0, signer: ['Sofia Brandt', 'Retail'], rule: 'When two sources disagree, it always goes to a person.',
    misses: [{ who: 'Case 2291', want: 'Asked for more', got: 'Finished it', why: 'Two sources gave different answers. Nothing said what to do then.', at }, { who: 'Case 2307', want: 'Finished it', got: 'Asked a person', why: 'One date was hard to read, so it was unsure.', at }],
  };
}
