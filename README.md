# The Keep — a private museum of small things

**A local-first web app for the objects you would rescue from a flood.**

Photograph one to seven small things, name them, and write down the memory that
makes them yours. The Keep turns your cabinet into an editorial exhibition, a
print-ready catalogue, and a self-contained HTML file you can keep or send. It
is built for the AWS Amplify Your Ideas Competition, category
**#personal-expression**.

**Status:** locally complete and verified. Not yet deployed, uploaded, published,
or submitted. The AWS account, live Amplify deployment, public GitHub repo,
public video, Builder Center article, and final submission are owner-only steps.

![The Keep sample exhibition](docs/screenshots/01-hero.png)

## Why it exists

Most family history is not in an archive. It is in a cup, a button, a shoe, a
voice note, or a receipt that someone kept for a reason nobody wrote down. When
a home is cleared, the object often goes before the story is asked for.

The Keep makes the asking easy. It gives a person a small ritual — one picture,
a name, a memory, optionally a 30-second voice note — and a place for the
result that does not feel like a database. The cap of seven objects is the
product: a cabinet, not a storage unit.

## What it does

- **A sample exhibition** to explore before adding anything. The five objects
  and their records are CC0 works from the Art Institute of Chicago; their
  first-person memories are explicitly marked **Example story**.
- **Add an object** with a drag-and-drop or file-picker photo. Images are
  downscaled and kept as JPEG data in the browser. A palette is extracted from
  the photo and used to mat it in the exhibition.
- **The Keeper's Eye** suggests image labels using a MobileNet v2 model running
  on-device through TensorFlow.js. The suggestions are optional and editable.
- **A written memory plus an optional 30-second voice note.** Everything is
  stored together in IndexedDB on the device.
