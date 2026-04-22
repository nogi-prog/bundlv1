/** Pickup code generator — single use, human-readable, alphanumeric. */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O/I/1 to avoid confusion
const segment = (n: number) => {
  let s = '';
  for (let i = 0; i < n; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return s;
};
export const generatePickupCode = () => `BNDL-${segment(4)}-${segment(4)}`;
