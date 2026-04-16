# Euler Agent Intake Question Flow

## Purpose

This document defines the initial interview flow for Euler's `agent-intake` extension.

The flow is designed to gather the requirements for a personal, local-first, security-conscious agent built on pi. It emphasizes:
- ease of use
- privacy
- security
- practical usefulness
- clear non-goals

## Flow design principles

1. Ask questions in phases, not all at once.
2. Prefer constrained answers where structure matters.
3. Allow freeform explanation where nuance matters.
4. Offer recommended defaults.
5. Preserve undecided items rather than forcing false certainty.
6. End each section with review and confirmation.

## Default answer policy

Before the first section, the extension should offer:

### Recommended baseline profile
- single-user only
- local-first model routing
- approval required for sensitive frontier use
- diff-before-write for file edits
- network disabled by default
- no message sending or purchases
- long-term memory requires approval
- protected secrets and sensitive system paths
- auditable actions and clear confirmations

The user can:
- accept baseline
- customize baseline
- skip baseline and answer manually

## Section 1: Identity and purpose

### Goal
Define what Euler is, who it is for, and what success means.

### Questions

1. **What is the working name of the agent?**
   - type: short_text
   - default: `Euler`

2. **In one sentence, what should Euler primarily do for you?**
   - type: long_text

3. **Why are existing agents or tools not enough?**
   - type: long_text

4. **Which design priorities matter most?**
   - type: multi_select
   - options:
     - ease_of_use
     - security
     - privacy
     - speed
     - low_cost
     - flexibility
     - reliability
     - local_control
     - autonomy

5. **Who is Euler for?**
   - type: single_select
   - options:
     - just_me
     - me_and_trusted_people
     - maybe_multi_user_later

6. **What does success look like 90 days after launch?**
   - type: long_text

### Section review prompt
- Does this accurately describe the purpose of Euler?
- Anything missing or overstated?

## Section 2: High-value use cases

### Goal
Identify the jobs Euler must do well.

### Questions

7. **Which use cases matter most?**
   - type: multi_select
   - options:
     - coding_assistant
     - terminal_operator
     - personal_knowledge_assistant
     - research_assistant
     - writing_assistant
     - notes_and_documents
     - workflow_automation
     - file_organizer
     - life_admin_assistant
     - planning_and_strategy

8. **What are the top 3 daily tasks where Euler would save you the most time or frustration?**
   - type: long_text

9. **Which use cases are critical for v1?**
   - type: multi_select
   - options: reuse selected use cases from Q7

10. **Which tasks require deep personal context to be useful?**
    - type: long_text

11. **Which tasks involve especially sensitive information?**
    - type: long_text

12. **Which appealing use cases are out of scope for now?**
    - type: long_text

### Section review prompt
- Are the v1 use cases clear?
- Are there any tempting but unnecessary features we should cut now?

## Section 3: Privacy and trust model

### Goal
Define what can stay local and what may use frontier models.

### Questions

13. **Which data classes should be local-only?**
    - type: multi_select
    - options:
      - source_code
      - private_notes
      - credentials_and_keys
      - financial_data
      - health_data
      - email
      - calendar
      - browser_history
      - personal_documents
      - system_logs
      - all_by_default

14. **For each sensitive category, what is the trust tier?**
    - type: trust_tier_matrix
    - tiers:
      - local_only
      - local_preferred
      - frontier_with_approval
      - frontier_allowed
      - undecided

15. **Do you want a strict offline/private mode?**
    - type: single_select
    - options:
      - yes_strict_offline_mode
      - yes_private_mode_with_approval
      - no_mixed_mode_is_fine

16. **When, if ever, should Euler escalate a task from local to frontier?**
    - type: long_text

17. **What would make you feel that privacy boundaries were violated?**
    - type: long_text

### Section review prompt
- Are trust tiers explicit enough to drive routing decisions later?
- Are there categories we forgot?

## Section 4: Security and permissions

### Goal
Define what Euler is allowed to do and when it must ask.

### Questions

18. **Should Euler be allowed to run shell commands?**
    - type: single_select
    - options:
      - never
      - always_ask
      - ask_for_risky_commands_only
      - allow_in_approved_scopes_only

19. **Should Euler be allowed to edit files?**
    - type: single_select
    - options:
      - never
      - always_show_diff_first
      - allow_safe_auto_edits_in_project_scope
      - allow_auto_edits_with_logging

20. **What file or directory scopes should Euler be allowed to access by default?**
    - type: long_text

21. **What paths should be protected?**
    - type: multi_select_plus_text
    - suggested options:
      - .env_files
      - .git
      - ssh_keys
      - cloud_credentials
      - system_directories
      - password_manager_exports
      - browser_profiles
      - custom

22. **What should Euler do with secrets if it encounters them?**
    - type: long_text

23. **What should the default network policy be?**
    - type: single_select
    - options:
      - disabled_by_default
      - ask_before_any_network_access
      - allow_only_approved_domains
      - allow_general_network_access

24. **Should Euler browse the web?**
    - type: single_select
    - options:
      - never
      - ask_first
      - yes_with_domain_restrictions
      - yes

25. **Should Euler ever send messages, emails, purchases, or external side effects?**
    - type: single_select
    - options:
      - never
      - ask_first_for_messages_only
      - custom_policy

26. **What would make Euler feel unsafe or untrustworthy?**
    - type: long_text

### Section review prompt
- Are approval gates clear enough?
- Have we defined protected paths and external-action limits strongly enough?

## Section 5: Models and routing

### Goal
Define hybrid local/frontier model behavior.

### Questions

