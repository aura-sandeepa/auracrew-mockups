/** Every mockup frame on the board. `path` is the route it shows. */
export interface Frame { name: string; path: string; w?: number; h?: number }
export interface Flow { name: string; note: string; frames: Frame[] }

const phone = { w: 390, h: 844 };

/** The main screens, each drawn loading, empty and with something wrong. Names say what is special about the state. */
const MAIN: [name: string, path: string, empty: string, error: string][] = [
  ['Home', '/home', 'first day', 'one part failed'],
  ['Inbox', '/inbox?item=offer', 'all decided', 'approval not saved'],
  ['Tasks', '/tasks', 'none yet', 'list did not load'],
  ['Agents', '/agents', 'none yet', 'status is old'],
  ['SmartFlows', '/smartflows', 'none yet', 'offline'],
  ['Skills', '/skills', 'none yet', 'one skill failed'],
  ['Knowledge', '/knowledge', 'none yet', 'no access'],
  ['Connections', '/connections', 'none yet', 'sign-in refused'],
  ['Artifacts', '/artifacts', 'none yet', 'refresh failed'],
];
const inState = (state: string, label: (m: (typeof MAIN)[number]) => string): Frame[] =>
  MAIN.map((m) => ({ name: `${m[0]}: ${label(m)}`, path: `${m[1]}${m[1].includes('?') ? '&' : '?'}state=${state}` }));

