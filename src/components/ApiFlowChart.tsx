import React, { useState } from 'react';
import {
  MousePointerClick,
  Send,
  DoorOpen,
  Brain,
  Database,
  CheckCircle2,
  ArrowDown,
  ChevronRight,
  RotateCcw,
  Sparkles,
  TerminalSquare,
  Box,
} from 'lucide-react';

export type FlowDiagramKind = 'rest-api' | 'connect-api' | 'java-core';

interface FlowStep {
  id: string;
  number: number;
  title: string;
  kidSummary: string;
  everydayExample: string;
  codeTag: string;
  icon: React.FC<{ className?: string; style?: React.CSSProperties }>;
}

const REST_API_STEPS: FlowStep[] = [
  {
    id: 'client',
    number: 1,
    title: 'User Clicks a Button',
    kidSummary:
      'Someone uses your website or Postman and clicks a button like "Add Student" or "Load List".',
    everydayExample: 'Like writing your order on a restaurant menu card.',
    codeTag: 'Browser / Postman',
    icon: MousePointerClick,
  },
  {
    id: 'request',
    number: 2,
    title: 'Request Travels to the Server',
    kidSummary:
      'The browser sends a message to a web address (/api/students) with an action word: GET, POST, PUT, or DELETE.',
    everydayExample: 'Like a waiter carrying your order slip into the kitchen.',
    codeTag: 'HTTP GET / POST + JSON',
    icon: Send,
  },
  {
    id: 'controller',
    number: 3,
    title: 'Controller Opens the Front Door',
    kidSummary:
      'Spring Boot catches the address using @RestController, reads your JSON (@RequestBody) or ID (@PathVariable), and hands it over.',
    everydayExample: 'Like the kitchen manager reading your order slip aloud.',
    codeTag: '@RestController + @GetMapping / @PostMapping',
    icon: DoorOpen,
  },
  {
    id: 'service',
    number: 4,
    title: 'Service Checks the Rules',
    kidSummary:
      'Your Java logic checks rules—like "Is the email empty?" or "Does this student already exist?" before saving.',
    everydayExample: 'Like the chef checking if you have any allergies before cooking.',
    codeTag: '@Service (Java Rules)',
    icon: Brain,
  },
  {
    id: 'database',
    number: 5,
    title: 'Database Saves or Finds Data',
    kidSummary:
      'The Repository talks to MySQL to save the new row, update it, delete it, or fetch the list.',
    everydayExample: 'Like checking the pantry or writing the order into the main ledger.',
    codeTag: '@Repository / MySQL',
    icon: Database,
  },
  {
    id: 'response',
    number: 6,
    title: 'Reply Goes Back as JSON + Status',
    kidSummary:
      'Spring sends back a status number (200 OK, 201 Created, or 404 Not Found) plus clean JSON so the screen updates.',
    everydayExample: 'Like the waiter bringing your food back to your table with a smile!',
    codeTag: '200 OK / 201 Created + JSON',
    icon: CheckCircle2,
  },
];

