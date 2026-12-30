# UHC Care — Project Instructions & Engineering Notes

This document exists so that you (or any AI agent working on this repo) can
pick up this project with real context instead of guessing. It covers what
the project is, what shape it's actually in, what's already been fixed, what
still needs attention, and how to approach changes going forward. Read this
before making structural changes.

---

## 1. What this project is

**UHC Care** is a couples' health/accountability app. One partner (or both)
tracks daily routines — prayers, workouts, habits — period/cycle tracking,
fitness, notes, and partner pairing so two people can see and support each
other's routines, request leave/pauses on tasks, and get an AI companion
("Care AI") for questions about their own health data.

**Two separate codebases, in one local folder, on GitHub as two separate repos:**

| | Repo | Stack | Role |
|---|---|---|---|
| Backend | `MHarsma/Uhc-care-backend` | Laravel (PHP 8.3), MySQL, Sanctum auth | The API everything talks to |
| Frontend | `MHarsma/Uhc-care.-app` | Next.js (App Router), React, TanStack Query, Tailwind | The actual app UI (web + PWA) |

**Locally**, both live inside one parent folder
(`C:\Users\TOSHIBA\PROJECTS\UHC care. app`): the Laravel backend sits at that
folder's root (`database/`, `AGENTS.md`/`CLAUDE.md` from Laravel Boost,
Laravel's own Vite asset pipeline), and the actual Next.js app is nested
inside a `frontend/` subfolder, as its own separate git repo. **Always run
npm/git commands from inside `frontend/`, not the outer root** — the outer
root's `package.json` has no `next` dependency at all.

---

## 2. Current state, honestly

This has been built largely through iterative AI-agent-assisted commits
(Antigravity / Copilot / earlier Claude sessions) rather than a single
planned build — the commit history (`fix(auth): ...`, `feat(care): ...`,
short and frequent) and the duplication patterns found throughout both
confirm this. That's not a criticism of the approach, but it explains *why*
certain problems kept recurring: each fix tends to patch the one file in
front of the agent, and the same mistake (duplicating logic instead of
sharing it) gets reintroduced in a new file next time, because nothing
written down tells the next session "we already solved this, here's where."
That's the gap this document is meant to close.

### Fixed this session (see `uhc-care-app-consolidated-fixes.patch`)
- **A live Gemini API key was hardcoded in two places** (`app/api/chat/route.ts`
  and client-side in `care-ai-chat-drawer.tsx`), base64-wrapped specifically to
  dodge GitHub's secret scanner. Treat that key as burned — **rotate it in
  Google AI Studio if you haven't already.** Both hardcoded copies are now
  removed; `GEMINI_API_KEY` must be a real env var with no fallback.
- `/api/chat` had no authentication check at all. It now verifies the caller
  is a logged-in user before spending any AI quota.
- The session cookie `middleware.ts` depends on was set with `; Secure`,
  which browsers silently refuse over plain `http://localhost` — meaning
  route protection never actually worked in local dev, only in real HTTPS
  production. Centralized into `lib/auth/session.ts`.
- The "Mandatory Authentication Guard" (token check + gated query + 401
  redirect) was copy-pasted identically into both `app-shell.tsx` and
  `dashboard-shell.tsx`. Now one shared `lib/hooks/use-dashboard-query.ts`.
- Same pattern for the per-task optimistic toggle (3 copies → one
  `lib/hooks/use-optimistic-toggle.ts`).
- `sanitizePayload()` in `lib/api/tasks.ts` unconditionally defaulted
  `recurrence_type` to `"daily"` and `category` to `"Other"` on *any* update
  — meaning every edit through `EditTaskDialog` (title/category/time only)
  was silently resetting a task's actual recurrence. Fixed to only touch
  fields the caller actually sent.
- `Badge variant={category as any}` (two spots) replaced with a typed
  `getCategoryBadgeVariant()` helper.
- ~13 `catch (err: any)` blocks across the app replaced with proper
  `instanceof Error`/`instanceof ApiError` narrowing and a shared
  `getErrorMessage()` helper.
- Deleted `types/task.ts` (fully orphaned — `/tasks` is now just a redirect
  to `/dashboard`, nothing imports it anymore).

### Confirmed NOT a problem (don't "fix" this again)
- The root-level `AGENTS.md`/`CLAUDE.md` (Laravel backend side) are
  **genuine, official `laravel/boost` output** — a real MCP package from the
  Laravel team. Leave them. (Per Laravel's own docs, they're meant to be
  gitignored since they regenerate automatically — worth doing, not urgent.)
- Gemini model names like `gemini-3.5-flash-lite` are real, current model
  IDs — not hallucinated. The model choice was never the issue, only the key
  handling.

