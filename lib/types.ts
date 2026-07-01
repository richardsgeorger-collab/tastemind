// Shapes shared between the Spotify client, the analyze API route, and the UI.

export interface ClaudeTrack {
  name: string;
  artist: string;
  popularity: number;
}

export interface ClaudeArtist {
  name: string;
  genres: string[];
}

export interface ClaudeRecent {
  name: string;
  artist: string;
}

/** The compact listening payload we send to /api/analyze. */
export interface ClaudePayload {
  topTracksShort: ClaudeTrack[];
  topTracksMedium: ClaudeTrack[];
  topArtists: ClaudeArtist[];
  recentlyPlayed: ClaudeRecent[];
}

export interface ListeningStats {
  tracksAnalyzed: number;
  topArtist: string;
  topGenre: string;
}

export interface ListeningData {
  profile: { name: string; avatar: string | null };
  stats: ListeningStats;
  forClaude: ClaudePayload;
}

// --- Claude's analysis response ---

export interface MoodSegment {
  label: string;
  percentage: number;
}

export interface SongRec {
  song: string;
  artist: string;
  reason: string;
}

export interface ArtistRec {
  artist: string;
  reason: string;
}

export interface Analysis {
  tasteProfile: string;
  moodBreakdown: MoodSegment[];
  songRecommendations: SongRec[];
  artistRecommendations: ArtistRec[];
}
