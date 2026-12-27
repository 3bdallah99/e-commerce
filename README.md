# E-Commerce

Our custom online store, built by a small team working with AI agents.

## First-time setup

You need [Git](https://git-scm.com), [Node.js 26](https://nodejs.org) and [Docker](https://docs.docker.com/get-started/get-docker/), with Docker running.

```bash
npm ci
```

```bash
npm run setup
```

```bash
npm run dev
```

Open http://localhost:3000. You should see the sample products. To open `/admin`, sign in with the `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` that setup wrote to your `.env`.

## Everyday work

1. Pick one task and tell the others, so two agents don't build the same thing.
2. Update `main`, then create a branch such as `feat/cart`.
3. Give your agent the task. Claude Code and Antigravity both load [AGENTS.md](AGENTS.md).
4. Run `npm run check`, then try the change in the browser yourself.
5. Open a pull request. A teammate reviews it before it is merged, however good the agent says it is.

After pulling changes from `main`, run `npm ci` and `npm run setup` again. It keeps your local data.

## Docs

- [AGENTS.md](AGENTS.md) – rules for people and agents
- [docs/decisions.md](docs/decisions.md) – our tech stack, and what is still open
