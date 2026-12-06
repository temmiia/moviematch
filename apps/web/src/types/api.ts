export type MediaType = 'movie' | 'tv';

export type Decision = 'LIKE' | 'DISLIKE' | 'SKIP';

export type RoomStatus =
  | 'WAITING'
  | 'ACTIVE'
  | 'MATCHED'
  | 'CLOSED';

export interface User {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface MovieCard {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  originalTitle: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseDate: string | null;
  year: number | null;
  voteAverage: number;
  voteCount: number;
  popularity: number;
  genreIds: number[];
}

export interface MovieDetails extends MovieCard {
  genres: Genre[];
  runtime: number | null;
  seasons: number | null;
  tagline: string;
  status: string;
}

export interface Genre {
  id: number;
  name: string;
}

export interface MoviePage {
  page: number;
  totalPages: number;
  totalResults: number;
  results: MovieCard[];
}

export interface StoredMovie {
  id: string;
  tmdbId: number;
  mediaType: 'MOVIE' | 'TV';
  title: string;
  overview: string | null;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string | null;
  voteAverage: number | null;
  genreIds: number[];
}

export interface Paginated<T> {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  results: T[];
}

export interface Swipe {
  id: string;
  userId: string;
  movieId: string;
  decision: Decision;
  movie: StoredMovie;
  createdAt: string;
  updatedAt: string;
}

export interface SwipeStats {
  total: number;
  likes: number;
  dislikes: number;
  skipped: number;
}

export interface WatchlistItem {
  id: string;
  userId: string;
  movieId: string;
  watched: boolean;
  createdAt: string;
  movie: StoredMovie;
}

export interface WatchlistStats {
  total: number;
  watched: number;
  unwatched: number;
  completionRate: number;
}

export interface PublicUser {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface RoomMember {
  roomId: string;
  userId: string;
  joinedAt: string;
  user: PublicUser;
}

export interface Match {
  id: string;
  roomId: string;
  movieId: string;
  createdAt: string;
  movie: StoredMovie;
}

export interface Room {
  id: string;
  code: string;
  name: string | null;
  hostId: string;
  host: PublicUser;
  status: RoomStatus;
  members: RoomMember[];
  matches: Match[];
  createdAt: string;
  updatedAt: string;
}

export interface VoteProgress {
  totalMembers: number;
  totalVotes: number;
}

export interface VoteResponse {
  matched: boolean;
  match: Match | null;
  progress: VoteProgress;
}

export interface VoteEvent extends VoteProgress {
  roomId: string;
  movieId: string;
  tmdbId: number;
  mediaType: MediaType;
}

export interface MatchEvent {
  roomId: string;
  match: Match;
}