const CONNECT_API_STEPS: FlowStep[] = [
  {
    id: 'ask',
    number: 1,
    title: 'Your App Sends a Question',
    kidSummary:
      'The user types a prompt (or asks for weather/AI help) on the frontend and sends it to your Spring Boot backend.',
    everydayExample: 'Like asking your teacher a question in class.',
    codeTag: 'POST /api/ai/ask',
    icon: MousePointerClick,
  },
  {
    id: 'guard',
    number: 2,
    title: 'Your Backend Hides Secret Keys',
    kidSummary:
      'Your Java server adds your secret API key safely on the server side so hackers in the browser can never steal it.',
    everydayExample: 'Like keeping your house key in your own pocket instead of taping it outside.',
    codeTag: 'System.getenv("GEMINI_API_KEY")',
    icon: DoorOpen,
  },
  {
    id: 'prepare',
    number: 3,
    title: 'Java Packs Headers & JSON Body',
    kidSummary:
      'Java builds a clean JSON package and adds headers (Content-Type: application/json) before calling the outside API.',
    everydayExample: 'Like putting a letter in an envelope with the stamp and address.',
    codeTag: 'HttpHeaders + JSON Body',
    icon: Send,
  },
  {
    id: 'call',
    number: 4,
    title: 'Java Calls the External API',
    kidSummary:
      'Your Spring Boot backend uses an HTTP client (RestTemplate / WebClient) to send the request over the internet.',
    everydayExample: 'Like your phone calling a friend across town.',
    codeTag: 'RestTemplate / HttpClient',
    icon: Sparkles,
  },
  {
    id: 'parse',
    number: 5,
    title: 'External API Replies Back',
    kidSummary:
      'The outside server (like an AI service) sends back a JSON answer. Java reads the useful text out of it.',
    everydayExample: 'Like hearing the answer and writing down the best part.',
    codeTag: 'JSON Response -> Java Object',
    icon: Brain,
  },
  {
    id: 'deliver',
    number: 6,
    title: 'Your Backend Replies to Frontend',
    kidSummary:
      'Your controller returns a simple, clean JSON reply to your React website so the user sees the answer right away.',
    everydayExample: 'Like sharing the finished answer back with your friend.',
    codeTag: '200 OK + Clean Reply',
    icon: CheckCircle2,
  },
];

const JAVA_CORE_STEPS: FlowStep[] = [
  {
    id: 'input',
    number: 1,
    title: 'Store Values in Boxes',
    kidSummary:
      'First, put your words, numbers, or lists into named Java boxes (variables or objects).',
    everydayExample: 'Like putting toys into labeled boxes before you play.',
    codeTag: 'String, int, ArrayList, Class',
    icon: Box,
  },
  {
    id: 'think',
    number: 2,
    title: 'Java Runs Your Steps in Order',
    kidSummary:
      'Java reads your main() method from top to bottom—checking if/else rules, running loops, or calling methods.',
    everydayExample: 'Like following a cooking recipe step 1, step 2, step 3.',
    codeTag: 'main() / if / for / methods',
    icon: Brain,
  },
  {
    id: 'output',
    number: 3,
    title: 'Show Result in Terminal',
    kidSummary:
      'Finally, System.out.println(...) prints your finished answer cleanly so you can test and verify it.',
    everydayExample: 'Like writing your final math answer on the chalkboard.',
    codeTag: 'System.out.println(...)',
    icon: TerminalSquare,
  },
];

interface ApiFlowChartProps {
  defaultKind?: FlowDiagramKind;
  compact?: boolean;
  onOpenFullChart?: () => void;
}

