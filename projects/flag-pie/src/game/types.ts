export type Difficulty = "easy" | "medium" | "hard";

export interface Slice {
  color: string;
  share: number;
}

export interface Country {
  name: string;
  aliases: string[];
  svg: string;
}

/** One pie chart together with every flag that matches it. */
export interface Puzzle {
  id: string;
  flags: string[];
  difficulty: Difficulty;
  slices: Slice[];
}

export interface FlagData {
  version: number;
  countries: Record<string, Country>;
  puzzles: Puzzle[];
}
