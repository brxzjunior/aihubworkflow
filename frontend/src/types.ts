export type VideoStatus = 'pending' | 'approved' | 'rejected';

export type PublicationStatus = 'scheduled' | 'processing' | 'published' | 'failed';

export type Platform = 'instagram' | 'tiktok';

export interface Video {
  id: string;
  title: string;
  description: string | null;
  storageKey: string;
  etag: string;
  sizeBytes: number;
  durationSeconds: number | null;
  status: VideoStatus;
  autoApproved: boolean;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Publication {
  id: string;
  videoId: string;
  platform: Platform;
  caption: string | null;
  status: PublicationStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  autoApproveVideos: boolean;
}

export interface PaginatedVideos {
  videos: Video[];
  page: number;
  pageSize: number;
  total: number;
}

export interface PaginatedPublications {
  publications: Publication[];
  page: number;
  pageSize: number;
  total: number;
}

export interface VideoUrlResponse {
  url: string;
  expiresInSeconds: number;
}

export interface UploadUrlResponse {
  upload: {
    url: string;
    storageKey: string;
    expiresInSeconds?: number;
  };
}

export interface ApiError {
  statusCode: number;
  error: string;
  message: string;
  details?: unknown;
}
