---
name: open-pr
description: "Write the body of a PR opened by the software factory. Implement runs follow it."
disable-model-invocation: true
metadata:
  credits:
    skill: show-me
    author: Dex Horthy
    organisation: Humanlayer
    url: "https://github.com/humanlayer/skills/blob/main/plugins/show-me/skills/show-me/SKILL.md"
---

Use this template for the PR body:

```markdown
## Summary

<diagram, diff-sketch, or tree>

## Evidence

- **Before:** <capture/output/failing test run> **After:** <capture/output/passing test run>

## Callers

- `<symbol>` (`<path>`): <its callers from graphify `affected`>
```

## Sections

Write the prose as [adhd-writing](../adhd-writing/SKILL.md) says. Use the domain language of the issue and the `AGENTS.md` files.

### Summary

Pick the smallest view that makes the key point clear:

- **Pseudocode:** logic or an algorithm.
- **Call tree:** runtime control flow.
- **Component tree:** UI structure, with the state and module boundaries that matter.
- **File tree:** file responsibility or a broad refactor, kept shallow.
- **Mermaid:** component interaction, control flow, or data flow.
- **Diff:** what changes, when the surrounding shape already exists. Match the diff shape to the topic: component, file layout, call tree, or control flow.
- **Whole block:** most of it is new, omitted context would hide ownership or order, or the reader needs a copyable target shape.

[`VISUALS.md`](VISUALS.md) has an example of each view.

Place each visual next to the short text it supports. Keep only the calls, files, props, states, and boundaries a reviewer needs to understand the change. One or two views usually carry a PR.

### Evidence

Concrete evidence that the change works, as a before and after:

- **Captures** are required when the diff changes what a screen shows or does: screenshots, or a video for a flow, taken and attached as [`factory/tasks/implement.md`](../../../factory/tasks/implement.md) says (Capture the UI, Attach captures). Reference each by a relative path: `![Tabs at phone width](./after-phone.png)` for an image, `![](./after-flow.mp4)` for a video, which GitHub renders as a player. A new screen has no Before: say so. Test output goes next to them, never in their place.
- **Execution** for everything else: test results or console output. Show the exact test that failed before and passes now, as pseudocode.

### Callers

One line for every symbol `vpr callers` prints (the exported symbols that existed before the PR and whose signature or body it changes), with the callers graphify `affected` names for it at the PR's head. Group test callers as `<n> tests in <file>`. With no such symbol, the section reads `None: no existing export changes.` The Review runs `affected` on the same symbols and fails a PR that leaves one out.
