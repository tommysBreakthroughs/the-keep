import type { Artifact, Museum } from '../types';

const credit = 'Art Institute of Chicago, CC0';

const sampleArtifacts: Artifact[] = [
  {
    id: 'sample-teacup',
    name: 'Teacup',
    dateLabel: 'c. 1795',
    place: 'China, made for the American market',
    story:
      'Example story — My grandmother packed this cup in a coat pocket when she left home at nineteen. It survived two borders, three rented rooms and one flood. We never drank from it; we only held it when we needed to remember that she had been young too.',
    image: '/samples/01-teacup.jpg',
    imageAlt: 'A delicate porcelain teacup with painted decoration on a white ground.',
    palette: ['#cfcfc9', '#aeaead', '#837c71', '#b23a2b'],
    labels: [
      { label: 'cup', probability: 0.91 },
      { label: 'teapot', probability: 0.04 }
    ],
    source: { institution: credit, title: 'Teacup, 1933.962', credit: 'Gift of Emily Crane Chadbourne' },
    example: true,
    createdAt: 1,
    updatedAt: 1
  },
  {
    id: 'sample-shoe',
    name: "Child's shoe",
    dateLabel: '16th century',
    place: 'England',
    story:
      'Example story — My father kept one shoe from his first winter in a refugee camp. He could not remember wearing it. He remembered his mother sewing the buckle back on by candlelight, twice, so he would have something to grow into.',
    image: '/samples/02-childs-shoe.jpg',
    imageAlt: 'A small leather child\'s shoe with a strap and buckle.',
    palette: ['#e3e3e3', '#7c7c7c', '#3a3a3a', '#b23a2b'],
    labels: [
      { label: 'shoe', probability: 0.89 },
      { label: 'sandal', probability: 0.06 }
    ],
    source: { institution: credit, title: "Child's Shoe, 1939.452", credit: 'Gift of Mrs. J. Ogden Armour through the Antiquarian Society' },
    example: true,
    createdAt: 2,
    updatedAt: 2
  },
  {
    id: 'sample-hands',
    name: 'Hands and thimble',
    dateLabel: '1919',
    place: 'United States',
    story:
      'Example story — This photograph hung above the sewing table where my mother repaired school uniforms for the neighborhood. She said the hands were not famous; they were simply the hands that kept the house together.',
    image: '/samples/03-hands-and-thimble.jpg',
    imageAlt: 'A black-and-white photograph of two hands, one wearing a sewing thimble.',
    palette: ['#756653', '#61513e', '#4d4033', '#b23a2b'],
    labels: [
      { label: 'hand', probability: 0.76 },
      { label: 'thimble', probability: 0.19 }
    ],
    source: {
      institution: credit,
      title: "Georgia O'Keeffe—Hands and Thimble, 1949.745",
      credit: 'Alfred Stieglitz Collection · Alfred Stieglitz'
    },
    example: true,
    createdAt: 3,
    updatedAt: 3
  },
  {
    id: 'sample-vinaigrette',
    name: 'Thimble-shaped vinaigrette',
    dateLabel: 'c. 1840',
    place: 'Possibly England',
    story:
      'Example story — My great-aunt kept a thimble on her sewing table that opened like a tiny locket. Inside was a square of lavender from the garden she left behind. The house flooded, but the smell stayed.',
    image: '/samples/04-thimble-vinaigrette.jpg',
    imageAlt: 'A small silver thimble-shaped object with engraved decoration.',
    palette: ['#f2f3f3', '#a6a09a', '#eceeed', '#b23a2b'],
    labels: [
      { label: 'thimble', probability: 0.64 },
      { label: 'silver', probability: 0.11 }
    ],
    source: { institution: credit, title: 'Thimble-Shaped Vinaigrette, 1975.989', credit: 'Gift of Anna Mantel Fishbein' },
    example: true,
    createdAt: 4,
    updatedAt: 4
  },
  {
    id: 'sample-button',
    name: 'Button',
    dateLabel: 'Late 18th century',
    place: 'Burslem, England',
    story:
      'Example story — My aunt kept this button from the coat she wore on her first day as a nurse. She said the two figures looked like they were holding each other up. It lived in a tin with her license and a folded bus ticket.',
    image: '/samples/06-button.jpg',
    imageAlt: 'A round blue-and-white cameo button with two pale figures, bordered by a ring of clear stones.',
    palette: ['#8fb4c9', '#6f777b', '#d7d9d5', '#b23a2b'],
    labels: [
      { label: 'button', probability: 0.81 },
      { label: 'brooch', probability: 0.12 }
    ],
    source: {
      institution: credit,
      title: 'Button, 1912.1223',
      credit: 'The Frank W. Gunsaulus Collection of Old Wedgwood · Wedgwood Manufactory'
    },
    example: true,
    createdAt: 5,
    updatedAt: 5
  }
];

export const sampleMuseum: Museum = {
  id: 'the-things-we-kept',
  title: 'The Things We Kept',
  subtitle: 'A sample cabinet · Art Institute of Chicago, CC0',
  intro:
    'Five ordinary objects survived despite everything. This is a sample exhibition, made from open-access images and object records from the Art Institute of Chicago.',
  curatorNote:
    'A museum of small things is not a museum of value. It is a museum of decisions: what was worth carrying, fixing, hiding, or handing on. The memories below are written examples, not historical claims about these objects.',
  accent: '#b23a2b',
  objects: sampleArtifacts,
  createdAt: 1797724800000,
  updatedAt: 1797724800000
};

export const samplePrompt = 'Who kept this, and what did keeping it cost them?';
