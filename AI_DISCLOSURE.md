# How AI was used

The Keep was entered in the AWS Amplify Your Ideas Competition by Tomas Jan
Gebhardt. AI coding agents did the building, at his request:

- **DeepSeek Harness** designed and wrote the first version: the app, its tests,
  the documentation, the first article and the first video.
- **Claude Code** added the sealed copy (encryption, server, bucket template,
  screens and tests), redrew the architecture, and rewrote this documentation,
  the article and the video.

Both followed the `aws-amplify` skill from the AWS Agent Toolkit. See
[docs/proof/agent-toolkit-transcript.txt](docs/proof/agent-toolkit-transcript.txt).

The owner holds the accounts, approves what is published, and is responsible for
the submission.

**AI inside the app.** The Keeper's Eye is a MobileNet image classifier that runs
in the browser with TensorFlow.js. Its weights are static files on the same site.
No photograph, voice note or text is sent to a model.

**Content.** No generated images are used. The sample objects are open-access works
(CC0) from the Art Institute of Chicago. The memories beside them are invented and
marked "Example story" in the app. The narration in the demo video is a synthetic
voice, made locally with Qwen3-TTS. The narrator was described in words. No real
person's voice was copied.
