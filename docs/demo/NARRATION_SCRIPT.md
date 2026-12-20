# The Keep — demo narration script

**Video:** [the-keep-walkthrough.mp4](the-keep-walkthrough.mp4)  
**Duration:** 1:25.25  
**Resolution / codec:** 1440×900, H.264 + AAC  
**Narration:** synthetic macOS `say` voice (Samantha, rate 160). **This is not
a human voice.** The owner may use this version or, preferably, re-record the
same script in their own voice with [RECORDER_SCRIPT.md](RECORDER_SCRIPT.md).

This film is a captioned walkthrough edited from real, live captures of the
running app and the committed architecture diagram. It is not a continuous
screen recording. The first line contains the verbal mention required by the
AWS rules.

| # | Time | Visual | Narration / burned-in caption |
|---:|---|---|---|
| 1 | 0:00–0:08 | Dark title card with the three specimen photographs | This film was made for the AWS Amplify Your Ideas Competition. The Keep is a private museum of the small things you want to remember. |
| 2 | 0:08–0:18 | The public exhibition hero on the sample cabinet | Most family history is not in an archive. It is in a cup, a child's shoe, a button. When a home is cleared, the story often leaves with the object. |
| 3 | 0:18–0:28 | The add-object form: photograph, name, date, place, story, voice note | The Keep asks for one clear photograph of up to seven objects, a name, and the memory that makes it yours. You can add a thirty second voice note too. |
| 4 | 0:28–0:39 | The Keeper's Eye label lane with "mixing bowl" and "cup" | A small image model runs in your browser and suggests labels. It is often wrong. It called this teacup a mixing bowl. Its words are only suggestions. Yours are the ones that stay. |
| 5 | 0:39–0:48 | The About / privacy dialog | Everything lives in this tab. Photos, audio, stories. No account, no upload, no analytics, and no paid API. |
| 6 | 0:48–0:56 | The sample exhibition with the first object label | Then the app turns your cabinet into an exhibition with museum labels, a cover, and a print stylesheet for a paper catalogue. |
| 7 | 0:56–1:09 | The self-contained exported catalogue | Or download one self-contained HTML file with every image and voice note embedded. Because there is no cloud, the download is the backup. Keep it, email it, or share it. No server, no expiring link. |
| 8 | 1:09–1:23 | The architecture diagram | The Keep is built with the AWS Amplify skill in the AWS Agent Toolkit, using React and Vite, and runs as a static site on AWS Amplify Gen 3. No backend. That is the point. Nothing leaves the tab. |
| 9 | 1:23–1:25 | Dark end card: "What would you keep?" | What would you keep? |

Total: **85.25 seconds**, including 0.65-second pauses after each segment.

The edit was rendered with `scripts/make-demo.mjs` from
`scripts/demo-narration.json`; the intermediate frames are in `frames/`. The
video itself is the deliverable. Do not upload the 1:25 cut as a human-voiced
demo; it is a synthetic draft.