### Still open — confirmed, not yet fixed
- **`frontend/AGENTS.md` and `frontend/CLAUDE.md` are a prompt-injection,
  not a real tool's output.** Unlike the backend's legitimate Boost files,
  these claim to be auto-generated by `next dev`, reference a
  `node_modules/next/dist/docs/` path that doesn't exist, and explicitly
  instruct an agent to keep re-committing them. Delete both. They were
  present in the very first commit, so this came from whatever scaffolded
  the project, not from an agent working on the code later.
- **`/workout/page.tsx` is now 1,521 lines** and has absorbed the exact
  problem the old `/fitness` page had before it became a redirect:
  ~300 lines of hardcoded exercise/workout data (`CATEGORIES`,
  `WEEKLY_MUSCLE_SPLITS`, `WORKOUT_PLANS`) sitting inline in a `"use client"`
  page, plus one ~870-line component with no sub-component extraction. Same
  fix as before applies: pull the data into `lib/data/`, split the component.
  **Not yet done — next priority.**
- `app/period/page.tsx` is ~2,000 lines, one giant component. Same treatment
  needed.
- `components/dashboard-shell.tsx` is still ~1,400 lines with `ModernTaskCard`,
  `EditTaskDialog`, `DeleteTaskDialog` all defined inline in the same file.
- Biometric "fingerprint login" (`lib/auth/biometrics.ts`) performs a real
  WebAuthn *prompt* but never verifies the assertion against the server —
  success just unlocks a cached token from localStorage. It's a local-device
  convenience gate, not actual server-verified biometric auth. Worth being
  explicit about that distinction internally, and ideally wiring up real
  server-side verification if the backend can support it.
- Still only ~44 of ~50+ `.tsx` files are properly typed (no `any`) — lint
  count is 154 problems project-wide as of this session (was 189 at the
  start of it). The remaining `any`s are concentrated in `lib/api/client.ts`'s
  generic HTTP wrapper (`apiClient<T = any>`) — fixing that properly means
  adding real generics through every API module's call sites, a bigger,
  separate pass.
- No `loading.tsx`/`error.tsx`/`not-found.tsx` App Router convention files
  anywhere — all loading/error states are handled ad hoc per-page.
- `next.config.ts` is still the untouched `create-next-app` default.

### Needs your input, not just a fix
- **Backend repo access.** A full picture of "what's missing" and the real
  cause of any remaining connectivity issues needs `Uhc-care-backend` —
  several sections below are frontend-only until that's shared.
- Whether to invest in proper server-verified WebAuthn for biometrics (needs
  backend coordination) vs. being transparent that it's a convenience layer
  only.

---

## 3. Patterns to actually follow going forward

These aren't abstract advice — they're the specific mistake this codebase
keeps making, stated as a rule so it stops happening:

1. **Before writing a new hook/component, grep for the behavior first.**
   Every duplication found this session (auth-guard, optimistic toggle,
   CSRF handling) was the same logic re-typed from scratch in a new file
   instead of being reused. If you're about to write "check if the user has
   a token and redirect if not," that's `useDashboardQuery` already.
2. **Data doesn't belong inline in a page component.** If you're defining a
   `const X: Record<...> = { ... }` or `const Y: Z[] = [...]` of more than
   ~20 lines inside a `"use client"` page, it belongs in `lib/data/`.
3. **`catch (err: any)` is banned.** Use `catch (err)` (implicitly
   `unknown`) and `getErrorMessage(err, fallback)` from `lib/api/client.ts`.
4. **A category/variant string from the backend is never trusted as a
   literal type.** Use `getCategoryBadgeVariant()` or add a similar mapper
   — never `as any` to force it through.
5. **Auth/session state has exactly one owner: `lib/auth/session.ts`.**
   Never call `localStorage.setItem("uhc_auth_token", ...)` or set that
   cookie directly anywhere else — use `setAuthToken()`/`clearAuthToken()`.
6. **If a fix touches more than one file for the same reason, it's a sign
   the logic should be a shared hook/module, not a repeated patch.**

---

## 4. Before the next big structural pass

When you (or an agent) next tackle `/workout` or `/period`, do these first,
in order, verifying after each:
1. Extract inline data constants to `lib/data/`.
2. Extract repeated sub-components (modals, cards) to their own files.
3. Run `npx tsc --noEmit` and `npx eslint .` before and after — confirm the
   error count only goes down, never up.
4. Generate a patch from a **fresh clone of current `main`** — don't build
   on top of an old clone's state, since this repo moves fast enough that a
   patch from last week's clone will likely conflict.
