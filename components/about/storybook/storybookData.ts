export interface StorybookSpread {
  id: string;
  chapter: string;
  title: string;
  text: string;
  illustration: string;
  illustrationAlt: string;
  pageNumberLeft: number;
  pageNumberRight: number;
  hasCta?: boolean;
}

export const STORYBOOK_SPREADS: StorybookSpread[] = [
  {
    id: "beginning",
    chapter: "Page 1 – The Beginning",
    title: "Once Upon a Time...",
    text: "Every magical journey begins with a little dream. Milkaboo was born from a simple idea – to bring happiness and a little magic into every sip.",
    illustration: "/images/about/hero-cow.jpg",
    illustrationAlt:
      "Milkaboo winking in a colourful magical meadow beside a pink Rose Milkaboo bubble tea cup",
    pageNumberLeft: 1,
    pageNumberRight: 2,
  },
  {
    id: "happiness",
    chapter: "Page 2 – A Dream Filled With Joy",
    title: "A Little World of Happiness",
    text: "Inspired by childhood joy, imagination, and the love for milk, we dreamed of creating something truly special.",
    illustration: "/images/about/story-world.jpg",
    illustrationAlt:
      "Milkaboo with a backpack exploring a magical fantasy world with a wooden bridge, waterfall, flowers, and pastel castle",
    pageNumberLeft: 3,
    pageNumberRight: 4,
  },
  {
    id: "made-with-love",
    chapter: "Page 3 – Made With Love",
    title: "Every Sip Has a Story",
    text: "We bring together delicious creations and carefully selected ingredients to make every moment a little more special.",
    illustration: "/images/hero.jpg",
    illustrationAlt:
      "Milkaboo at the sunny meadow cart surrounded by colourful handcrafted milk teas and bubble tea cups",
    pageNumberLeft: 5,
    pageNumberRight: 6,
  },
  {
    id: "our-promise",
    chapter: "Page 4 – Our Promise",
    title: "Spreading Happiness, One Sip at a Time!",
    text: "At Milkaboo, we believe happiness can be found in the little things. Every cup is an invitation to smile, explore and enjoy a little moment of magic.",
    illustration: "/images/about/cta-cow.jpg",
    illustrationAlt:
      "A happy Milkaboo hugging a delicious pink bubble tea surrounded by flowers and pink mushrooms",
    pageNumberLeft: 7,
    pageNumberRight: 8,
    hasCta: true,
  },
];
