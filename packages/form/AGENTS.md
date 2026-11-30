# Form package

TanStack Form with the repo's components, validated by Effect schemas. `form.Root` submits on Command+Enter or Control+Enter, on any platform, from any of its controls, through `useHotkeys` of `@tanstack/react-hotkeys`. It imports `@wishlist/ui`; `@wishlist/ui` knows no form library. Its one entry point is `src/index.ts`: export from there what an app may import. Using a form: see `apps/web/AGENTS.md`.

To add a control:

1. Write it in its own file of `src`, named `FormXxx` so it is not taken for the `@wishlist/ui` component it wraps.
2. Render the control and its errors (`FieldControlError`, an `ErrorText` and not a ui-sdk `FieldError`, whose live region would say the error a second time after `form.Root`), not the label, as `FormTextField` does. Take the id, the size, `invalid`, `describedBy`, and `change` from `useFieldControl()`, wire them to the control (`change` as its change handler, not `field.handleChange`, so an edit drops a refusal by the server; `aria-invalid`, `aria-describedby`, which names a `field.Description`, or the errors while they show), and set the control's `name` to the field's: after a submit that fails validation, `form.Root` focuses the first `aria-invalid` element and reads the errors of the field of that `name`.
3. Register it in `use-app-form.ts` under the short name, which `field.` or `form.` prefixes: `FormTextField` is `field.Text`.
4. Test it in the browser with `vitest-browser-react` and the locators of `vite-plus/test/browser`, through `useAppForm`, in `src/use-app-form.test.tsx`.

A control that picks among options (`field.Select` for a few, `field.Combobox` for many, searched by their label) holds `""` until one is chosen, which ui-sdk calls `null`. The schema decodes `""` to the literal, or to `null` for a field that may stay empty; `noneLabel` or `clearable` then lets the user empty it again (`src/testing/color-form.tsx`).

A `field.Description` is a hint placed after the control. While the field shows an error, the error takes its place, on screen and in the control's description.

A boolean field is a `field.Switch` (`src/testing/toggle-form.tsx`).
