import type { ExtensionCommandContext } from "@mariozechner/pi-coding-agent";
import { BASELINE_RECOMMENDATIONS, INTAKE_SECTIONS } from "./questions";
import type { AgentIntakeState, IntakeQuestion, IntakeSection, QuestionOption, TrustTier } from "./schema";
import { TRUST_TIERS } from "./schema";

function labelForOption(value: string, options?: QuestionOption[]) {
  return options?.find((option) => option.value === value)?.label ?? value;
}

function asArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function stringifyAnswer(value: unknown, question?: IntakeQuestion): string {
  if (value === undefined || value === null || value === "") return "Undecided";
  if (typeof value === "string") return labelForOption(value, question?.options);
  if (Array.isArray(value)) {
    const items = value
      .map((item) => (typeof item === "string" ? labelForOption(item, question?.options ?? question?.suggestedOptions) : String(item)))
      .filter(Boolean);
    return items.length > 0 ? items.join(", ") : "Undecided";
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return "Undecided";
    return entries.map(([key, tier]) => `${key}: ${labelForOption(String(tier), TRUST_TIERS)}`).join("\n");
  }
  return String(value);
}

async function promptSingleSelect(ctx: ExtensionCommandContext, question: IntakeQuestion, current?: unknown) {
  const options = [...(question.options ?? []), { value: "__undecided__", label: "Undecided / skip for now" }];
  const choice = await ctx.ui.select(
    question.prompt,
    options.map((option) => option.label),
  );
  if (choice === undefined) return current;
  const picked = options.find((option) => option.label === choice);
  return picked?.value === "__undecided__" ? undefined : picked?.value;
}

async function promptMultiSelect(ctx: ExtensionCommandContext, question: IntakeQuestion, current?: unknown) {
  const options = question.options ?? [];
  const numbered = options.map((option, index) => `${index + 1}. ${option.label}`).join("\n");
  const existing = asArray(current);
  const initial = existing.length > 0 ? existing.join(", ") : "";
  const answer = await ctx.ui.editor(
    question.prompt,
    `${question.description ? `${question.description}\n\n` : ""}Select one or more options by number or value, separated by commas.\nLeave blank to keep undecided.\n\n${numbered}\n\nCurrent: ${initial}`,
  );
  if (answer === undefined) return current;
  return parseMultiValue(answer, options);
}

async function promptMultiSelectPlusText(ctx: ExtensionCommandContext, question: IntakeQuestion, current?: unknown) {
  const options = question.suggestedOptions ?? [];
  const numbered = options.map((option, index) => `${index + 1}. ${option.label}`).join("\n");
  const existing = asArray(current).join(", ");
  const answer = await ctx.ui.editor(
    question.prompt,
    `Pick suggested items by number or label, and add any custom values separated by commas.\nLeave blank to keep undecided.\n\n${numbered}\n\nCurrent: ${existing}`,
  );
  if (answer === undefined) return current;
  return parseMultiValue(answer, options);
}

function parseMultiValue(value: string, options: QuestionOption[]) {
  const parts = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const mapped = parts.map((part) => {
    const index = Number(part);
    if (Number.isInteger(index) && index >= 1 && index <= options.length) {
      return options[index - 1].value;
    }
    const byLabel = options.find((option) => option.label.toLowerCase() === part.toLowerCase());
    if (byLabel) return byLabel.value;
    const byValue = options.find((option) => option.value.toLowerCase() === part.toLowerCase());
    if (byValue) return byValue.value;
    return part;
  });

  return Array.from(new Set(mapped));
}

async function promptText(ctx: ExtensionCommandContext, question: IntakeQuestion, current?: unknown, multiline: boolean) {
  const initial = typeof current === "string" ? current : "";
  if (multiline) {
    const answer = await ctx.ui.editor(question.prompt, initial || question.description || "");
    if (answer === undefined) return current;
    return answer.trim() || undefined;
  }
  const answer = await ctx.ui.input(question.prompt, initial || question.description || "");
  if (answer === undefined) return current;
  return answer.trim() || undefined;
}

async function promptTrustTierMatrix(ctx: ExtensionCommandContext, question: IntakeQuestion, current?: unknown) {
  const categories = question.suggestedOptions ?? [];
  const existing = typeof current === "object" && current ? (current as Record<string, TrustTier>) : {};
  const result: Record<string, TrustTier> = { ...existing };

  for (const category of categories) {
    const currentLabel = result[category.value] ? labelForOption(result[category.value], TRUST_TIERS) : "Undecided";
    const choice = await ctx.ui.select(
      `${question.prompt}\n\n${category.label} (current: ${currentLabel})`,
      TRUST_TIERS.map((tier) => tier.label),
    );
    if (choice === undefined) continue;
    const picked = TRUST_TIERS.find((tier) => tier.label === choice);
    if (picked) {
      result[category.value] = picked.value as TrustTier;
    }
  }

  return result;
}

