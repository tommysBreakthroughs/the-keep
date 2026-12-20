# Demo video

`scripts/make-demo.mjs` films the running app and cuts the video. Scenes 2 to 9 are
live recordings of the real app, in real time. The words are in
`scripts/demo-narration.json` and appear as captions.

| # | On screen | Narration |
|---|---|---|
| 01 | Title card | This film was made for the AWS Amplify Your Ideas Competition. The Keep is a private museum for the small things you want to remember. |
| 02 | The sample exhibition, scrolling | Most family history is not in an archive. It is in a cup, a child's shoe, a button. When a home is cleared, the story often leaves with the object. |
| 03 | Adding a photograph, with the real suggestions | So you add a photograph. A small image model, running inside your browser, offers a first word. It is often wrong. It called this teacup a mixing bowl. |
| 04 | Typing the name and the story | You give it its real name, and you write down the memory that makes it yours. You can add your voice, too. |
| 05 | The finished cabinet | The app hangs your cabinet like an exhibition. Up to seven objects, because this is a cabinet, not a storage unit. |
| 06 | The About dialog | All of it stays in this browser. That is private. It is also fragile. Clear the browser, and the museum is gone. |
| 07 | Sealing a copy for a certain day | So you can seal a copy. Your browser locks it, and only the locked box goes to Amazon S3. The key stays in your link, in the part that browsers never send to a server. |
| 08 | The link before its day | Choose a day, and the box stays shut until then, even if someone moves their clock. |
| 09 | Opening a box in a second browser | When the day comes, the link unlocks it, in the browser of the person you gave it to. AWS never sees a title, a picture, or a word. |
| 10 | The architecture drawing | The Keep was built with the AWS Amplify skill from the AWS Agent Toolkit. One static site, one small server, and one private bucket that empties itself. |
| 11 | End card | What would you keep? |

The film names the competition in its first sentence and stays under three minutes.
The narration is a synthetic voice (Qwen3-TTS, Apache-2.0), not a person.
