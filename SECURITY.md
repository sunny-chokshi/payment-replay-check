# Reporting a security issue

Payment Replay Check inspects fictional payment and agent traces. It cannot verify settlement or authorize a retry, refund or charge.

## Report privately

Use the [maintainer's email link](https://sunny-chokshi.github.io/contact.html) with the subject **Payment Replay Check security report**. Start with a short description and ask for a private way to share any sensitive details.

Keep potential vulnerabilities out of public issues, pull requests and screenshots. Never include real payments, customer identifiers, credentials, provider exports or private logs.

## What to include

- The affected component, such as the hosted viewer, downloaded HTML, CLI or export.
- The release or commit, operating system and browser or Node.js version. For the hosted demo, include the date you observed the problem.
- What happened, what you expected and the potential impact. If needed, use the smallest fictional example that shows the problem.

Unexpected network activity, execution of imported content or disclosure of local information are examples of security concerns. Test only on your own local copy with fictional inputs. For ordinary classification disagreements without a security impact, use the [bug report form](https://github.com/sunny-chokshi/payment-replay-check/issues/new?template=bug.yml).

## Scope and follow-up

Reports about the current main branch, hosted demo and earlier downloads are welcome. Please identify the exact version so the maintainer can check whether the issue still affects current code. Older release files do not automatically receive fixes.

Please coordinate disclosure privately with the maintainer while the report is assessed. If you are unsure whether a finding is sensitive, start privately.
