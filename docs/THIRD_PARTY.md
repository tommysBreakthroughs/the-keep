# Third-party notices and data notes

This project is MIT-licensed. The application, tests, styles, diagram, and
sample-memory text are original to this repository. The following third-party
materials are used:

## Runtime libraries

- **React 19** — MIT License.
- **Vite 7** — MIT License.
- **TypeScript 5.9** — Apache License 2.0.
- **TensorFlow.js 4** — Apache License 2.0.
- **TensorFlow.js MobileNet v2 model** — TensorFlow models are distributed under
  the Apache License 2.0. The weights are vendored under
  `public/models/mobilenet/` for on-device inference.
- **idb** — MIT License.
- **AWS SDK for JavaScript v3** (`@aws-sdk/client-s3`) — Apache License 2.0. Used
  only by the server.
- **lucide-react / Lucide icons** — ISC License.
- **Inter** and **Fraunces** variable fonts via Fontsource — SIL Open Font
  License 1.1. The Fontsource packaging code is MIT-licensed.

## Development and verification tools

- **@aws-amplifygen3/adapter-nodejs** — Apache License 2.0. Packages the static
  site and the server for AWS Amplify Gen 3.
- **Playwright** — Apache License 2.0.
- **Vitest** — MIT License.
- **Testing Library** — MIT License.
- **axe-core** — Mozilla Public License 2.0.

## Sample images and object metadata

The five sample objects are Open Access works from the Art Institute of
Chicago. The Art Institute's Open Access policy releases these images and
object metadata under CC0. The repository stores the images under
`public/samples/` and identifies each object in
`src/data/sampleMuseum.ts` and in the in-app source notes.

- *Teacup*, 1933.962, China (made for the American market), c. 1795.
- *Child's Shoe*, 1939.452, England, 16th century.
- *Georgia O'Keeffe—Hands and Thimble*, 1949.745, Alfred Stieglitz, 1919.
- *Thimble-Shaped Vinaigrette*, 1975.989, possibly England, c. 1840.
- *Button*, 1912.1223, Wedgwood Manufactory, late 18th century.

The sample first-person stories are not part of the Art Institute's records.
They are written examples for demonstration and marked **Example story** in the
interface. They are not historical claims.

## Icons and fonts

Icons are rendered from the Lucide open-source icon set at runtime. Fonts are
served from the application bundle after installation through Fontsource.

## Voice in the demo video

**Qwen3-TTS 1.7B** (Qwen team, Apache License 2.0), run locally with mlx-audio. The
narrator was designed from a written description, not from a recording of a person.

## No generated images

No generative image model was used for the sample or demo. The sample content
is the CC0 museum material above; user content is supplied by the user.
