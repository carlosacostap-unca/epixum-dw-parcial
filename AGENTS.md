<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes - APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:openspec-agent-rules -->
# OpenSpec workflow

OpenSpec is configured for this project under `openspec/`, with Codex skills in `.codex/skills/`.

- For non-trivial features or behavior changes, create or update an OpenSpec change before editing code.
- Use `/opsx:propose "<idea>"` to draft proposal, design, specs, and tasks.
- Use `/opsx:apply <change>` to implement an approved change, then `/opsx:archive <change>` when it is complete.
- Use the project-local CLI through npm, for example `npm run openspec -- list` or `npm run openspec -- validate --all`.
<!-- END:openspec-agent-rules -->
