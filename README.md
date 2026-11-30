# Luma Skills

Reusable skills for Codex and Claude Code. Each skill lives in its own folder under `skills/`, with a `SKILL.md` entry point and any resources needed to run it.

| Skill | What it does |
| --- | --- |
| [Software Design as Diagram](skills/software-design-as-diagram/README.md) | Creates a standalone interactive HTML diagram from a repository's architecture or workflow. |
| [System Workflow Visualizer](skills/system-workflow-visualizer/SKILL.md) | Maps a bounded software workflow from implementation evidence, including guards, alternate outcomes, failures, retries, and manual paths, then saves one fullscreen, zoomable HTML diagram under `.diagrams-luma/`. |

## Install

Clone the repository with Git and run the Make target for your agent.

```sh
git clone https://github.com/mertz1999/luma-skills.git
cd luma-skills
make install
```

Use `make install-codex` or `make install-claude` to install for one agent.

By default, Make copies the skill to your user directory so it is available across projects. For a project-only install, add `INSTALL_ROOT`.

```sh
make install INSTALL_ROOT="/absolute/path/to/project"
```

| Agent | User skills directory | Project skills directory | Invoke |
| --- | --- | --- | --- |
| Codex | `~/.agents/skills/` | `.agents/skills/` | `$software-design-as-diagram` |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` | `/software-design-as-diagram` |

Open a session in the project you want to diagram. For example, ask the agent to use the skill to map how a request reaches the database and returns a response. The diagram builder requires Python 3.8 or later.

To install manually, copy the entire `skills/software-design-as-diagram` folder into the relevant skills directory. The Make targets select this skill by default. To select another skill as the collection grows, pass `SKILL=<folder-name>`. To refresh an installed copy, pull the latest changes and rerun the same Make target.

See the [Codex skills documentation](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills) and the [Claude Code skills documentation](https://code.claude.com/docs/en/skills#choose-where-skills-load) for discovery and scope.
