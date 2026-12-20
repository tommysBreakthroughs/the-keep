# AWS Amplify Your Ideas — submission copy

Replace every bracketed placeholder with the owner's public link before
submitting. This file is a ready-to-paste drafting source, not a submission that
has already been made.

## Project fields

- **Project title:** The Keep — a private museum of what you keep
- **Category tag (choose exactly one):** `#personal-expression`
- **Live Amplify URL:** https://the-keep-museum.amplify.app
- **Public GitHub repository:** https://github.com/tommysBreakthroughs/the-keep
- **Demo video:** https://youtu.be/p-zA_3hmOfA
- **Builder Center article:** [PUBLISHED ARTICLE URL — this file contains the article text]

**Short description (project card):**

The Keep is a local-first museum for the small things you would rescue from a
flood. Photograph one to seven objects, name them, and write down the memory
that makes them yours. The app turns your cabinet into an exhibition, a
print-ready catalogue, and a self-contained HTML file you can keep or send. No
account, no upload, no tracking. Image labels are suggested by a small model
running on-device.

**Longer project summary:**

The Keep is a working React/Vite web app deployed on AWS Amplify Gen 3. It uses
a real photo pipeline, local IndexedDB storage, a real MobileNet image classifier
running in TensorFlow.js, optional voice-note recording, a print stylesheet, and
a self-contained HTML exporter. User images, audio, and stories never leave the
browser. The sample exhibition uses CC0 images and records from the Art Institute
of Chicago; the sample memories are labelled examples.

## Video description

Paste this at the very beginning of the video description so the required
hashtag is the first thing in the description. The rules also require a verbal
mention of the competition in the video.

```text
#AWSAmplifyCompetition
The Keep is a private, local-first museum for the small things you would rescue from a flood. Photograph one to seven objects, name them, and write down the memory that makes them yours. The app turns your cabinet into an exhibition, a print-ready catalogue, and a self-contained HTML file you can keep or send. No account, no upload, no tracking. Image labels are suggested by a small model running on-device.

Built for the AWS Amplify Your Ideas Competition, #personal-expression. Entry: [PASTE ENTRY URL OR LEAVE OUT].
```

## Builder Center article (copy / paste, then add links)

**Title:** The Keep: a private museum of what you keep

Every family has a box that is not supposed to be a box. A drawer, a tin, a
cupboard. Inside is a button from a coat, a ticket from a first train, a cup that
survived a move. None of it is worth much. All of it is the only copy.

When a home is cleared, the object usually goes first and the story goes with
it. I wanted a small tool that asks for the story before that happens — a tool
that treats a button with the same care as a museum treats a sculpture.

## The problem

Most personal history is not in an archive. It is in ordinary objects and in
the informal knowledge of the people who kept them. When someone downsizes,
moves into care, or dies, the stories attached to those objects are rarely
written down. Big genealogy platforms ask for dates and names. Photo back-up
services store files. Neither gives a person a simple ritual for one cup and
the memory that made it worth carrying across a border.

I wanted The Keep to be the opposite of a storage unit. Seven objects, five
suggested, not five thousand. One clear photograph. A name in your own words.
A memory of a few sentences. An optional voice note, because some stories sound
different when the person who remembers them says them out loud.

## The idea

The Keep is a small, local-first museum. You begin with a sample cabinet, which
uses open-access object photographs and records from the Art Institute of
Chicago. The sample's first-person memories are clearly marked as examples: it
shows the ritual without pretending to know what a museum object meant to a
stranger's grandmother. Then you start your own cabinet.

The core loop is deliberately short:

1. Add a photograph. The app downsizes it, keeps it in the browser, and finds a
   palette from it. That palette becomes the mat behind the object in the
   exhibition.
2. Name it, date it if you can, and write the memory. A prompt reminds you of
   the questions worth asking: who put this in your hands, what would be lost,
   what do you remember that is not in the photograph.
3. Optionally record up to 30 seconds of voice. Some things are easier to say.
4. Finish the cabinet with a title and a cover note. The exhibition lays it out
   as a museum catalogue with labels, object numbers, and alternating spreads.
5. Print it, save it as a PDF, or download one self-contained HTML file with the
   images and voice notes embedded.

Every object has a source line when a source exists, so the sample's museum
records remain attached to the right objects. The object limit is not a
limitation I want to apologise for. It is the reason the result feels like a
cabinet instead of a feed.

## The technical build

I built The Keep with React, Vite, and TypeScript and deployed the static site
with the new AWS Amplify Gen 3 path. There is no application backend. That was
the central architectural choice, not a shortcut: the content people put in a
memory box is personal, and a local database is the right default.

- **Storage:** IndexedDB holds photographs, generated palettes, stories, voice
  notes, and the cover. The app never sends them to a server. It tells the user
  that clearing browser site data deletes the cabinet, so the download is its
  backup.
