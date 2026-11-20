// Nivelul basului (0..1) și barele de spectru, calculate de Player și citite de ecranul mare
export const BAR_COUNT = 32;

let level = 0;
let watchers = 0;
const bars: number[] = new Array(BAR_COUNT).fill(0);

export const setLevel = (v: number) => {
  level = v;
};

export const getLevel = () => level;

export const getBars = () => bars;

export const resetBars = () => {
  bars.fill(0);
};

// Ecranul mare se "abonează" cât timp e deschis; Player calculează doar atunci
export const watchLevel = () => {
  watchers++;
  return () => {
    watchers--;
    if (watchers <= 0) {
      watchers = 0;
      level = 0;
      bars.fill(0);
    }
  };
};

export const isWatched = () => watchers > 0;