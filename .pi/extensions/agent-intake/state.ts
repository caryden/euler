import type { ExtensionAPI, ExtensionContext } from "@mariozechner/pi-coding-agent";
import { INTAKE_SECTIONS } from "./questions";
import type { AgentIntakeState, IntakeSnapshotEntry, SectionAnswer } from "./schema";

const ENTRY_TYPE = "agent-intake-state";

function defaultSectionAnswers(): Record<string, SectionAnswer> {
  return Object.fromEntries(
    INTAKE_SECTIONS.map((section) => [
      section.id,
      {
        status: "not_started",
        answers: {},
      } satisfies SectionAnswer,
    ]),
  );
}

export function createInitialState(projectName: string): AgentIntakeState {
  return {
    version: 1,
    projectName,
    startedAt: Date.now(),
    updatedAt: Date.now(),
    currentSectionId: INTAKE_SECTIONS[0]?.id ?? "identity-purpose",
    completedSectionIds: [],
    sections: defaultSectionAnswers(),
  };
}

export function loadState(ctx: ExtensionContext): AgentIntakeState | undefined {
  let latest: AgentIntakeState | undefined;

  for (const entry of ctx.sessionManager.getBranch()) {
    if (entry.type !== "custom" || entry.customType !== ENTRY_TYPE) continue;
    const data = entry.data as IntakeSnapshotEntry | undefined;
    if (!data || data.kind !== "snapshot" || !data.state) continue;
    latest = data.state;
  }

  return latest;
}

export function saveState(pi: ExtensionAPI, state: AgentIntakeState) {
  state.updatedAt = Date.now();
  const snapshot: IntakeSnapshotEntry = {
    kind: "snapshot",
    savedAt: Date.now(),
    state,
  };
  pi.appendEntry(ENTRY_TYPE, snapshot);
}

export function resetState(pi: ExtensionAPI) {
  pi.appendEntry(ENTRY_TYPE, {
    kind: "snapshot",
    savedAt: Date.now(),
    state: undefined,
  });
}

export function nextIncompleteSectionId(state: AgentIntakeState): string {
  const next = INTAKE_SECTIONS.find((section) => state.sections[section.id]?.status !== "completed");
  return next?.id ?? INTAKE_SECTIONS[0]?.id ?? state.currentSectionId;
}

export function markSectionCompleted(state: AgentIntakeState, sectionId: string) {
  const section = state.sections[sectionId];
  if (!section) return;
  section.status = "completed";
  section.completedAt = Date.now();
  if (!state.completedSectionIds.includes(sectionId)) {
    state.completedSectionIds.push(sectionId);
  }
  state.currentSectionId = nextIncompleteSectionId(state);
}

export function markSectionInProgress(state: AgentIntakeState, sectionId: string) {
  const section = state.sections[sectionId];
  if (!section) return;
  section.status = "in_progress";
  state.currentSectionId = sectionId;
}

export function clearState(projectName: string): AgentIntakeState {
  return createInitialState(projectName);
}
