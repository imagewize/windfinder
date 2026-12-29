# Review format

How findings are ranked, and the parts of the report around the findings table.

## Evidence

Every finding cites `path/to/file:line` and shows the current implementation. Source alone cannot support a visual finding, and a screenshot alone cannot support a code finding. A check you could not run is **Not verified**, never a finding. A documented project convention settles matters of taste, but does not excuse an escalation trigger.

## Severity

- `HIGH`: blocks a task, misleads the user, hides content or controls, risks data loss or is a repeated systemic failure.
- `MEDIUM`: meaningfully harms comprehension, efficiency, adaptability or consistency.
- `LOW`: isolated polish with limited task impact.

Within a severity, rank by how many places the finding reaches. A token or shared-component fix outranks the same symptom in one leaf.

**Escalation triggers** are `HIGH` on sight, however minor the surface:

- An interactive control with no accessible name.
- A keyboard-reachable control with no visible focus indicator.
- A control or path reachable by pointer but not by keyboard.
- Motion or auto-playing content that ignores `prefers-reduced-motion`.
- Content or a control clipped, overlapped or unreachable at 320px width or 200% zoom.
- Body or control text whose rendered contrast pair fails its required ratio.
- State or meaning carried by color alone, or a state change carried by motion alone.
- A semantic color used against its meaning, such as the danger hue on a non-destructive action.
- A destructive action with no confirmation, undo or distinct treatment.
- Truncated content with no way to reach the full value.
- Content or a control past a scroll edge or behind a disclosure with no visible cue.
- An error that names no way to recover from it.

## Consolidate and cap

One root cause is one finding, with every confirmed location in the same row. Report at most 15, triggers first, and say how many the cap left out. Never pad toward the cap.

Propose the cheapest fix that works: delete, use the native element, reuse an existing token, correct the value, and only then add something. Write it in the project's own idiom.

## Coverage

| Domain | Evidence inspected | Result |
| --- | --- | --- |
| Accessibility | Files, components, states or checks | Findings count or `Clear` |

Include Accessibility, Layout, Writing, Typography, Color and UI. `Clear` means inspected with no actionable finding. `Not reviewed` must say why.

## Verification and verdict

List each check, the exact command or steps and the result, with passed checks apart from those marked **Not verified**. End with one of two:

- `Block`: one or more `HIGH` findings are `Introduced` or `Regression`.
- `Approve`: there are none. A change whose only findings are `Pre-existing` is an `Approve`.

`Approve` covers only the domains the coverage table shows as inspected. Name every `Not reviewed` domain in the verdict line.
