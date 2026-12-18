export type Mode = 'mimo' | 'disegno' | 'taboo';
export type WordGame = 'mimo' | 'disegno' | 'taboo' | 'intesa' | 'fronte';
export type GameId = WordGame | 'contatto';
export type Difficulty = 1 | 2 | 3;

export interface WordEntry {
  w: string; // testo mostrato
  d: Difficulty;
  g: WordGame[]; // giochi adatti
  t?: string[]; // parole vietate (obbligatorie, 4-5, se g include 'taboo')
  cat: string; // id categoria (da file o pacchetto)
  custom?: boolean; // true se da pacchetto personalizzato
}

export interface CategoryFile {
  // forma di ogni src/data/words/<id>.json
  id: string; // es. "animali", "skate", "gergo"
  name: string; // es. "Animali", "Skateboard"
  words: Omit<WordEntry, 'cat' | 'custom'>[];
}

export interface CustomPack {
  id: string;
  name: string;
  games: WordGame[];
  entries: { w: string; t?: string[] }[];
}

export type Outcome = 'correct' | 'pass' | 'taboo';
export interface ContattoState {
  word: string | null;
  found: boolean[]; // found ha la lunghezza di [...word]
}
