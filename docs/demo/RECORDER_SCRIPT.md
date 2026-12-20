# Recording the narration yourself

1. Read each line from [NARRATION_SCRIPT.md](NARRATION_SCRIPT.md) in a quiet room, at
   the pace of a conversation. Keep the name of the competition in the first one.
2. Save each line as its own WAV file in `docs/demo/voice/`, named after its scene:
   `01-title.wav`, `02-why.wav`, up to `11-outro.wav`.
3. Film the app again. Each scene takes the length of its recording.

```bash
KEEP_URL=https://the-keep-museum.amplify.app/ node scripts/make-demo.mjs
```

Without those files the script uses the macOS system voice and writes
`the-keep-preview.mp4`. Do not publish that version: Apple's licence allows the
system voices for personal, non-commercial use only.
