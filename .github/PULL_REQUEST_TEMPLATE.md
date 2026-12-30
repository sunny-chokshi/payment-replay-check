## What changed?

Describe the problem and how this change addresses it. Link a public issue if relevant.

## How can a reviewer verify it?

Give the smallest fictional example, steps to reproduce and the expected result. For a change to grouping or classification, explain which field changes the outcome. For the CLI, include the expected exit code.

## Checks

Mark what applies and explain anything skipped.

- [ ] I used only fictional data, with no customer records, credentials or private logs.
- [ ] I added or updated a regression case for changed behavior.
- [ ] I ran `node build.cjs` and included any regenerated pages after editing the source.
- [ ] I ran `node test.cjs` and checked affected browser or CLI behavior, including offline use.

If this concerns a potential vulnerability, stop before opening a public pull request and follow the [security policy](https://github.com/sunny-chokshi/payment-replay-check/security/policy).
