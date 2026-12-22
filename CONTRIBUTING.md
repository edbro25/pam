# Contributing to Pam

Thanks for building on Pam. The goal is to stay small: a feature earns its place by making Pam more useful by voice without making it harder to run.

## Easy first contributions

- **A persona.** Add one `.md` file to [`personas/`](personas/), following the format in [`personas/README.md`](personas/README.md). Try it for a few minutes by voice before you send it, because a persona that reads well can still sound wrong out loud.
- **A tool.** Add one `.ts` file to [`tools/`](tools/), following [`tools/time.ts`](tools/time.ts). Keep it fast, keep secrets in environment variables, and say in the pull request what it needs (for example an API key).
- **A fix or a translation.** Look for issues labeled [`good first issue`](https://github.com/edbro25/pam/labels/good%20first%20issue).

## Before you open a pull request

1. Run it: `npm install && npm start`, then open http://localhost:8787.
2. Try your change by voice, on a phone if you can.
3. Keep it lean: no new dependencies or build steps without talking about it in an issue first.

## Ideas and bugs

Open an issue. For a bug, say what you said, what you expected, what happened, and which browser and phone you used.

## License of contributions

Pam is licensed under the [Functional Source License (FSL-1.1-ALv2)](LICENSE.md).

By submitting a contribution, you agree that it may be distributed under Pam's current license and under any license terms the maintainer chooses for Pam in the future, including commercial terms, and you confirm that you have the right to contribute it.
