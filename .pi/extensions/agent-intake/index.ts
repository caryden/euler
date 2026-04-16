import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { INTAKE_SECTIONS, getSection } from "./questions";
import { generateSummaryMarkdown, writeExports } from "./export";
import { clearState, createInitialState, loadState, markSectionCompleted, markSectionInProgress, saveState } from "./state";
import { chooseSection, ensureBaselineProfile, renderFullSummary, renderSectionReview, runSectionInterview } from "./ui";
import type { AgentIntakeState } from "./schema";

export default function agentIntake(pi: ExtensionAPI) {
  let state: AgentIntakeState | undefined;

  function projectNameFromCwd(cwd: string) {
    const parts = cwd.split("/").filter(Boolean);
    return parts[parts.length - 1] || "project";
  }

  function ensureState(cwd: string) {
    state ??= createInitialState(projectNameFromCwd(cwd));
    return state;
  }

  async function runSectionFlow(ctx: any, sectionId?: string) {
    const current = ensureState(ctx.cwd);
    await ensureBaselineProfile(ctx, current);

    const targetSection = sectionId ? getSection(sectionId) : getSection(current.currentSectionId) ?? INTAKE_SECTIONS[0];
    if (!targetSection) {
      ctx.ui.notify("No intake sections configured", "error");
      return;
    }

    markSectionInProgress(current, targetSection.id);
    saveState(pi, current);

    const saved = await runSectionInterview(ctx, current, targetSection);
    if (!saved) {
      ctx.ui.notify(`Cancelled ${targetSection.title}`, "info");
      saveState(pi, current);
      return;
    }

    markSectionCompleted(current, targetSection.id);
    saveState(pi, current);
    ctx.ui.notify(`Saved ${targetSection.title}`, "info");

    const nextSection = INTAKE_SECTIONS.find((section) => current.sections[section.id]?.status !== "completed");
    if (!nextSection) {
      ctx.ui.notify("Intake complete. Run /agent-intake export to write docs.", "info");
      return;
    }

    const continueChoice = await ctx.ui.confirm("Continue intake?", `Continue to ${nextSection.title}?`);
    if (continueChoice) {
      await runSectionFlow(ctx, nextSection.id);
    }
  }

  pi.on("session_start", async (_event, ctx) => {
    const loaded = loadState(ctx);
    state = loaded ?? createInitialState(projectNameFromCwd(ctx.cwd));
    ctx.ui.setStatus(
      "agent-intake",
      `intake ${state.completedSectionIds.length}/${INTAKE_SECTIONS.length} complete`,
    );
  });

  pi.on("session_shutdown", async (_event, ctx) => {
    if (!state) return;
    ctx.ui.setStatus("agent-intake", undefined);
  });

  pi.registerCommand("agent-intake", {
    description: "Run or manage the Euler agent intake flow",
    getArgumentCompletions: (prefix) => {
      const options = ["resume", "review", "edit", "summary", "export", "reset"];
      return options
        .filter((item) => item.startsWith(prefix))
        .map((item) => ({ value: item, label: item }));
    },
    handler: async (args, ctx) => {
      const current = ensureState(ctx.cwd);
      const subcommand = args.trim();

      if (!subcommand) {
        await runSectionFlow(ctx);
        return;
      }

      if (subcommand === "resume") {
        const nextSection = INTAKE_SECTIONS.find((section) => current.sections[section.id]?.status !== "completed");
        await runSectionFlow(ctx, nextSection?.id ?? current.currentSectionId);
        return;
      }

      if (subcommand === "review") {
        const section = await chooseSection(ctx, "Review which section?", current);
        if (!section) return;
        const review = renderSectionReview(section, current.sections[section.id]?.answers ?? {});
        await ctx.ui.editor(`${section.title} review`, `${review}\n\nNotes:\n${current.sections[section.id]?.notes ?? ""}`);
        return;
      }

      if (subcommand === "edit") {
        const section = await chooseSection(ctx, "Edit which section?", current);
        if (!section) return;
        await runSectionFlow(ctx, section.id);
        return;
      }

      if (subcommand === "summary") {
        await ctx.ui.editor("Agent Intake Summary", renderFullSummary(current));
        return;
      }

      if (subcommand === "export") {
        const result = await writeExports(ctx.cwd, current);
        ctx.ui.notify(`Wrote ${result.requirementsPath}`, "info");
        ctx.ui.notify(`Wrote ${result.summaryPath}`, "info");
        return;
      }

      if (subcommand === "reset") {
        const ok = await ctx.ui.confirm("Reset intake?", "This will clear saved intake answers for this session.");
        if (!ok) return;
        state = clearState(projectNameFromCwd(ctx.cwd));
        saveState(pi, state);
        ctx.ui.notify("Agent intake reset", "warning");
        return;
      }

      ctx.ui.notify(`Unknown subcommand: ${subcommand}`, "error");
    },
  });

  pi.registerCommand("agent-intake-export", {
    description: "Export intake docs",
    handler: async (_args, ctx) => {
      const current = ensureState(ctx.cwd);
      const result = await writeExports(ctx.cwd, current);
      ctx.ui.notify(`Wrote ${result.requirementsPath}`, "info");
      ctx.ui.notify(`Wrote ${result.summaryPath}`, "info");
    },
  });

  pi.registerCommand("agent-intake-summary", {
    description: "Show intake summary",
    handler: async (_args, ctx) => {
      const current = ensureState(ctx.cwd);
      await ctx.ui.editor("Agent Intake Summary", generateSummaryMarkdown(current));
    },
  });
}