- **An exhibition** with museum-style object labels, alternating image/text
  spreads, object reordering, and an editable cover (title, subtitle,
  introduction, keeper's note, accent color).
- **Print-ready catalogue** through a dedicated print stylesheet.
- **Download HTML / Share catalogue** produces one self-contained `.html` file
  with images and voice notes embedded. There is no hosted gallery and no link
  that expires.
- **Seven-object limit** to keep the ritual small and the exported file portable.

![Adding an object with an on-device label suggestion](docs/screenshots/03-add-object-photo.png)

## Privacy and data flow

Your images, audio, and stories stay in the browser. There is no account, no
application server, no database, no analytics, and no paid API. The static site
is served by AWS Amplify; the browser only fetches the shell, fonts, sample
images, and the local MobileNet weights. No user content leaves the tab.

See [docs/ARCHITECTURE.svg](docs/ARCHITECTURE.svg) (and
[docs/ARCHITECTURE.png](docs/ARCHITECTURE.png)) for the full picture, including
the owner-only build path. `amplify.jsonc` is the Gen 3 configuration; the
Amplify skill in the AWS Agent Toolkit was used to choose it and the deployment
commands.

![The Keep architecture](docs/ARCHITECTURE.png)

## Verified behavior

| Check | Result |
|---|---|
| Unit tests (`npm test`) | **25 passed / 25**, five files |
| Browser tests (`npm run test:e2e`) | **3 passed / 3** in headless Google Chrome on macOS |
| Accessibility | Axe scan of the sample view: **0 violations** |
| Privacy in the browser test | **0 external HTTP requests** during add/vision/audio/save/reload |
| Production build (`npm run build`) | passes; Vite 7.3.8, TypeScript 5.9.3 |
| Local production preview | `npm run preview` → http://127.0.0.1:4173 |
| Paid services | none; no API keys, no Bedrock, no account |

The three browser tests cover: the sample and downloadable catalogue; adding a
photo with on-device labels, recording a voice note, editing the object and
cover, reloading with persistence, and asserting there are no external network
requests; and a 390 px phone viewport with no horizontal overflow. The test
session captures real screenshots from the running app under
[docs/screenshots](docs/screenshots/).

## Run it locally

Requires Node.js 22 or newer (the Amplify build image uses Node 24).

```bash
npm ci
npm run dev          # http://127.0.0.1:5173
npm run build        # production bundle in dist/
npm run preview      # production preview, http://127.0.0.1:4173
npm run test         # 25 Vitest unit tests
npm run test:e2e     # 3 Playwright tests; uses the local Google Chrome channel
npm run verify       # unit tests + production build + browser tests
```

Note: the Playwright config uses the installed Google Chrome (`channel: chrome`).
If Chrome is not present on a CI runner, install Chromium with
`npx playwright install chromium` and remove `channel: 'chrome'` from
`playwright.config.ts`.

## Deploy path (owner only — not done in this workspace)

The repository root contains the Gen 3 configuration:

```jsonc
{
  "name": "the-keep-museum",
  "deploy": {
    "install": "npm ci",
    "build": "npm run build",
    "output_directory": "dist"
  },
  "spa_fallback": "/index.html"
}
```

The exact commands for the owner are in
[docs/OWNER_UPLOAD_CHECKLIST.md](docs/OWNER_UPLOAD_CHECKLIST.md). The short
version, after installing AWS CLI v2 and signing in:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
aws amplifygen3 create --name the-keep-museum
aws amplifygen3 deploy -e production
```

No AWS credentials existed in this session. No app, environment, domain, or
billable resource was created. The AWS Free Tier terms may require a credit card
on file; AWS's own rules say an AWS Free Tier account does not automatically
convert to a paid account and AWS will not charge it without consent.

A `Dockerfile` and `nginx.conf.template` are included for a local or Render
Free static preview; the template honours the injected `PORT`. They are **not** the competition deployment path; the AWS ship gate
requires a live Amplify deployment.

## Competition fit

- **Category:** Personal expression — a tool for creating and sharing a
  personal museum, not a social network.
- **Why it is original:** it treats digital memory as an object-centred ritual
  and an exportable artefact, not a feed. The local-first architecture is a
  deliberate design choice for intimate material.
- **Why it is a working product:** real photo processing, palette extraction,
  a real on-device image classifier, real audio recording, local persistence,
  a real exported HTML catalogue, print support, keyboard focus, and responsive
  layout.
- **Cost to run:** $0/month on Amplify Hosting within the free tier for this
  static site; no backend, no paid AI, no database. The only sizable asset is
  the 13 MB (4 shards) MobileNet model, loaded lazily on the first photo.
- **No paid keys:** no OpenAI, Anthropic, Google, or AWS Bedrock keys are used.

## Sample data and credits

The sample exhibition uses five objects from the Art Institute of Chicago's
open-access collection (CC0):

- *Teacup*, 1933.962, China, c. 1795, gift of Emily Crane Chadbourne.
- *Child's Shoe*, 1939.452, England, 16th century, gift of Mrs. J. Ogden Armour
  through the Antiquarian Society.
- *Georgia O'Keeffe—Hands and Thimble*, 1949.745, Alfred Stieglitz, 1919,
  Alfred Stieglitz Collection.
- *Thimble-Shaped Vinaigrette*, 1975.989, possibly England, c. 1840, gift of
  Anna Mantel Fishbein.
- *Button*, 1912.1223, Wedgwood Manufactory, late 18th century, The Frank W.
  Gunsaulus Collection of Old Wedgwood.

Images and object records are CC0. The first-person stories are written
examples and are labelled in the UI. The sample is not a claim about the
objects' histories.

See [docs/THIRD_PARTY.md](docs/THIRD_PARTY.md) for the full license and data
notes.

## Limitations and honest next steps

- Verifying a UX with older adults, people downsizing, and people who have lost
  someone requires real user testing. None has happened yet.
- There is no cloud backup by design. Clearing browser site data removes the
  cabinet; the app says so. The download is the backup.
- Voice notes are optional and browser-dependent. The tested path is Chrome on
  macOS. Safari/Firefox use their own MediaRecorder formats.
- The image labels are a small general-purpose classifier, not an
  object-recognition specialist. A wrong label is visible as a suggestion only
  and is ignored by the exhibition.
- The synthetic narration in the demo video is a placeholder; the owner should
  record the provided script.

## Deliverables

- App source: this directory; `npm run verify` is green.
- [Owner upload checklist](docs/OWNER_UPLOAD_CHECKLIST.md)
- [Submission copy and Builder Center article](SUBMISSION_COPY.md)
- [AI disclosure](AI_DISCLOSURE.md)
- [Agent Toolkit proof transcript](docs/proof/agent-toolkit-transcript.txt)
- [Architecture](docs/ARCHITECTURE.svg) / [PNG](docs/ARCHITECTURE.png)
- [Screenshots](docs/screenshots/)
- [Demo recording script](docs/demo/RECORDER_SCRIPT.md)
- [Demo video](docs/demo/the-keep-walkthrough.mp4)

MIT License. See [LICENSE](LICENSE).
