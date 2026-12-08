.PHONY: setup audit lint format check-format build test storybook storybook-build ci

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