export async function ensureBaselineProfile(ctx: ExtensionCommandContext, state: AgentIntakeState) {
  if (state.baseline) return;

  const choice = await ctx.ui.select("Agent Intake baseline profile", [
    "Accept recommended baseline",
    "Customize baseline notes",
    "Skip baseline for now",
  ]);

  if (choice === "Accept recommended baseline") {
    state.baseline = {
      mode: "accepted",
      recommendations: [...BASELINE_RECOMMENDATIONS],
    };
    return;
  }

  if (choice === "Customize baseline notes") {
    const notes = await ctx.ui.editor(
      "Customize baseline profile",
      BASELINE_RECOMMENDATIONS.map((line) => `- ${line}`).join("\n") + "\n\nOverrides / notes:\n",
    );
    state.baseline = {
      mode: "customized",
      recommendations: [...BASELINE_RECOMMENDATIONS],
      customNotes: notes?.trim() || undefined,
    };
    return;
  }

  state.baseline = {
    mode: "skipped",
    recommendations: [...BASELINE_RECOMMENDATIONS],
  };
}

export async function runSectionInterview(
  ctx: ExtensionCommandContext,
  state: AgentIntakeState,
  section: IntakeSection,
): Promise<boolean> {
  const answers = { ...(state.sections[section.id]?.answers ?? {}) };

  await ctx.ui.editor(
    `${section.title}`,
    `Goal: ${section.goal}\n\nThis section has ${section.questions.length} questions. Close the editor or submit to continue.`,
  );

  for (const question of section.questions) {
    const current = answers[question.id];
    let nextValue: unknown;

    switch (question.type) {
      case "single_select":
      case "yes_no":
        nextValue = await promptSingleSelect(ctx, question, current);
        break;
      case "multi_select":
        nextValue = await promptMultiSelect(ctx, question, current);
        break;
      case "multi_select_plus_text":
        nextValue = await promptMultiSelectPlusText(ctx, question, current);
        break;
      case "trust_tier_matrix":
        nextValue = await promptTrustTierMatrix(ctx, question, current);
        break;
      case "short_text":
        nextValue = await promptText(ctx, question, current, false);
        break;
      case "long_text":
      default:
        nextValue = await promptText(ctx, question, current, true);
        break;
    }

    answers[question.id] = nextValue;
  }

  const review = renderSectionReview(section, answers);
  const notes = await ctx.ui.editor(
    `${section.title} review`,
    `${review}\n\nReview prompts:\n${section.reviewPrompt.map((line) => `- ${line}`).join("\n")}\n\nSection notes (optional):\n${state.sections[section.id]?.notes ?? ""}`,
  );

  const confirmed = await ctx.ui.confirm("Save section?", `Save answers for \"${section.title}\"?`);
  if (!confirmed) return false;

  state.sections[section.id] = {
    status: "completed",
    answers,
    notes: extractTrailingNotes(notes),
    completedAt: Date.now(),
  };
  return true;
}

function extractTrailingNotes(reviewEditorText: string | undefined) {
  if (!reviewEditorText) return undefined;
  const marker = "Section notes (optional):\n";
  const index = reviewEditorText.lastIndexOf(marker);
  if (index === -1) return undefined;
  const notes = reviewEditorText.slice(index + marker.length).trim();
  return notes || undefined;
}

export function renderSectionReview(section: IntakeSection, answers: Record<string, unknown>) {
  const lines = [`# ${section.title}`, "", `Goal: ${section.goal}`, ""];
  for (const question of section.questions) {
    lines.push(`## ${question.prompt}`);
    lines.push(stringifyAnswer(answers[question.id], question));
    lines.push("");
  }
  return lines.join("\n");
}

export function renderFullSummary(state: AgentIntakeState) {
  const lines = [
    `# Agent Intake Summary`,
    "",
    `Project: ${state.projectName}`,
    `Updated: ${new Date(state.updatedAt).toISOString()}`,
    "",
    `Completed sections: ${state.completedSectionIds.length}/${INTAKE_SECTIONS.length}`,
    `Current section: ${INTAKE_SECTIONS.find((section) => section.id === state.currentSectionId)?.title ?? state.currentSectionId}`,
    "",
  ];

  if (state.baseline) {
    lines.push("## Baseline profile");
    lines.push(`Mode: ${state.baseline.mode}`);
    lines.push(...state.baseline.recommendations.map((item) => `- ${item}`));
    if (state.baseline.customNotes) {
      lines.push("", state.baseline.customNotes);
    }
    lines.push("");
  }

  for (const section of INTAKE_SECTIONS) {
    const sectionState = state.sections[section.id];
    lines.push(`## ${section.title}`);
    lines.push(`Status: ${sectionState?.status ?? "not_started"}`);
    if (sectionState && Object.keys(sectionState.answers).length > 0) {
      for (const question of section.questions) {
        lines.push(`- ${question.prompt}: ${stringifyAnswer(sectionState.answers[question.id], question).replace(/\n/g, " | ")}`);
      }
    }
    if (sectionState?.notes) {
      lines.push(`- Notes: ${sectionState.notes.replace(/\n/g, " | ")}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

export async function chooseSection(ctx: ExtensionCommandContext, title: string, state: AgentIntakeState) {
  const options = INTAKE_SECTIONS.map((section) => {
    const status = state.sections[section.id]?.status ?? "not_started";
    return `${section.title} [${status}]`;
  });
  const choice = await ctx.ui.select(title, options);
  if (!choice) return undefined;
  const index = options.indexOf(choice);
  return index >= 0 ? INTAKE_SECTIONS[index] : undefined;
}
