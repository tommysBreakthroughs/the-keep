# Local verification record

**Date:** 2026-12-20 (Europe/Prague)  
**Machine:** Apple M4, 24 GB unified memory, macOS arm64  
**Toolchain:** Node 26.3.1, npm 11.16.0, Python 3.14.3, Vite 7.3.8,
TypeScript 5.9.3, TensorFlow.js 4.22.0, MobileNet 2.1.1, Playwright 1.66.1  
**Browser used by the checks:** installed Google Chrome (headless), via Playwright's
`channel: 'chrome'`.

## Commands and results

```text
$ npm run verify

> the-keep@1.0.0 verify
> npm run test && npm run build && npm run test:e2e

 Test Files  5 passed (5)
      Tests  25 passed (25)

vite v7.3.8 building client environment for production...
✓ built in 2.37s

Running 3 tests using 1 worker
  ✓  the sample cabinet renders, is accessible, and exports itself
  ✓  a visitor can build, record, edit and keep a cabinet locally
  ✓  the layout holds together on a phone
  3 passed (6.2s)
```

Exit code: **0**. A clean `npm ci` was also run before this final verification
and succeeded. These results were captured after the final save-state fix; the
app was not changed afterwards except for screenshot/video regeneration (which
only re-read the built app).

### Unit suite (Vitest, jsdom + fake-indexeddb)

Five files / 25 tests cover:

- text normalisation, object creation, the seven-object limit, add/update/remove/
  move, title/accent normalisation, object labels, story paragraphs;
- RGB/hex conversion, perceived colour distance, palette extraction with pure
  white/transparent fallback, readable foreground selection;
- duration, slug, and truncation helpers;
- IndexedDB round-trip and clearing through `src/lib/storage.ts`;
- HTML escaping, source-link sanitising, self-contained catalogue output, safe
  accent handling, and voice-note embedding.

### Browser suite (Playwright + Google Chrome)

1. **Sample + accessibility + export** — renders all five sample objects, runs
   `@axe-core/playwright`, and asserts **0 violations**. Clicks `Download HTML`,
   reads the downloaded file, confirms the title/objects are in it, and confirms
   the image is inlined as a data URL.
2. **Build + record + edit + persist + privacy** — starts an empty cabinet,
   uploads a photograph, waits for the on-device MobileNet label suggestions,
   fills the story, records a real fake-device MediaRecorder clip, saves,
   verifies the audio element, edits the object name, edits the cover, waits for
   the IndexedDB save state to become `saved`, reloads, and verifies all edits
   survived. It records every request and asserts **zero external HTTP requests**
   during the flow (the model and all assets are same-origin).
3. **Phone layout** — 390 px viewport; asserts the document scroll width does
   not exceed the viewport width.

The first browser test also validates the sample screenshot with an Axe scan of
the live DOM (no violations). The in-app About dialog states the privacy model.

## Production build

- Initial JS: **287.63 kB** (90.26 kB gzip).
- CSS: **28.38 kB** (6.64 kB gzip).
- TensorFlow.js + MobileNet are lazy-loaded on the first photo: **~1.16 MB**
  additional JS, plus the **13 MB** local model weights.
- Total `dist/`: **~17 MB** including sample images, fonts, and the local model.
- No backend, no database, no server code, no Bedrock, no paid API, no API keys.
- Build output is ignored by Git; the source, lockfile, and public assets are
  committed for the owner's Amplify build.

## Demo video

- File: `docs/demo/the-keep-walkthrough.mp4` — 3.4 MB.
- Streams: H.264 video 1440×900, 30 fps; AAC stereo 44.1 kHz.
- Duration: **85.25 seconds** (< 3 minutes).
- Captions are burned into every segment. The title card contains the required
  verbal mention of the **AWS Amplify Your Ideas Competition**.
- Narration is **synthetic macOS `say` voice (Samantha)**, not a human voice.
  `docs/demo/NARRATION_SCRIPT.md` gives the exact transcript; the owner should
  re-record using `docs/demo/RECORDER_SCRIPT.md` before submission if possible.
- The visuals are real captures of the running app and the committed architecture
  diagram, assembled as an edited captioned walkthrough (not a continuous
  screen recording).

## AWS Agent Toolkit evidence

- `aws-cli/2.44.5` was used locally from the official macOS package.
- `aws agent-toolkit add-skill --skill-name aws-amplify --agent universal`
  installed the **aws-amplify v3** skill at
  `~/.agents/skills/aws-amplify`.
- The skill's `getting-started.md`, `core-app.md`, `core-routes.md`, and
  `deployment-deploy.md` references were read and used; the resulting
  `amplify.jsonc` is in the project root.
- Full transcript: `docs/proof/agent-toolkit-transcript.txt`.
- No AWS credentials were configured and no AWS resource, deployment, upload,
  publication, or submission was created.

## Not verified

- The optional `Dockerfile` / `nginx.conf.template` were **not built** in this session
  because the Docker daemon was unavailable. They are not the AWS submission
  path; the required AWS path is `amplifygen3 deploy`.
- No real user testing with older adults, people downsizing, or bereaved
  families has happened. No compatibility testing on Safari/Firefox was done.
- The audio recording was tested with Playwright's fake microphone device, not a
  physical microphone.
- No live AWS Amplify deployment exists yet; this is the owner's step.
