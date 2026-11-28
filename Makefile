SKILL ?= software-design-as-diagram
INSTALL_ROOT ?= $(HOME)

export SKILL INSTALL_ROOT

.PHONY: help install install-codex install-claude

help:
	@printf '%s\n' \
	  'make install-codex   Install a skill for Codex' \
	  'make install-claude  Install a skill for Claude Code' \
	  'make install         Install a skill for both' \
	  'Set INSTALL_ROOT=/path/to/project for a project-only install.' \
	  'Set SKILL=<folder-name> to select a skill under skills/.'

install: install-codex install-claude

install-codex: skill_subdir = .agents/skills
install-claude: skill_subdir = .claude/skills

install-codex install-claude:
	@set -eu; \
	case "$$SKILL" in \
	  ''|*[!a-z0-9-]*) printf 'Invalid skill name: %s\n' "$$SKILL" >&2; exit 2 ;; \
	esac; \
	if [ -z "$$INSTALL_ROOT" ]; then printf 'INSTALL_ROOT must be set.\n' >&2; exit 2; fi; \
	source="skills/$$SKILL"; \
	destination="$$INSTALL_ROOT/$(skill_subdir)/$$SKILL"; \
	if [ ! -f "$$source/SKILL.md" ]; then \
	  printf 'Skill not found: %s\n' "$$source" >&2; exit 2; \
	fi; \
	mkdir -p "$$destination"; \
	cp -R "$$source/." "$$destination/"; \
	printf 'Installed %s at %s\n' "$$SKILL" "$$destination"
