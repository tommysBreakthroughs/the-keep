# Submission text

Source of the Builder Center article, the project card and the video description.

## Project card

- **Title:** The Keep — a private museum of what you keep
- **Category:** `#personal-expression`
- **Live app:** https://the-keep-museum.amplify.app
- **Code:** https://github.com/tommysBreakthroughs/the-keep
- **Video:** https://youtu.be/uvTGHiL7DWE

**Short description**

The Keep is a private museum for up to seven small things. Photograph them, name them, and write down the memory that makes each one yours. Then seal a copy for someone, on a day you choose. AWS holds the box. The link holds the key.

## Video description

```text
#AWSAmplifyCompetition
The Keep is a private museum for up to seven small things. Photograph them, name them, and write down the memory that makes each one yours. Then seal a copy for someone, on a day you choose. AWS holds the box. The link holds the key.

Try it: https://the-keep-museum.amplify.app
Code: https://github.com/tommysBreakthroughs/the-keep

Made for the AWS Amplify Your Ideas Competition, #personal-expression. The app scenes are recorded live. The voice is synthetic. The objects are open-access works (CC0) from the Art Institute of Chicago, and the memories in the film are invented examples.
```

## Article

<!-- ARTICLE START -->
**AWS holds the box. The link holds the key.**

Every family has a box that is not supposed to be a box. A drawer, a tin, a cupboard. Inside are a button from a coat, a ticket from a first train, a cup that survived a move. None of it is worth much. All of it is the only copy.

When a home is cleared, the object usually goes first, and the story goes with it. The Keep asks for the story before that happens.

## What it is

The Keep is a private museum for up to seven small things. You add a photograph, a name, and the memory that makes the thing yours. If you like, you add a voice note of up to 30 seconds. The app hangs the result like an exhibition, prints it as a catalogue, and saves it as one HTML file.

Seven is the limit on purpose. Photo services store everything and ask nothing. Genealogy sites ask for dates and names. Neither makes you sit down with a single cup and say why it was worth carrying.

You can look around first. The app opens with a sample cabinet of five open-access objects from the Art Institute of Chicago. The memories beside them are invented, and each one is marked "Example story".

## The problem with a perfectly private museum

The first version went online on 20 December with a simple promise: nothing leaves your browser. The promise was true, and it had a catch that the app admitted on its own About page. Clear your site data, and the museum is gone.

That is a strange thing to say in an app about not losing things. You could download the cabinet as a file, but a file with your family's photographs and voices sits readable in every mailbox it passes through.

The usual answer is an account and a cloud backup. Here that is a bad trade. These are the most personal things in the house, and whoever runs the server could read them.

## The aha moment

A copy can leave your browser and still be private, as long as nobody on the way can read it. So the copy is split in two. AWS holds the box. The link holds the key. Each is useless without the other.

When you press "Seal the box", your browser compresses the cabinet and encrypts it with a new key. The locked box goes to Amazon S3. The key goes into the link, behind the # sign, and browsers never send that part of an address to a server. You give the link to a person, the way you would hand over a key.

The split made a second idea possible. A box can have an opening day: a birthday, an anniversary, the day after the move. Until then the server refuses to hand it over. It goes by its own clock, so changing the date on your phone does nothing. The day is also bound into the encryption. If someone changed it on the server, the box would no longer open.

## How it is built

- **The app** is React, Vite and TypeScript. Your cabinet is stored on your device, in IndexedDB.
- **The Keeper's Eye** is a small MobileNet model that runs in the browser with TensorFlow.js. It suggests a first word for a photograph. It called the sample teacup a "mixing bowl". That is fine, because its job is to start a sentence, not to finish it.
- **AWS Amplify Gen 3** serves the static site and one small Node server under `/api`. The server takes a box, reads its label, hands it over, or destroys it. It never has a key.
- **Amazon S3** keeps the boxes in a private bucket, connected through the Amplify S3 integration, so there are no access keys to store. A conditional write (`If-None-Match: *`) makes sure that a box is never replaced.
- **S3 Lifecycle** deletes every box 30 to 60 days after it opens. The sender can destroy it earlier.

The app was built with the AWS Amplify skill from the AWS Agent Toolkit. It shaped the design: what it says about the limits of Gen 3 led straight to the first tip.

## Three tips for other builders

**1. Let a folder name do the work of a scheduler.** Amplify Gen 3 has no scheduled jobs, and the role that comes with its S3 integration cannot tag objects. So "tag it and expire it" does not work. One prefix per lifetime does: `boxes/030/`, `boxes/060/`, `boxes/090/`, `boxes/120/`, each with its own S3 Lifecycle rule. The server picks the prefix when it writes the box, and S3 does the forgetting.

**2. Do not build into `dist` when you use the Node adapter.** `@aws-amplifygen3/adapter-nodejs` empties its output directory before it copies your static files, so it refuses to run if the two are the same. Set `deploy.output_directory` to `.amplify` in `amplify.jsonc`.

**3. Turn the privacy sentence into a test.** The Keep's browser test seals a cabinet and opens the link in a second, separate browser. It records everything both of them send and searches it for the key and for the private words in the cabinet. If one turns up, the test fails. To be sure, the key was leaked once on purpose, and the test caught it. A static site on Gen 3 cannot set response headers, but a Content-Security-Policy inside the page works. With `connect-src 'self'` the browser itself refuses to send anything to another website.

To start, install the skill with `aws agent-toolkit add-skill --skill-name aws-amplify` and have your agent read `core-app.md` and `integration-aws.md` before it writes code.

## What I learned and what I would do differently

**Start with the goodbye.** The first version treated the export as the last step. But an app like this is about how a cabinet gets from one person to another. Next time that question comes first.

**Say what you cannot promise.** Whoever has the link can open the box. The opening day is kept by a server, not by mathematics. And you have to trust the code this site serves, which is why it is open source. The README lists these limits.

**Ninety days is short.** "Open this when you turn eighteen" needs someone who promises to keep the shelf for that long. That is a question of responsibility more than of code, and it is still open.

**It has not met its people yet.** Nobody outside the project has tested it. The next step is to sit down with people who are clearing a home and watch where they stop.

## What it costs to run

It runs on the AWS free plan, so it costs $0 today. The app also has hard limits: 4 MB per box and 500 boxes at a time. A full shelf is 2 GB, which is about five cents a month at the S3 list price. The image model runs on the visitor's device, so it costs nothing per use.

## Try it

- Live app: [https://the-keep-museum.amplify.app](https://the-keep-museum.amplify.app)
- Code: [https://github.com/tommysBreakthroughs/the-keep](https://github.com/tommysBreakthroughs/the-keep)
- Video: [https://youtu.be/uvTGHiL7DWE](https://youtu.be/uvTGHiL7DWE)
- Category: #personal-expression

## How AI was used

AI coding agents built this app for me. DeepSeek Harness wrote the first version. Claude Code added the sealed copy and its tests, and drafted this article. I approved what is published and I am responsible for it. The only AI inside the app is the image model in your browser. The voice in the video is synthetic.
<!-- ARTICLE END -->