export const ApiFlowChart: React.FC<ApiFlowChartProps> = ({
  defaultKind = 'rest-api',
  compact = false,
  onOpenFullChart,
}) => {
  const [kind, setKind] = useState<FlowDiagramKind>(defaultKind);
  const [lastDefault, setLastDefault] = useState(defaultKind);
  const [activeStepIdx, setActiveStepIdx] = useState(0);

  if (defaultKind !== lastDefault) {
    setLastDefault(defaultKind);
    setKind(defaultKind);
    setActiveStepIdx(0);
  }

  const steps =
    kind === 'connect-api'
      ? CONNECT_API_STEPS
      : kind === 'java-core'
        ? JAVA_CORE_STEPS
        : REST_API_STEPS;

  const safeIdx = Math.min(activeStepIdx, steps.length - 1);
  const activeStep = steps[safeIdx];

  return (
    <div
      className="rounded-lg border overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-secondary)',
        borderColor: 'var(--border-color)',
      }}
    >
      {/* Header & Switcher */}
      <div
        className="px-3 py-2 border-b flex items-center justify-between gap-2 flex-wrap"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setKind('rest-api');
              setActiveStepIdx(0);
            }}
            className="px-2 py-1 rounded text-[11px] font-semibold cursor-pointer"
            style={{
              backgroundColor: kind === 'rest-api' ? 'var(--accent-soft)' : 'transparent',
              color: kind === 'rest-api' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            REST API Flow
          </button>
          <button
            type="button"
            onClick={() => {
              setKind('connect-api');
              setActiveStepIdx(0);
            }}
            className="px-2 py-1 rounded text-[11px] font-semibold cursor-pointer"
            style={{
              backgroundColor: kind === 'connect-api' ? 'var(--accent-soft)' : 'transparent',
              color: kind === 'connect-api' ? 'var(--accent)' : 'var(--text-secondary)',
            }}
          >
            Connecting External API
          </button>
          {defaultKind === 'java-core' && (
            <button
              type="button"
              onClick={() => {
                setKind('java-core');
                setActiveStepIdx(0);
              }}
              className="px-2 py-1 rounded text-[11px] font-semibold cursor-pointer"
              style={{
                backgroundColor: kind === 'java-core' ? 'var(--accent-soft)' : 'transparent',
                color: kind === 'java-core' ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              Java Flow
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveStepIdx(0)}
            title="Restart walkthrough"
            className="p-1 rounded cursor-pointer hover:opacity-80"
            style={{ color: 'var(--text-secondary)' }}
          >
            <RotateCcw className="w-3 h-3" />
          </button>
          {compact && onOpenFullChart && (
            <button
              type="button"
              onClick={onOpenFullChart}
              className="px-2 py-0.5 rounded border text-[11px] font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--accent)',
              }}
            >
              Larger View
            </button>
          )}
        </div>
      </div>

      {/* Interactive Step-by-Step Visual Flow */}
      <div className={compact ? 'p-3 space-y-2.5' : 'p-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-start'}>
        {/* Vertical Flow Chain */}
        <div className="space-y-1">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const isActive = idx === safeIdx;
            const isPast = idx < safeIdx;
            return (
              <React.Fragment key={step.id}>
                <button
                  type="button"
                  onClick={() => setActiveStepIdx(idx)}
                  className="w-full px-2.5 py-2 rounded-md border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isActive ? 'var(--accent-soft)' : 'var(--bg-panel)',
                    borderColor: isActive
                      ? 'var(--accent)'
                      : isPast
                        ? 'var(--success)'
                        : 'var(--border-color)',
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-5 h-5 rounded text-[11px] font-bold flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: isActive
                          ? 'var(--accent)'
                          : isPast
                            ? 'var(--success-soft)'
                            : 'var(--bg-secondary)',
                        color: isActive
                          ? '#FFFFFF'
                          : isPast
                            ? 'var(--success)'
                            : 'var(--text-secondary)',
                      }}
                    >
                      {step.number}
                    </span>
                    <Icon
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: isActive ? 'var(--accent)' : 'var(--text-secondary)' }}
                    />
                    <span
                      className="text-xs font-semibold truncate"
                      style={{ color: isActive ? 'var(--accent)' : 'var(--text-primary)' }}
                    >
                      {step.title}
                    </span>
                  </div>
                  <span
                    className="text-[10.5px] font-mono shrink-0 hidden sm:inline"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {step.codeTag}
                  </span>
                </button>
                {idx < steps.length - 1 && (
                  <div className="flex justify-center py-0.5">
                    <ArrowDown
                      className="w-3 h-3"
                      style={{ color: idx < safeIdx ? 'var(--success)' : 'var(--text-secondary)' }}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Active Step Kid-Friendly Explanation Card */}
        <div
          className="p-3 rounded-lg border space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-panel)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold" style={{ color: 'var(--accent)' }}>
              Step {activeStep.number} of {steps.length}: {activeStep.title}
            </span>
          </div>

          <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--text-primary)' }}>
            {activeStep.kidSummary}
          </p>

          <div
            className="p-2 rounded border text-[11.5px]"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-secondary)',
            }}
          >
            <strong style={{ color: 'var(--text-primary)' }}>Real-life picture: </strong>
            {activeStep.everydayExample}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="font-mono text-[11px]" style={{ color: 'var(--accent)' }}>
              {activeStep.codeTag}
            </span>
            <button
              type="button"
              onClick={() => setActiveStepIdx((prev) => (prev + 1) % steps.length)}
              className="px-2.5 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
            >
              <span>{safeIdx === steps.length - 1 ? 'Start Over' : 'Next Step'}</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
