/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Anime {
  mal_id: number;
  title: string;
  title_japanese?: string;
  title_english?: string;
  synopsis?: string;
  images: {
    jpg: {
      image_url: string;
      large_image_url?: string;
    };
  };
  score?: number;
  episodes?: number;
  status?: string;
  genres?: Array<{ mal_id: number; name: string }>;
  studios?: Array<{ mal_id: number; name: string }>;
  year?: number;
  type?: string;
  rating?: string;
  duration?: string;
  trailer?: {
    youtube_id?: string;
    embed_url?: string;
  };
}

export interface Character {
  character: {
    mal_id: number;
    name: string;
    images: {
      jpg: {
        image_url: string;
      };
    };
  };
  role: string;
}

export interface Episode {
  id: string; // From Anikoto or mal_id-episodeNum
  number: number;
  title?: string;
  subAvailable?: boolean;
  dubAvailable?: boolean;
  releaseTime?: string;
}

export interface ContinueWatching {
  animeId: number;
  animeTitle: string;
  animePoster: string;
  episodeNumber: number;
  episodeId: string;
  progress: number; // in percentage
  currentTime: number; // in seconds
  duration: number; // in seconds
  lastWatchedAt: number; // timestamp
}

export interface WatchHistoryItem {
  animeId: number;
  title: string;
  poster: string;
  episodeNumber: number;
  watchedAt: number;
}

export interface UserAccount {
  username: string;
  avatarUrl: string;
  joinedAt: number;
  favorites: number[]; // mal_ids
  watching: number[];
  planToWatch: number[];
  completed: number[];
  dropped: number[];
}

export interface ScheduleItem {
  mal_id: number;
  title: string;
  images: {
    jpg: {
      image_url: string;
    };
  };
  airing_time?: string;
  score?: number;
}

export interface AiringSchedule {
  monday: ScheduleItem[];
  tuesday: ScheduleItem[];
  wednesday: ScheduleItem[];
  thursday: ScheduleItem[];
  friday: ScheduleItem[];
  saturday: ScheduleItem[];
  sunday: ScheduleItem[];
}
