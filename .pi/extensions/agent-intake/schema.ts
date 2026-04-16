export type IntakeStatus = "not_started" | "in_progress" | "completed" | "needs_review";

export type QuestionType =
  | "single_select"
  | "multi_select"
  | "short_text"
  | "long_text"
  | "yes_no"
  | "ranked_priorities"
  | "trust_tier_matrix"
  | "multi_select_plus_text"
  | "review_confirm";

export type TrustTier =
  | "local_only"
  | "local_preferred"
  | "frontier_with_approval"
  | "frontier_allowed"
  | "undecided";

export interface QuestionOption {
  value: string;
  label: string;
  description?: string;
}

export interface IntakeQuestion {
  id: string;
  prompt: string;
  type: QuestionType;
  options?: QuestionOption[];
  suggestedOptions?: QuestionOption[];
  description?: string;
  required?: boolean;
}

export interface IntakeSection {
  id: string;
  title: string;
  goal: string;
  reviewPrompt: string[];
  questions: IntakeQuestion[];
}

export interface SectionAnswer {
  status: IntakeStatus;
  answers: Record<string, unknown>;
  notes?: string;
  completedAt?: number;
}

export interface BaselineProfile {
  mode: "accepted" | "customized" | "skipped";
  recommendations: string[];
  customNotes?: string;
}

export interface AgentIntakeState {
  version: 1;
  projectName: string;
  projectCodename?: string;
  startedAt: number;
  updatedAt: number;
  currentSectionId: string;
  completedSectionIds: string[];
  sections: Record<string, SectionAnswer>;
  baseline?: BaselineProfile;
}

export interface IntakeSnapshotEntry {
  kind: "snapshot";
  savedAt: number;
  state: AgentIntakeState;
}

export const TRUST_TIERS: QuestionOption[] = [
  { value: "local_only", label: "Local only" },
  { value: "local_preferred", label: "Local preferred" },
  { value: "frontier_with_approval", label: "Frontier with approval" },
  { value: "frontier_allowed", label: "Frontier allowed" },
  { value: "undecided", label: "Undecided" },
];
