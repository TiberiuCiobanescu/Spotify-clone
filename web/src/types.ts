export type Track = {
  id: number;
  title: string;
  artist: string | null;
  durationSeconds: number | null;
  filePath: string | null;
  coverPath: string | null;
  liked: boolean | null;
  owner: string | null;
    isPublic?: boolean;
};

export type Playlist = {
  id: number;
  name: string;
  tracks: Track[];
};