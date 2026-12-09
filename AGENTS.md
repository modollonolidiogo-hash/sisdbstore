<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Signed-in pages live under `src/routes/_authenticated/` (client-only gate, sign-in at `/auth`); `/` is `_authenticated/index.tsx`, so no `src/routes/index.tsx`. Why: the whole store requires an account.
- Reads and owner writes go through the browser client under RLS, with query definitions in `src/lib/store.ts`. Why: one place for cache keys.
- Anything needing admin rights or account deletion goes through `src/lib/moderation.functions.ts` and its `.server.ts` helper. Why: only the server may bypass RLS, after checking the caller.
- Admin status comes from `user_roles` via `has_role`; admin e-mails are assigned in the `grant_store_admin` database trigger. Why: never trust the client.
- Images are stored in the private `app-media` bucket under `<user id>/` and saved as long-lived signed links. Why: public buckets are blocked in this workspace.
- Validation rules shared by UI and server live in `src/lib/store-rules.ts` with tests in `src/test/store-rules.test.ts`.
- Migration ledger: `.lovable/migrate-external-project/ledger.json`.
- Per-person interface preferences live in `profiles.preferences` (jsonb), are read through `normalizePreferences` in `src/lib/store-rules.ts`, and `AppShell` applies them as `data-*` attributes on `<html>` that `src/styles.css` styles. Why: the look follows the account on every device, and unknown saved values fall back safely.
- The Ajustes page is one route; the open section is the optional `secao` search param. Why: the phone's back button returns to the settings menu.
