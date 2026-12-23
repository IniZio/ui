.PHONY: setup audit lint format check-format build test test-engines storybook storybook-build gates ci
.PHONY: check-public-api update-public-api check-themes check-glyphs list-checks screens gate-map

setup:
	pnpm install --frozen-lockfile

audit:
	pnpm audit --audit-level high

lint:
	pnpm lint

format:
	pnpm format

check-format:
	pnpm check-format

build:
	pnpm build

test: build storybook-build
	node --test $(if $(SHARD),--test-shard=$(SHARD)) "test/*.test.mjs"

MOTION_TESTS = test/rail-moves.test.mjs test/tabs-fill-slides.test.mjs test/fold-moves.test.mjs \
	test/bar-moves.test.mjs test/sidebar-fold-moves.test.mjs test/app-shell-drawer-motion.test.mjs \
	test/toast-stack-moves.test.mjs test/popup-exit.test.mjs test/popup-exit-more.test.mjs \
	test/popup-entrance-once.test.mjs test/sidebar-scroll.test.mjs
ENGINES ?= firefox webkit

test-engines: build
	status=0; for engine in $(ENGINES); do \
		ENGINE=$$engine node --test --test-concurrency=2 $(MOTION_TESTS) || status=1; \
	done; exit $$status

storybook: build
	pnpm storybook

storybook-build: build
	pnpm storybook-build
	node scripts/check-built-paths.mjs storybook-static

check-public-api: build
	node scripts/public-api.mjs check
	node scripts/check-guest-css.mjs

update-public-api: build
	node scripts/public-api.mjs update

check-themes:
	node scripts/check-themes.mjs

check-glyphs: build
	node scripts/check-glyphs.mjs

gates: build storybook-build
	pnpm gates $(if $(G),-g '(^| )($(G))(:| |$$)') $(if $(V),--project=$(V)) $(if $(SHARD),--shard=$(SHARD))

list-checks: storybook-build
	pnpm list-checks

gate-map: storybook-build
	node gates/map/build.ts $(if $(FRESH),--fresh)

screens: storybook-build
	node scripts/shoot-screens.mjs

ci: setup check-format lint build check-public-api check-themes check-glyphs test storybook-build gates
