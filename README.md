# The Keep: a private museum of small things

Photograph up to seven small objects, name them, and write down the memory that
makes each one yours. The Keep hangs them like an exhibition, prints them as a
catalogue, and lets you seal a copy for someone else, on a day you choose.

**AWS holds the box. The link holds the key.**

- Live app: https://the-keep-museum.amplify.app
- Film (89 seconds): https://youtu.be/uvTGHiL7DWE
- Entry for the AWS Amplify Your Ideas Competition, **#personal-expression**

![The Keep sample exhibition](docs/screenshots/01-hero.png)

## Why it exists

Most family history is not in an archive. It is in a cup, a button, a shoe, or a
receipt that someone kept for a reason nobody wrote down. When a home is cleared,
the object often goes before anyone asks for the story.

The Keep makes the asking easy: one picture, a name, a memory, and a voice note
of up to 30 seconds if you like. Seven objects is the limit on purpose. It is a
cabinet, not a storage unit.

## What it does

- **A sample exhibition** to look at first. Its five objects are CC0 works from
  the Art Institute of Chicago. Their first-person memories are invented and
  marked **Example story**.
- **The Keeper's Eye** suggests a first word for a photograph with a MobileNet
  model that runs in the browser. It is often wrong, so it only ever suggests.
- **An exhibition and a catalogue.** Museum labels, an editable cover, a print
  stylesheet, and one self-contained HTML file to download or share.
- **A sealed copy.** Lock the cabinet in a box that only your link can open, at
  once or not before a certain day. It is also the way onto a new device.

![Sealing a copy for a certain day](docs/screenshots/11-seal-a-copy.png)

## How a sealed copy works

![The Keep architecture](docs/ARCHITECTURE.png)

1. The browser makes the pictures a little smaller, compresses the cabinet, and
   encrypts it with AES-256-GCM under a new random key
   ([`src/lib/box.ts`](src/lib/box.ts)).
2. The locked box goes to one small Node server on AWS Amplify Gen 3
   ([`server/boxes.mjs`](server/boxes.mjs)), which puts it into a private Amazon
   S3 bucket ([`infra/keep-boxes.yaml`](infra/keep-boxes.yaml)).
3. The key goes into the link, after the `#`. Browsers do not send that part to
   any server.
4. Whoever has the link asks the server for the box. Before the opening day the
   server answers `423 Locked`, by its own clock. Afterwards the box is unlocked
   in that person's browser and treated as untrusted input.
5. The opening day is bound into the encryption. If it were changed on the
   shelf, the box would no longer open.
6. S3 Lifecycle deletes every box on its own, 30 to 60 days after it opens. The
   sender can destroy it earlier from the browser that sealed it.

If you never press "Seal the box", nothing you add is sent anywhere. The page's
own security policy (`connect-src 'self'`) makes the browser refuse to contact
any other website.

### What this does not protect against

- **The link is the key.** Anyone who gets it can open the box once its day has
  come.
- **The day is a promise kept by a server, not by mathematics.** The person who
  runs the bucket and a person who holds the link could open a box early if they
  worked together. Neither can do it alone.
- **You trust the code this site serves**, as with every web app that encrypts in
  the browser. That is why it is open source.
- **AWS sees what any web host sees:** IP addresses, times, and the size of a box.
- **A box is not an archive.** It is deleted on its own. The HTML file is the copy
  that lasts.

## Checked behaviour

`npm run verify` runs everything below. Details are in
[docs/VERIFICATION.md](docs/VERIFICATION.md).

| Claim | How it is checked |
|---|---|
| Normal use sends nothing | A browser test builds a cabinet and finds no call to the server and no request to another website |
| AWS never gets the key or a word | A second, separate browser opens the link. Everything both browsers sent is searched for the key, the story, the name and the message |
| A box stays shut until its day | The visitor's clock is set past the date. The page and a direct request are both refused |
| Nobody can swap the date, the box or the key | Unit tests change each of them. The box does not open |
| A hostile box cannot do harm | Remote pictures, script links and style tricks are dropped when a box is opened |
| The screens are accessible | Axe finds no violations on the sample, the seal dialog, and the sealed and ready pages |

## Run it locally

Needs Node.js 22 or newer. The browser tests use an installed Google Chrome.

```bash
npm ci
npm run shelf        # the box server with an in-memory store, port 4174
npm run dev          # the app, http://127.0.0.1:5173
npm run verify       # unit tests, production build, browser tests

# the same browser tests against the live site
KEEP_URL=https://the-keep-museum.amplify.app npm run test:e2e
```

Without `npm run shelf` the app works as usual and sealing says it is switched off.

## Deploy it on AWS Amplify Gen 3

The bucket comes first, because the Amplify S3 integration connects an existing
one. Both commands create resources in your AWS account.

```bash
aws cloudformation deploy --stack-name the-keep-boxes --template-file infra/keep-boxes.yaml
aws amplifygen3 integration connect s3 --name boxes --id <bucket name from the stack> --env production
aws amplifygen3 deploy -e production
```

`npm run build:amplify` builds the site and packages it with the server through
`@aws-amplifygen3/adapter-nodejs`. The integration gives the server short-lived
credentials for that one bucket, so there are no access keys to store.

## What it costs

The app has hard limits: 4 MB per box, 500 boxes at a time, and a cap on new boxes
per hour. A full shelf is 2 GB. At the S3 Standard list price of about $0.023 per
GB and month, that is about five cents a month before any free allowance.

## Limits and next steps

- Nobody outside the project has tested it yet. The people it is meant for, those
  who downsize a home or who have lost someone, should be the first.
- Checked in Chrome on macOS only. Safari and Firefox record voice notes in other
  formats.
- An opening day can be at most 90 days ahead. "Open this when you turn eighteen"
  would need someone to promise to keep the shelf for that long.

## Credits

The sample uses open-access images and records (CC0) from the Art Institute of
Chicago: *Teacup* (1933.962), *Child's Shoe* (1939.452), *Georgia O'Keeffe—Hands
and Thimble* (1949.745), *Thimble-Shaped Vinaigrette* (1975.989) and *Button*
(1912.1223). See [docs/THIRD_PARTY.md](docs/THIRD_PARTY.md) for all licences and
[AI_DISCLOSURE.md](AI_DISCLOSURE.md) for how AI was used.

MIT License. See [LICENSE](LICENSE).
