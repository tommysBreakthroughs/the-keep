# What was checked, and how

**Date:** 2026-12-20. **Machine:** Apple M4, macOS, Node 26.3.1, installed Google
Chrome (headless) through Playwright 1.66.1.

```text
$ npm run verify

 Test Files  7 passed (7)
      Tests  46 passed (46)

  ✓  the sample cabinet renders, is accessible, and exports itself
  ✓  a visitor can build, record, edit and keep a cabinet locally
  ✓  the layout holds together on a phone
  ✓  a sealed copy travels to another browser, and neither its words nor its key are ever sent
  ✓  a box with a date stays shut, also when the visitor moves the clock
  ✓  the sender can destroy a box, and a damaged link says what is wrong
  ✓  the browser itself refuses to send anything to another website
  ✓  sealing and opening fit on a phone

  8 passed
```

The browser tests run against the production build and the real server code, with
an in-memory store in place of S3.

## Unit tests

- **Cabinet:** text clean-up, the seven-object limit, ordering, colours, storage in
  IndexedDB, and an HTML export that escapes everything a user typed.
- **Encryption** (`tests/box.test.ts`): a box opens with its own link and gives back
  the cabinet, the voice note and the message. It does not open with another key,
  another id, one changed byte, or a changed opening day. Nothing of the content or
  the key is visible from the outside.
- **Untrusted content:** remote pictures, SVG, script links, broken-out attributes,
  style tricks and an eighth object are dropped when a box is opened.
- **Server** (`tests/shelf.test.ts`): bytes come back unchanged and uncached. Before
  the day the answer is 423, whatever the visitor sends. A box is written once. Only
  the sender can destroy it. Oversized and malformed requests, writes from other
  websites, a full shelf and too many boxes per hour are refused.
- **S3 store:** the right key, condition and metadata are sent, and a missing object
  is told apart from a denied one.

## Browser tests for the sealed copy

The first one uses two separate browsers that share nothing but the link. It
records every request of both, with headers and bodies, and searches all of it for
the key (as text and as raw bytes), the name, the story and the message. It also
expects exactly one write, and no request to another website.

To make sure that this test can fail, the key was once leaked on purpose in a
request header. The test failed, and the change was removed.

Axe reports no violations on the sample, the seal dialog, the sealed page, and the
ready page.

## The package for AWS

`npm run build:amplify` packages the site and the server. The packaged server was
started the way Amplify starts it and run against a local S3 stand-in (moto), on a
bucket created from `infra/keep-boxes.yaml`:

| Step | Answer |
|---|---|
| Seal a 3.9 MB box | 201, stored under `boxes/030/` |
| Open it | 200, the same bytes |
| Write to the same id again | 409 |
| Open a dated box too early | 423 |
| Destroy with a wrong token, then with the right one | 403, then 204 |

`cfn-lint` has no findings on the template.

## On AWS

The app went to the preview environment first, was checked there, and then went to
production. On the live address, with the real S3 bucket:

- `KEEP_URL=https://the-keep-museum.amplify.app npm run test:e2e`: 8 passed.
- Every step in the table above got the same answer. The 3.9 MB box took 1.4 seconds
  to seal and 0.6 seconds to open.
- A box that should open in 91 days, a box over 4 MB, and a request that came from
  another website were refused.
- An opened box is sent with `cache-control: no-store`, and a destroyed one is gone
  at once.
- The permissions the server runs with, read back from the deployment: get, put,
  delete and list on this one bucket, its own logs, and its own cache.

## Not checked

- Nobody outside the project has used the app yet.
- Safari and Firefox.
- Voice notes were recorded with Chrome's test microphone, not a real one.
- S3 Lifecycle has not deleted a real box yet, because none is old enough. The rules
  are active, and the server refuses expired boxes on its own in any case.
- The optional `Dockerfile` serves the static app only. It is not used on AWS and was
  not built.
