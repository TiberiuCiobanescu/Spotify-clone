export type Track = {
  id: number;
  title: string;
  artist: string | null;
  durationSeconds: number | null;
  filePath: string | null;
};