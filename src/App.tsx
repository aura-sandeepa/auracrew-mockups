import type { ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { Shell } from './ui/Shell';
import { Home } from './screens/Home';
import { InboxScreen } from './screens/Inbox';
import { TaskScreen, TasksScreen } from './screens/Tasks';
import { AgentsScreen } from './screens/Agents';
import { Choose } from './screens/Choose';
import { NewAgent } from './screens/NewAgent';
import { NewFlow } from './screens/NewFlow';
import { AgentScreen } from './screens/Agent';
import { SmartFlowsScreen, Studio } from './screens/SmartFlows';
import { ConnectionScreen } from './screens/Connections';
import { KnowledgeScreen, SkillsScreen } from './screens/Context';
import { ArtifactScreen, ArtifactsScreen, BrowserScreen } from './screens/Artifacts';
import { KnowledgeNew } from './screens/KnowledgeNew';
import { AuditScreen } from './screens/Control';
import { Governance } from './screens/Governance';
import { NewGuardrail } from './screens/NewGuardrail';
import { Monitoring, RunScreen } from './screens/Monitoring';
import { LlmGateway, ToolGateway } from './screens/Gateways';
import { AgentGateway } from './screens/AgentGateway';
import { SettingsScreen } from './screens/Settings';

/** Pages that became a tab somewhere else. */
const MOVED = { '/atlas': '/governance/map', '/guardrails': '/governance/guardrails', '/evaluations': '/monitoring/quality', '/usage': '/llm-gateway/budgets', '/settings/models': '/llm-gateway/models' };

/** Connections are the first page of the Tool gateway. An old address keeps what came after the question mark. */
function Moved({ to }: { to: string }) {
  return <Navigate to={to + useLocation().search} replace />;
}

/** Only one agent and one SmartFlow are drawn. Any other shows that one's content, and says so. */
function Example({ drawn, name, to, children }: { drawn: string; name: string; to: string; children: ReactNode }) {
  if (useParams().id === drawn) return children;
  return (
    <div className="flex h-full flex-col">
      <p role="note" className="shrink-0 border-b border-line bg-brandwash px-5 py-2 text-sm text-ink2">Mockup: the details below are {name}’s, shown as an example. <Link to={to} className="font-medium text-brandink hover:underline">Open {name}</Link></p>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

export function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/home" element={<Home />} />
        <Route path="/inbox" element={<InboxScreen />} />
        <Route path="/tasks" element={<TasksScreen />} />
        <Route path="/tasks/:id" element={<TaskScreen />} />
        <Route path="/new" element={<Choose />} />
        <Route path="/agents" element={<AgentsScreen />} />
        <Route path="/agents/new" element={<Navigate to="/agents/new/build" replace />} />
        <Route path="/agents/new/:step" element={<NewAgent />} />
        <Route path="/agents/:id/:tab" element={<Example drawn="credit-memo" name="Credit Memo" to="/agents/credit-memo/overview"><AgentScreen /></Example>} />
        <Route path="/smartflows" element={<SmartFlowsScreen />} />
        <Route path="/smartflows/new" element={<Navigate to="/smartflows/new/build" replace />} />
        <Route path="/smartflows/new/:step" element={<NewFlow />} />
        <Route path="/smartflows/:id" element={<Example drawn="sme-credit" name="SME credit decision" to="/smartflows/sme-credit"><Studio /></Example>} />
        <Route path="/connections" element={<Moved to="/tool-gateway/connections" />} />
        <Route path="/connections/:id" element={<ConnectionScreen />} />
        <Route path="/skills" element={<SkillsScreen />} />
        <Route path="/knowledge" element={<KnowledgeScreen />} />
        <Route path="/knowledge/new" element={<KnowledgeNew />} />
        <Route path="/artifacts" element={<ArtifactsScreen />} />
        <Route path="/artifacts/:id" element={<ArtifactScreen />} />
        <Route path="/browser" element={<BrowserScreen />} />
        <Route path="/governance" element={<Navigate to="/governance/overview" replace />} />
        <Route path="/governance/:tab" element={<Governance />} />
        <Route path="/governance/guardrails/new" element={<NewGuardrail />} />
        <Route path="/monitoring" element={<Navigate to="/monitoring/now" replace />} />
        <Route path="/monitoring/run" element={<RunScreen />} />
        <Route path="/monitoring/:tab" element={<Monitoring />} />
        <Route path="/tool-gateway" element={<Navigate to="/tool-gateway/connections" replace />} />
        <Route path="/tool-gateway/:tab" element={<ToolGateway />} />
        <Route path="/llm-gateway" element={<Navigate to="/llm-gateway/models" replace />} />
        <Route path="/llm-gateway/:tab" element={<LlmGateway />} />
        <Route path="/agent-gateway" element={<Navigate to="/agent-gateway/teams" replace />} />
        <Route path="/agent-gateway/:tab" element={<AgentGateway />} />
        {Object.entries(MOVED).map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
        <Route path="/audit" element={<AuditScreen />} />
        <Route path="/settings/:tab" element={<SettingsScreen />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </Shell>
  );
}