27. **Which frontier providers should Euler support?**
    - type: multi_select_plus_text
    - suggested options:
      - anthropic
      - openai
      - google
      - groq
      - openrouter
      - custom_proxy
      - custom

28. **Which local runtimes should Euler support?**
    - type: multi_select_plus_text
    - suggested options:
      - lm_studio
      - ollama
      - mlx_lm
      - vllm
      - llama_cpp
      - custom

29. **What local hardware is available?**
    - type: long_text

30. **What should the default routing policy be?**
    - type: single_select
    - options:
      - local_first
      - frontier_first
      - task_based_auto_routing
      - manual_selection_only

31. **What are the escalation rules from local to frontier?**
    - type: long_text

32. **What cost, latency, or quality tradeoffs matter most?**
    - type: long_text

33. **Should Euler expose model selection directly in the UI?**
    - type: single_select
    - options:
      - yes_always_visible
      - yes_but_secondary
      - mostly_hide_it_with_good_defaults

### Section review prompt
- Does this define a usable hybrid routing policy?
- Is the balance between convenience and privacy right?

## Section 6: Memory and personalization

### Goal
Define what Euler remembers and what it must forget.

### Questions

34. **Should Euler remember preferences across sessions?**
    - type: single_select
    - options:
      - yes
      - no
      - only_with_approval

35. **Should Euler have project-specific memory?**
    - type: single_select
    - options:
      - yes
      - no
      - only_in_selected_projects

36. **Should long-term memory require approval before saving?**
    - type: single_select
    - options:
      - yes
      - no
      - only_for_sensitive_memory

37. **What should Euler remember about you?**
    - type: long_text

38. **What should Euler never store or infer long term?**
    - type: long_text

39. **How editable or inspectable should memory be?**
    - type: single_select
    - options:
      - fully_visible_and_editable
      - visible_but_not_often_edited
      - mostly_hidden_but_auditable

### Section review prompt
- Is memory helpful without being creepy?
- Are approval and visibility expectations clear?

## Section 7: Interface and usability

### Goal
Define what makes Euler feel easy to use.

### Questions

40. **What interface should come first?**
    - type: single_select
    - options:
      - terminal_tui
      - desktop_app
      - web_app
      - editor_plugin

41. **What should Euler feel most like?**
    - type: single_select
    - options:
      - chatbot
      - command_center
      - coding_copilot
      - personal_os_assistant

42. **What makes software feel easy to use for you?**
    - type: long_text

43. **What kinds of prompts or confirmations would annoy you?**
    - type: long_text

44. **Would presets or modes be useful?**
    - type: multi_select
    - options:
      - private_mode
      - coding_mode
      - planning_mode
      - research_mode
      - offline_mode
      - custom_modes

45. **Should Euler optimize for chat, actions, or a blend?**
    - type: single_select
    - options:
      - chat_first
      - action_first
      - balanced

### Section review prompt
- Does this define ease of use in practical terms?
- Are there obvious UX traps we should avoid?

## Section 8: Integrations

### Goal
Identify important system and service integrations.

### Questions

46. **Which integrations matter for v1?**
    - type: multi_select_plus_text
    - suggested options:
      - local_files
      - git
      - github
      - notes_obsidian
      - email
      - calendar
      - browser
      - shell_tools
      - local_knowledge_base
      - cloud_storage
      - messaging
      - custom

47. **Which integrations can wait until later?**
    - type: long_text

48. **Which integrations feel too risky right now?**
    - type: long_text

49. **Are there integrations that must remain local-only?**
    - type: long_text

### Section review prompt
- Are v1 integrations focused enough?
- Did we separate useful from risky clearly enough?

## Section 9: Non-goals and boundaries

### Goal
Make scope and trust boundaries explicit.

### Questions

50. **What should Euler never become?**
    - type: long_text

51. **What automations are explicitly off-limits?**
    - type: long_text

52. **What would make you stop trusting Euler?**
    - type: long_text

53. **Which features sound impressive but do not matter to you?**
    - type: long_text

### Section review prompt
- Are non-goals explicit enough to prevent scope creep?
- Are trust-breaking behaviors clearly named?

## Section 10: MVP and roadmap

### Goal
Define the smallest version worth building.

### Questions

54. **What is the smallest version of Euler that would already be valuable?**
    - type: long_text

55. **Which capabilities must exist in v1?**
    - type: long_text

56. **Which capabilities belong in phase 2 instead?**
    - type: long_text

57. **What are the biggest technical risks or unknowns?**
    - type: long_text

58. **What should the first implementation milestone be?**
    - type: long_text

### Section review prompt
- Is the MVP genuinely small?
- Have we separated must-have from nice-to-have?

## Final review

At the end of the flow, the extension should present a final review with:
- completed sections
- incomplete or undecided items
- key defaults accepted or overridden
- export options

### Final actions
- export requirements doc
- revisit a section
- mark open questions
- finish without export

## Suggested generated artifacts

After completion, the extension should be able to generate:
- `docs/requirements.md`
- `docs/open-questions.md`
- optional later outputs for privacy, security, and model routing

## Implementation notes

### Best v1 behavior
- Keep the first version section-based and simple.
- Use clear markdown-oriented answer storage.
- Prefer predictable flows over clever branching.
- Preserve freeform nuance in addition to structured answers.

### Best v1 UI strategy
- Reuse ideas from `questionnaire.ts`.
- Add section-level review rather than only per-question navigation.
- Support typed answers where multiple-choice is too limiting.
- Make resuming and exporting obvious.

## Euler-specific framing

The intake flow should keep returning to these project themes:
- personal usefulness over generic breadth
- local-first privacy boundaries
- explicit frontier escalation rules
- ease of use without sacrificing safety
- one trusted user's actual workflows over mass-market assumptions
