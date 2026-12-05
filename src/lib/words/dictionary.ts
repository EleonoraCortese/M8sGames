import type { CategoryFile, WordEntry } from '../types';

/** Ordine di visualizzazione delle categorie; eventuali altri file seguono in ordine alfabetico. */
const ORDER = [
  'animali', 'cibo', 'oggetti', 'luoghi', 'mestieri', 'azioni', 'sport', 'cinema-tv',
  'personaggi', 'natura', 'corpo-salute', 'concetti',
  'skate', 'gergo', 'serate', 'musica', 'universita',
];

const modules = import.meta.glob<CategoryFile>('../../data/words/*.json', {
  eager: true,
  import: 'default',
});

const rank = (id: string) => {
  const i = ORDER.indexOf(id);
  return i === -1 ? ORDER.length : i;
};

/** File grezzi del dizionario, in ordine di visualizzazione. */
export const FILES: CategoryFile[] = Object.values(modules).sort(
  (a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id),
);

export const CATEGORIES: { id: string; name: string }[] = FILES.map(({ id, name }) => ({ id, name }));

export const BASE_WORDS: WordEntry[] = FILES.flatMap((f) => f.words.map((w) => ({ ...w, cat: f.id })));
