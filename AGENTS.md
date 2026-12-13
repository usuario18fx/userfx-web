# MCP

Use the Buzzy MCP server whenever work involves Buzzy app definitions, data models, screens, workflows, roles, privacy controls, or Buzzy deployment settings.

Before any write action through Buzzy MCP, inspect the current app definition first. Preserve the existing `userfx-web` application and repository structure unless the task explicitly asks for a migration or replacement. Prefer the smallest scoped change that satisfies the request.

## USER FX TSX / JSX formatting (required)

Use the repository owner's source-format example as the canonical style for every new or edited `.tsx` file. Keep it visually compact and easy to scan in VS Code:

- Use vertical JSX: one element per line, with opening/closing tags written on their own lines.
- Keep JSX attributes on the opening tag's **same line** whenever possible, including `className`, `variants`, `onClick`, `animate`, and `transition`. Avoid automatic prop wrapping.
- Prefer flat/shallow JSX indentation (nested tags aligned near their parent), as in the owner's `return (` / `<footer>` sample. Do not insert progressively deep whitespace just because elements are nested.
- Keep JSX text and expressions on separate lines inside their wrapper tags when present (for example, a `{line}` expression inside a `motion.span`).
- Avoid unnecessary blank lines between JSX siblings or nested tags.
- Keep `map` callbacks, conditionals, event handlers, and animation props semantically identical: formatting must not modify runtime behavior.
- These rules concern **source presentation**, not rendered UI styles or DOM structure.
- Do not run whole-repository Prettier over TSX; Prettier's default output does not preserve this owner's preferred JSX layout. For broad retroactive restyling, review the changes before merging.

## FX-MEMORY
- Read .fx-memory/*.md before editing.
- Preserve existing designs and functionality.
- Update memory after every completed task.
- Verify local and remote changes.
- Never store secrets or personal data.
- Validate the build before publishing.
## FX-DESIGN
Read DESIGN.md and .fx-design/*.md before changing UI. Preserve approved designs.

<!-- ASTRYX:START -->
Astryx v0.7.23 · 178 components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:
1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx component <Name>` to read props before using one; `astryx template <Block>` prints a block example to read for a part it lacks. Astryx names differ from other libraries: buttons, badges, tokens and tabs take their text in `label` (Text, Heading and Link take children), booleans start with `is` or `has` (`isOpen`, `isDisabled`), and every input takes `value` and `onChange`.
Changing an existing page? Keep it: skip step 2 and add components inside its sections; read a block example when it helps.
Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.
When asked to share a page as one file, run `astryx experimental export <page.tsx>`: the file opens anywhere and its controls work; `--reverse` gets the source back.

RULES:
- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then Tailwind utilities backed by tokens. No raw hex/px.
- Palettes and custom colors go through the theme, never :root overrides; so does a denser or roomier app, never gap and padding changes page by page. A change to one kind of part (the sidebar, its selected item, the gaps in a form) is a theme change too, not props on one page. Run `astryx theme add <slug>` to import; in code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any style={{…}}, raw <div>/<span>, imported .css/@apply, or hardcoded/arbitrary value (bg-[#fff], p-[13px]) with the component or a token-backed utility.

`astryx help` lists every command. Key ones beyond the workflow:
  search "<query>"   find any component / hook / doc / template
  discover <words>   integrations you could add
  docs <topic>       getting-started, principles, tokens, theme … (`astryx docs` lists all)
  docs cli           commands and API reference
  docs authoring     build an integration package, and every field it holds
  upgrade --from <old version> --apply   run after a dependency bump
To remove this block, run `astryx init --remove-agents`, which removes it from the agent files at the project root and in the folder you run it in; from any other file it leaves, delete everything from ASTRYX:START to ASTRYX:END.
<!-- ASTRYX:END -->
