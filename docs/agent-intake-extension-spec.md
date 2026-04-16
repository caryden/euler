# Euler Agent Intake Extension Spec

## Purpose

`agent-intake` is a pi-native extension for Euler that guides a structured requirements interview and produces reusable project documents.

The extension exists to help define Euler before building it. Instead of collecting ad hoc notes in chat, it should gather answers in a consistent, reviewable, resumable flow and export them into project documentation.

This extension is intended for:
- a single primary user
- local-first development
- privacy- and security-conscious design
- iterative refinement over time

## Why this exists

Euler is a personal agent built for one person and one set of needs. That means generic agent setup flows are not enough. We need a way to:
- capture real workflows and constraints
- make privacy and security boundaries explicit
- keep design focused on ease of use
- turn interview answers into implementation artifacts

The extension should feel like a lightweight design partner, not a generic survey form.

## Design principles

1. **Pi-native**
   - Built as a pi extension, not a separate app.
   - Usable through slash commands and custom TUI interactions.
   - Compatible with project-local extension loading.

2. **Local-first**
   - No network access required.
   - No data leaves the machine.
   - Exported files are written locally into the repo.

3. **Secure by default**
   - No silent external sync.
   - No hidden persistence outside session and explicit export targets.
   - Clear review step before writing docs.

4. **Low-friction**
   - Structured enough to be useful.
   - Flexible enough to allow freeform nuance.
   - Easy to resume after interruption.

5. **Artifact-driven**
   - The interview should produce durable markdown docs.
   - Outputs should be usable as inputs for later architecture and implementation planning.

## Primary goals

The v1 extension should:
- guide a phased requirements interview
- collect structured answers across key sections
- support a mix of constrained and freeform responses
- save and resume progress
- allow section review and revision
- export a polished requirements document
- export a question flow / intake design reference

## Non-goals

The v1 extension should not:
- perform autonomous research on the web
- call external APIs
- infer sensitive policy choices without user confirmation
- auto-generate architecture decisions without clearly labeling them as recommendations
- become a full project-management system
- replace normal conversation with the agent

## Target outputs

The extension should be able to generate at least:
- `docs/requirements.md`
- `docs/agent-intake-summary.md` or equivalent transient summary output

Later versions may also generate:
- `docs/privacy-model.md`
- `docs/security-policy.md`
- `docs/model-routing.md`
- `docs/mvp-plan.md`

## Command surface

### Primary command

- `/agent-intake`
  - Launch a new intake session or continue the current one.

### Secondary commands

- `/agent-intake resume`
  - Resume from the current incomplete section.
- `/agent-intake review`
  - Review completed answers by section.
- `/agent-intake edit`
  - Re-open a chosen section for changes.
- `/agent-intake summary`
  - Show a compact summary of current answers.
- `/agent-intake export`
  - Generate markdown output files.
- `/agent-intake reset`
  - Clear saved intake state after confirmation.

## User experience

### Flow

The user should move through a sequence of sections:
1. purpose and identity
2. use cases
3. privacy and trust
4. security and permissions
5. models and routing
6. memory and personalization
7. interface and usability
8. integrations
9. non-goals
10. MVP and roadmap

Each section should:
- present a focused set of questions
- allow short and long answers
- allow selecting from recommended defaults
- end with a review/confirm step

### Interaction style

Use a custom TUI flow inspired by `questionnaire.ts`, but adapted for requirements work.

The UI should support:
- section navigation
- mixed question types
- review before save
- cancel without losing previously saved sections
- marking items as undecided

### Recommended defaults

The extension should offer opinionated defaults aligned with Euler's goals:
- single-user only
- local-first routing
- approval before frontier escalation on sensitive data
- diff-before-write for file edits
- network disabled by default
- no messages, purchases, or irreversible external actions
- long-term memory only with approval
- protected secrets and system paths
- auditability as a first-class concern

The user should be able to accept defaults, customize them, or defer decisions.

## Question model

The extension should support these question types:
- single-select
- multi-select
- short text
- long text
- yes/no
- ranked priorities
- trust tier assignment
- review/confirm

### Trust tier type

Euler specifically needs a privacy-aware classification mechanism. The extension should support assigning categories such as:
- `local_only`
- `local_preferred`
- `frontier_with_approval`
- `frontier_allowed`
- `undecided`

This should be usable for:
- data classes
- workflows
- integrations
- memory types

## Data model

Suggested v1 state shape:

```ts
interface AgentIntakeState {
  version: 1;
  projectName: string;
  projectCodename?: string;
  startedAt: number;
  updatedAt: number;
  currentSectionId: string;
  completedSectionIds: string[];
  sections: Record<string, SectionAnswer>;
}

interface SectionAnswer {
  status: "not_started" | "in_progress" | "completed" | "needs_review";
  answers: Record<string, unknown>;
  notes?: string;
  completedAt?: number;
}
```

## Persistence strategy

Use session-aware persistence first.

Recommended approach:
- keep active state in memory
- persist durable state with `pi.appendEntry()`
- reconstruct from session entries on `session_start`
- support explicit export to markdown files

Important behavior:
- progress should survive reload and resume
- exported docs should be generated from current structured state
- reset should require confirmation

## Export behavior

### v1 export

`/agent-intake export` should generate a polished requirements doc.

Recommended output path:
- `docs/requirements.md`

Optional v1 secondary output:
- `docs/agent-intake-question-flow.md` as a static reference if not already present

### Export format goals

The generated requirements document should include:
- title and metadata
- executive summary
- goals
- primary use cases
- privacy model
- security model
- model routing requirements
- memory requirements
- UX requirements
- integrations
- non-goals
- MVP scope
- open questions

The export should distinguish between:
- explicit user decisions
- undecided items
- extension recommendations

## Suggested file layout

```text
.pi/extensions/agent-intake/
  index.ts
  questions.ts
  schema.ts
  state.ts
  export.ts
  ui.ts
```

### Module responsibilities

- `index.ts`
  - register commands, events, and top-level orchestration
- `questions.ts`
  - section definitions and question metadata
- `schema.ts`
  - types and validation helpers
- `state.ts`
  - persistence and reconstruction
- `export.ts`
  - markdown generation
- `ui.ts`
  - reusable custom TUI helpers

## Suggested implementation approach

### Phase 1: functional MVP

Build a minimal but useful version with:
- `/agent-intake`
- section-by-section interview flow
- persistent structured state
- `/agent-intake review`
- `/agent-intake export`
- requirements markdown generation

### Phase 2: better navigation and branching

Add:
- section chooser
- answer editing
- conditional follow-up questions
- ranking / priority interactions
- clearer undecided handling

### Phase 3: project design acceleration

Add:
- generated security policy draft
- generated model routing draft
- generated MVP build plan
- diffing between interview revisions

## Risks and constraints

### Risks
- Overbuilding the intake extension before Euler itself exists
- Making the flow too rigid for nuanced personal requirements
- Capturing too much detail too early
- Mixing recommendations with actual decisions

### Constraints
- Must work in pi interactive mode
- Should degrade gracefully in non-interactive contexts
- Must not depend on external services
- Should keep code understandable and maintainable

## Success criteria

The extension is successful if it helps produce a requirements document that is:
- specific to Carl's actual needs
- explicit about privacy and security boundaries
- directly useful for implementation planning
- easy to revisit as Euler evolves

## Initial recommendation for Euler

Euler should use this intake extension as the first project-specific extension in the repo.

That makes the repo self-describing:
- the extension gathers the requirements
- the docs preserve them
- later extensions can build on the same assumptions
