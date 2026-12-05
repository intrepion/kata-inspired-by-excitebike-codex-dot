# Authored coverage

From the repository root with Node.js 24:

```sh
npm ci --prefix .github/coverage --ignore-scripts
npm run --prefix .github/coverage report
```

Measures authored engine and game runtime without imposing a coverage threshold. The report excludes generated JavaScript, tests and tooling.

The shipped engine tests and actual UI handlers run against temporary instrumentation. A deterministic Canvas, audio and clock fixture checks keyboard, touch, HUD, lap timing and finish flows; finishing positions are staged. These are not browser rendering or device audio checks.

To add real localhost Chromium rendering and keyboard controls to the report:

```sh
DIRT_CIRCUIT_COVERAGE_BROWSER=1 CHROMIUM_EXECUTABLE=/path/to/chromium npm run --prefix .github/coverage report
```

Omit the executable override if the pinned Playwright Chromium is installed.
The opt-in test verifies a real canvas race, steering and key release even
when the audio API is unavailable. The default report is unchanged.
