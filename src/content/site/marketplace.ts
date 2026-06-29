export type MarketplaceOffer = {
  title: string;
  milestone: string;
  platform: 'android' | 'ios';
  points: number;
  days: number;
  categories: string[];
  art: number;
  badge?: 'Featured' | 'New';
  progress: string;
};

export const marketplaceOffers: MarketplaceOffer[] = [
  {
    title: 'Kingdoms of Ardyn',
    milestone: 'Reach Castle Level 18',
    platform: 'android',
    points: 8500,
    days: 14,
    categories: ['featured', 'strategy'],
    art: 0,
    badge: 'Featured',
    progress: '0 / 18',
  },
  {
    title: 'Galaxy Frontline',
    milestone: 'Reach Commander Level 25',
    platform: 'android',
    points: 7200,
    days: 14,
    categories: ['featured', 'new', 'strategy'],
    art: 1,
    badge: 'New',
    progress: '0 / 25',
  },
  {
    title: 'Mystic Isles',
    milestone: 'Upgrade Town Hall to Level 15',
    platform: 'ios',
    points: 6300,
    days: 14,
    categories: ['featured', 'strategy'],
    art: 2,
    progress: '0 / 15',
  },
  {
    title: 'Chrono Mage',
    milestone: 'Complete Chapter 10',
    platform: 'android',
    points: 5800,
    days: 7,
    categories: ['featured', 'adventure'],
    art: 3,
    progress: '0 / 10',
  },
  {
    title: 'Sea of Conquest',
    milestone: 'Reach Player Level 20',
    platform: 'ios',
    points: 5200,
    days: 14,
    categories: ['featured', 'adventure', 'strategy'],
    art: 4,
    progress: '0 / 20',
  },
  {
    title: 'Gemscapes',
    milestone: 'Complete Stage 500',
    platform: 'ios',
    points: 3600,
    days: 7,
    categories: ['featured', 'puzzle'],
    art: 5,
    progress: '0 / 500',
  },
  {
    title: 'Velocity Rush',
    milestone: 'Win 15 Elite Races',
    platform: 'android',
    points: 4100,
    days: 3,
    categories: ['featured', 'new', 'adventure'],
    art: 6,
    progress: '0 / 15',
  },
  {
    title: 'Wilderness Survival',
    milestone: 'Reach Camp Level 16',
    platform: 'android',
    points: 4000,
    days: 7,
    categories: ['featured', 'adventure'],
    art: 7,
    progress: '0 / 16',
  },
];

export const quickWins = [
  {
    title: 'Tile Journey',
    milestone: 'Complete Level 60',
    points: 1200,
    art: 5,
  },
  { title: 'Solitaire Quest', milestone: 'Win 30 games', points: 900, art: 4 },
  {
    title: 'Color Clash',
    milestone: 'Complete Level 100',
    points: 1100,
    art: 5,
  },
  {
    title: 'Merge Haven',
    milestone: 'Complete Level 40',
    points: 1000,
    art: 2,
  },
  {
    title: 'Word Explorer',
    milestone: 'Finish 20 puzzles',
    points: 800,
    art: 7,
  },
];

export const artPosition = (art: number) => ({
  x: `${(art % 4) * (100 / 3)}%`,
  y: art < 4 ? '0%' : '100%',
});