- **Images:** uploads are decoded, downscaled, normalised to a JPEG, and reduced
  to a small palette. The palette is used in the visual design rather than in a
  hidden dashboard.
- **The Keeper's Eye:** a MobileNet v2 model from TensorFlow.js runs in the tab.
  It returns a few label suggestions. It is often wrong in interesting ways — it
  called a teacup a "mixing bowl" — so the interface calls it a suggestion, not
  a verdict, and never uses it to hide or rewrite the user's name for the object.
- **Voice:** the browser's MediaRecorder API captures a 30-second voice note,
  which is stored beside the story. The written story is always primary, so the
  object is never audio-only or inaccessible.
- **Sharing:** the catalogue exporter assembles a complete HTML document with
  inline images and audio. A print stylesheet turns the exhibition into a
  paper catalogue. There is no server, no expiring link, and no account.

The application was built with the `aws-amplify` skill installed in the AWS
Agent Toolkit. The build agent followed that skill, and the skill is what made
the Gen 3 path concrete: `amplify.jsonc` with `deploy.install`,
`deploy.build`, `deploy.output_directory`, and `spa_fallback`, and the
`aws amplifygen3 create` / `aws amplifygen3 deploy` commands. The exact
terminal transcript is committed in the repository under
`docs/proof/agent-toolkit-transcript.txt`. The site is a static bundle on AWS
Amplify; no database, no functions, no analytics, and no Bedrock calls are
needed.

## The aha moment

I expected the hard part to be the AI. It was not. The hard part was deciding
what not to build.

My first version had an account, a sync button, and a search box. Every one of
those features made the app feel less like a memory box and more like a
product. The moment I removed them, the design clarified: the photograph is the
object, the name is the label, the memory is the label text, and the export is
the museum. Local-first stopped being a technical preference and became the
thesis. The cloud was the wrong default for a shoebox.

That decision also shaped the AI feature. The useful part of image labels was
never "identify this object correctly." It was giving someone a first word when
they are staring at a photo of a cup they have owned for thirty years. The
Keeper's Eye is small, local, and allowed to be wrong. Its job is to start a
sentence, not to end one.

## A tip for the community

If you are building with AWS Amplify Gen 3 and a coding agent, install the
Amplify skill first:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

Then read the skill's `references/getting-started.md`, `references/core-app.md`,
and `references/core-routes.md` before writing deployment files. The skill knows
that an existing app with a `spa_fallback` needs a Gen 3 `amplify.jsonc`, not a
legacy `amplify.yml`, and it knows the difference between `create` and `deploy`.
That saved a day of guessing at flags.

My second tip is about the build test. If your app's central claim is "nothing
leaves the browser," put that claim in a test. The repository's Playwright test
records network requests during the add-object, image-label, voice-note, save,
and reload flow and asserts that there are zero external HTTP requests. A privacy
claim that is not tested is just a sentence on a landing page.

## What I learned and what I would do differently

I learned that the most difficult accessibility work is not a checklist. A
museum label has to work at 390 pixels wide, with a screen reader, with reduced
motion, and when the image fails. The app has a native dialog, labelled inputs,
visible focus styles, a print stylesheet, and an audio feature that never
replaces the written story. The automated axe scan is clean, but real testing
with older adults and with people who are downsizing is still the next step.

I would also start with a physical prototype. I spent time on a backend model
before discovering that the strongest version was a local app whose final
artefact is a file. The next time I would make the paper catalogue first and
build backwards from it. I would test the seven-object cap with people who
actually keep things, not with a sample cabinet. I would record a real voice
note from a real object in the demo rather than using a museum object's image.
And I would add a deliberate "start over" path, with an explicit confirmation,
before the first user asked for it.

## What it costs to run

The site is a static Vite bundle on AWS Amplify. There is no database, no
functions, no server, no third-party model API, and no analytics. Within the AWS
Free Tier allowance for Amplify Hosting, the monthly cost is $0. The only large
asset is the lazy-loaded MobileNet model, which adds a one-time download the
first time someone uses the label suggestion. If the free tier is exceeded in
the future, the next step is a paid Amplify plan, not a redesign.

The sample images and records are used under CC0 from the Art Institute of
Chicago and are credited in the repository and in the app.

## Try it

- Live app: https://the-keep-museum.amplify.app
- Code: https://github.com/tommysBreakthroughs/the-keep
- Video: https://youtu.be/p-zA_3hmOfA
- Category: #personal-expression

## AI-assistance disclosure

I directed an AI coding agent (DeepSeek Harness) to implement and test the
application, to follow the AWS Amplify Agent Toolkit skill, and to draft this
article and the demo narration. I reviewed the result, own the account and the
deployment, and am responsible for the submission. The on-device image labels
are produced by a MobileNet model running in the browser; no images or audio
are sent to a model API. The sample memories and the synthetic demo narration
are disclosed in the repository. This project has not been published before.
