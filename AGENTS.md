# Điện máy Huy Hoàng

- Work in milestone order and update `docs/PROGRESS.md` with evidence and open work.
- Keep the Wget mirror read-only. Extraction runs offline against a caller-supplied mirror path.
- Preserve evidenced public URLs. Keep Wget aliases and query pages in the URL inventory.
- Record missing values explicitly. Never infer prices, specifications, rights or stock from filenames.
- Keep brand data in CMS, use Payload access control on user-facing reads and preserve manual edits on reimport.
- Skip production, DNS, legacy backend and paid services unless expressly authorized.
- Run type checking, tests and builds where applicable. Keep credentials, private data and local runtime files out of Git.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
