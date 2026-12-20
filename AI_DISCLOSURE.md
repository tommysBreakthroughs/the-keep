# AI-assistance disclosure

The Keep was built for the AWS Amplify Your Ideas Competition by Tomas Jan
Gebhardt, with an AI coding agent (DeepSeek Harness) doing the implementation,
test writing, visual design, documentation drafting, and screenshot capture at
his direction. The owner is responsible for the account, the live deployment,
the final review, the video recording, and the submission.

What the AI did:

- wrote the React/TypeScript application, styles, and PWA asset list;
- installed and followed the `aws-amplify` skill in the AWS Agent Toolkit;
- wrote the unit tests and Playwright browser tests and ran them;
- produced the architecture diagram, captured the real UI screenshots, and
  drafted the submission copy and article;
- generated the synthetic narration draft with macOS `say` for the demo.

What the owner should review or replace:

- the narrated video (the included synthetic narration is disclosed and is not
  a human voice; re-record with `docs/demo/NARRATION_SCRIPT.md` before upload);
- the live URL and final public links in the article and Builder Center project;
- any personal preferences, claims, or wording in the article and demo;
- the public GitHub repository, the AWS account, and the deployment.

On-device AI: the optional label suggestions use a MobileNet v2 image classifier
running in the browser with TensorFlow.js. The image labels are suggestions, not
facts about the object. The model weights are served as a static file from the
Amplify deployment; no photograph or audio is sent to a model server.

No AI-generated images are used. The sample object images and metadata are
open-access works from the Art Institute of Chicago (CC0); the first-person
sample memories are written examples and are marked "Example story" in the UI.

This disclosure should be kept with the public repository and referenced in the
Builder Center article.
