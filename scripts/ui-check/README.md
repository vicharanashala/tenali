# UI check

Opens every module tile on a live Tenali site as a guest, at desktop (1280x800) and phone (390x844) sizes, tries one step, and reports what looks broken. Modules are found on the page, so new tiles are picked up without writing a script for them.

## Run it

Needs Google Chrome and the Node version in `.nvmrc`.

```sh
cd scripts/ui-check
npm ci
node crawl.cjs --out run                  # all modules
node crawl.cjs --out run --only Angles    # some modules
node crawl.cjs --out run --base https://tenali.fun/summership/
node judge.cjs run                        # optional: Claude screenshot review
node report.cjs run                       # writes run/report.md
```

## What it records

Page errors, console errors, failed requests, sideways scrolling, controls hidden under floating elements, and two screenshots per view.

The one step it tries: open "Test" or the first sub-card if the module starts on a menu, press Start, then type `1` or pick the first option. A wrong-answer message is therefore expected.

## Claude review (optional, local only)

`judge.cjs` sends each module's screenshots to Claude through the `claude` command line tool, with tools switched off. It needs Claude Code installed and signed in, and uses one call per module. Its findings are suggestions: check each one before filing it. It does not run on GitHub.

## On GitHub

`.github/workflows/ui-check.yml` runs the Playwright part every Monday at 08:00 IST, and on demand from the Actions tab. The report is shown on the run page and the screenshots are attached to it. The run fails only if fewer than half of the views could be tested. It checks the **live site**, not the code in a pull request.

## Safety on a live site

Guest only, one page at a time with a pause between modules, each module in a fresh browser profile. Requests that write to login, account, feedback, report, battle, room, proctoring, saved progress or code-run paths are blocked, and the report lists what was blocked. Quiz answers are still sent, because that is what is being tested. Battle and playground modules are skipped.

## Limits

- Only the first step of each module is tried.
- Nothing behind a login is tested.
- The home page and landing page are not checked themselves.
