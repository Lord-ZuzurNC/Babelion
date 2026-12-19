# Repository tools

| Invocation | Purpose |
|---|---|
| [$babelion-check](.agents/skills/babelion-check/SKILL.md) | Check contracts and file consistency |
| [$babelion-perf](.agents/skills/babelion-perf/SKILL.md) | Plan and interpret a benchmark |
| [babelion-core](.codex/agents/babelion-core.toml) | Review invariants and formats |
| [babelion-render](.codex/agents/babelion-render.toml) | Review rendering and input |
| [babelion-network](.codex/agents/babelion-network.toml) | Review protocol and load |

Individual SKILL.md files declare skills. These definitions start no background services or agents. After implementation, try asking “Use babelion-render to review the door 5 journey without modifying any files.”
