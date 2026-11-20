// Nivelul basului (0..1), calculat de Player și citit de ecranul mare
let level = 0;
let watchers = 0;

export const setLevel = (v: number) => {
  level = v;
};

export const getLevel = () => level;

// Ecranul mare se "abonează" cât timp e deschis; Player calculează doar atunci
export const watchLevel = () => {
  watchers++;
  return () => {
    watchers--;
    if (watchers <= 0) {
      watchers = 0;
      level = 0;
    }
  };
};

export const isWatched = () => watchers > 0;