export const FAILURE_TITLES = [
  "So Close!",
  "Almost Had It!",
  "Stumped!",
  "Plot Twist!",
  "Nice Try!",
  "Tricky One, Huh?",
  "The Secret Escapes!",
  "Tenali Keeps His Secret!",
  "Good Guess, Wrong Secret!",
];

export function pickFailureTitle() {
  return FAILURE_TITLES[Math.floor(Math.random() * FAILURE_TITLES.length)];
}