export const FLOWS: Flow[] = [
  { name: 'Work', note: 'Start the day, ask Aura, decide what only a person can', frames: [
    { name: 'Home', path: '/home' },
    { name: 'Command menu', path: '/home?menu=1' },
    { name: 'Inbox: approval', path: '/inbox' },
    { name: 'Inbox: takeover', path: '/inbox?item=login' },
    { name: 'Task: agents at work', path: '/tasks/fjordline' },
    { name: 'Tasks', path: '/tasks' },
    { name: 'Phone: home', path: '/home', ...phone },
    { name: 'Phone: approval', path: '/inbox?item=offer', ...phone },
  ] },
  { name: 'Build an agent', note: 'From a goal in plain words to a mandate the bank can sign', frames: [
    { name: 'Agent or SmartFlow?', path: '/new' },
    { name: 'Agents', path: '/agents' },
    { name: 'New agent 1: describe', path: '/agents/new/describe' },
    { name: 'New agent 2: set up', path: '/agents/new/setup' },
    { name: 'New agent 2: add a tool', path: '/agents/new/setup?pick=1' },
    { name: 'New agent 2: model', path: '/agents/new/setup?part=model' },
    { name: 'New agent 2: memory', path: '/agents/new/setup?part=memory' },
    { name: 'New agent 3: test', path: '/agents/new/test' },
    { name: 'New agent 4: go live', path: '/agents/new/launch' },
    { name: 'Agent: how it connects', path: '/agents/credit-memo/overview' },
    { name: 'Agent: knowledge', path: '/agents/credit-memo/overview?part=knowledge' },
    { name: 'Agent: memory', path: '/agents/credit-memo/overview?part=memory' },
    { name: 'Agent: mandate', path: '/agents/credit-memo/mandate' },
    { name: 'Agent: performance', path: '/agents/credit-memo/performance' },
    { name: 'Agent: improve', path: '/agents/credit-memo/improve' },
  ] },
  { name: 'Build a SmartFlow', note: 'From a sentence to a route that can split, wait, go back and stop', frames: [
    { name: 'SmartFlows', path: '/smartflows' },
    { name: 'New SmartFlow 1: describe', path: '/smartflows/new/describe' },
    { name: 'New SmartFlow 2: the route', path: '/smartflows/new/route' },
    { name: 'New SmartFlow 2: the route as a map', path: '/smartflows/new/route?view=map' },
    { name: 'New SmartFlow 3: test', path: '/smartflows/new/test' },
    { name: 'New SmartFlow 4: go live', path: '/smartflows/new/launch' },
    { name: 'Phone: the route', path: '/smartflows/new/route', ...phone },
    { name: 'Studio: design', path: '/smartflows/sme-credit' },
    { name: 'Studio: live run', path: '/smartflows/sme-credit?run=1' },
  ] },
  { name: 'Tools and context', note: 'What agents can reach, know and produce', frames: [
    { name: 'Connections', path: '/connections' },
    { name: 'Connection: Core Banking', path: '/connections/core' },
    { name: 'Skills', path: '/skills' },
    { name: 'Knowledge', path: '/knowledge' },
    { name: 'Connect knowledge', path: '/knowledge/new' },
    { name: 'Artifacts', path: '/artifacts' },
    { name: 'Artifact: live page', path: '/artifacts/sme-pipeline' },
    { name: 'Browser session', path: '/browser' },
  ] },
  { name: 'Governance', note: 'Who agreed to what, the rules, and the proof', frames: [
    { name: 'Governance: overview', path: '/governance/overview' },
    { name: 'Guardrails', path: '/governance/guardrails' },
    { name: 'New guardrail', path: '/governance/guardrails/new' },
    { name: 'Risk levels', path: '/governance/risk' },
    { name: 'Evidence', path: '/governance/evidence' },
    { name: 'Map of all agents', path: '/governance/map' },
    { name: 'Audit trail', path: '/audit' },
    { name: 'Settings: access', path: '/settings/access' },
  ] },
  { name: 'Gateways', note: 'One place for every tool, one for every AI model, and the same checks on every call', frames: [
    { name: 'Tool gateway: all tools', path: '/tool-gateway/catalog' },
    { name: 'Tool gateway: connect Signicat', path: '/tool-gateway/catalog?connect=signicat' },
    { name: 'Tool gateway: add an MCP server', path: '/tool-gateway/catalog?add=mcp' },
    { name: 'Tool gateway: calls', path: '/tool-gateway/calls' },
    { name: 'Tool gateway: one call held', path: '/tool-gateway/calls?call=offer' },
    { name: 'Tool gateway: one call refused', path: '/tool-gateway/calls?call=block' },
    { name: 'Tool gateway: limits', path: '/tool-gateway/tools' },
    { name: 'LLM gateway: providers and models', path: '/llm-gateway/models' },
    { name: 'LLM gateway: connect Anthropic', path: '/llm-gateway/models?connect=anthropic' },
    { name: 'LLM gateway: calls', path: '/llm-gateway/calls' },
    { name: 'LLM gateway: hidden order found', path: '/llm-gateway/calls?call=inject' },
    { name: 'LLM gateway: budgets', path: '/llm-gateway/budgets' },
    { name: 'Apps and keys', path: '/llm-gateway/apps' },
    { name: 'Phone: one call held', path: '/tool-gateway/calls?call=offer', ...phone },
  ] },
  { name: 'Monitoring', note: 'From an alert to the run, the cause and the fix', frames: [
    { name: 'Monitoring: now', path: '/monitoring/now' },
    { name: 'One run: what went wrong', path: '/monitoring/run' },
    { name: 'One run: four agents', path: '/monitoring/run?id=fjordline' },
    { name: 'Quality', path: '/monitoring/quality' },
    { name: 'Alerts', path: '/monitoring/alerts' },
    { name: 'Incidents', path: '/monitoring/incidents' },
    { name: 'Phone: monitoring', path: '/monitoring/now', ...phone },
  ] },
  { name: 'Loading', note: 'The shape of the screen first, so nothing jumps', frames: inState('loading', () => 'loading') },
  { name: 'Empty', note: 'What the screen is for, and the first thing to do', frames: inState('empty', (m) => m[2]) },
  { name: 'Error', note: 'What failed, what is still true, what to do', frames: inState('error', (m) => m[3]) },
];
