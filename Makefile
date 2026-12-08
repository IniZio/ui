.PHONY: setup audit lint format check-format build test storybook storybook-build ci
.PHONY: check-public-api update-public-api check-themes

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

test: build
	pnpm test

storybook:
	pnpm storybook

storybook-build:
	pnpm storybook-build

ci: setup check-format lint build test storybook-build

# Public contract gates. Added to ci as extra prerequisites.
ci: check-public-api check-themes

check-public-api: build
	node scripts/public-api.mjs check

update-public-api: build
	node scripts/public-api.mjs update

check-themes:
	node scripts/check-themes.mjs
