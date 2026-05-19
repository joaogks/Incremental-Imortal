## graphify

This project has a graphify knowledge graph at graphify-out/.

Rules:
- Before answering architecture or codebase questions, read graphify-out/GRAPH_REPORT.md for god nodes and community structure
- If graphify-out/wiki/index.md exists, navigate it instead of reading raw files
- After modifying code files in this session, run `python3 -c "from graphify.watch import _rebuild_code; from pathlib import Path; _rebuild_code(Path('.'))"` to keep the graph current

## Mempalace

This project uses the mempalace MCP server to manage persistent context, thoughts, and file summaries across sessions. DONT ignore this system.

Rules:
- BEFORE researching manually, ALWAYS use `mempalace_search` to check if there are previous drawers relevant to the user request.
- AT THE END of every major task, ALWAYS use the `mempalace_add_drawer` tool to file a verbatim summary of the major changes made to the architecture, using the `wing_code` and the appropriate room name.
- ALWAYS use `mempalace_diary_write` to log your own actions at the end of the session in AAAK format (e.g., 'SESSION:YYYY-MM-DD|built.hud.improvements|ALC.req:updated.styles|★★★') so future agents know exactly what state the project is in.
- WHEN updating rules, game designs, or narrative flows, ensure you query the mempalace for conflicts first using `mempalace_search` or `mempalace_traverse`.
