import type {
  ApiError,
  PaginatedPublications,
  PaginatedVideos,
  Platform,
  Publication,
  PublicationStatus,
  Settings,
  UploadUrlResponse,
  Video,
  VideoStatus,
  VideoUrlResponse,
} from '../types';
import { INITIAL_PUBLICATIONS, INITIAL_SETTINGS, INITIAL_VIDEOS } from './mockData';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1').replace(/\/$/, '');
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

let mockVideos: Video[] = structuredClone(INITIAL_VIDEOS);
let mockPublications: Publication[] = structuredClone(INITIAL_PUBLICATIONS);
let mockSettings: Settings = structuredClone(INITIAL_SETTINGS);

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = (data || {
      statusCode: res.status,
      error: res.statusText,
      message: `Erro HTTP ${res.status}`,
    }) as ApiError;
    throw new Error(err.message || err.error || `Erro HTTP ${res.status}`);
  }
  return data as T;
}

export async function listVideos(params?: {
  status?: VideoStatus | '';
  page?: number;
  pageSize?: number;
}): Promise<PaginatedVideos> {
  const page = params?.page ?? 1;
  const pageSize = params?.pageSize ?? 6;
  const status = params?.status ?? '';

  if (USE_MOCK) {
    const filtered = status ? mockVideos.filter((v) => v.status === status) : mockVideos;
    const start = (page - 1) * pageSize;
    return {
      videos: filtered.slice(start, start + pageSize),
      page,
      pageSize,
      total: filtered.length,
    };
  }

  const q = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  if (status) q.set('status', status);
  return request<PaginatedVideos>(`/videos?${q.toString()}`);
}

export async function getVideo(id: string): Promise<{ video: Video }> {
  if (USE_MOCK) {
    const video = mockVideos.find((v) => v.id === id);
    if (!video) throw new Error('Vídeo não encontrado.');
    return { video };
  }
  return request<{ video: Video }>(`/videos/${id}`);
}

export async function getVideoUrl(id: string, download = false): Promise<VideoUrlResponse> {
  if (USE_MOCK) {
    return { url: '', expiresInSeconds: 3600 };
  }
  const q = download ? '?download=true' : '';
  return request<VideoUrlResponse>(`/videos/${id}/url${q}`);
}

export async function requestUploadUrl(sizeBytes: number): Promise<UploadUrlResponse> {
  if (USE_MOCK) {
    return {
      upload: {
        url: '',
        storageKey: `videos/${crypto.randomUUID()}.mp4`,
        expiresInSeconds: 3600,
      },
    };
  }
  return request<UploadUrlResponse>('/videos/upload-url', {
    method: 'POST',
    body: JSON.stringify({ sizeBytes }),
  });
}

export async function registerVideo(payload: {
  storageKey: string;
  title: string;
  description?: string;
  durationSeconds?: number;
}): Promise<{ video: Video }> {
  if (USE_MOCK) {
    const now = new Date().toISOString();
    const video: Video = {
      id: crypto.randomUUID(),
      title: payload.title,
      description: payload.description ?? null,
      storageKey: payload.storageKey,
      etag: 'mock-etag',
      sizeBytes: 0,
      durationSeconds: payload.durationSeconds ?? 45,
      status: mockSettings.autoApproveVideos ? 'approved' : 'pending',
      autoApproved: mockSettings.autoApproveVideos,
      rejectionReason: null,
      reviewedAt: mockSettings.autoApproveVideos ? now : null,
      createdAt: now,
      updatedAt: now,
    };
    mockVideos = [video, ...mockVideos];
    return { video };
  }
  return request<{ video: Video }>('/videos', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function approveVideo(id: string): Promise<{ video: Video }> {
  if (USE_MOCK) {
    const now = new Date().toISOString();
    mockVideos = mockVideos.map((v) =>
      v.id === id
        ? { ...v, status: 'approved', rejectionReason: null, reviewedAt: now, updatedAt: now }
        : v,
    );
    const video = mockVideos.find((v) => v.id === id);
    if (!video) throw new Error('Vídeo não encontrado.');
    return { video };
  }
  return request<{ video: Video }>(`/videos/${id}/approve`, { method: 'POST' });
}

export async function rejectVideo(id: string, reason?: string): Promise<{ video: Video }> {
  if (USE_MOCK) {
    const now = new Date().toISOString();
    mockVideos = mockVideos.map((v) =>
      v.id === id
        ? { ...v, status: 'rejected', rejectionReason: reason ?? null, reviewedAt: now, updatedAt: now }
        : v,
    );
    const video = mockVideos.find((v) => v.id === id);
    if (!video) throw new Error('Vídeo não encontrado.');
    return { video };
  }
  return request<{ video: Video }>(`/videos/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify(reason ? { reason } : {}),
  });
}

export async function createPublication(
  videoId: string,
  payload: { platform: Platform; caption?: string; scheduledAt?: string },
): Promise<{ publication: Publication }> {
  if (USE_MOCK) {
    const now = new Date().toISOString();
    const publication: Publication = {
      id: crypto.randomUUID(),
      videoId,
      platform: payload.platform,
      caption: payload.caption ?? null,
      status: 'scheduled',
      scheduledAt: payload.scheduledAt ?? now,
      publishedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    mockPublications = [publication, ...mockPublications];
    return { publication };
  }
  return request<{ publication: Publication }>(`/videos/${videoId}/publications`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listPublications(params?: {
  videoId?: string;
  status?: PublicationStatus | '';
  page?: number;
  pageSize?: number;
}): Promise<PaginatedPublications> {
  const page = params?.page ?? 1;
  const pageSize = params?.pageSize ?? 20;

  if (USE_MOCK) {
    const filtered = mockPublications.filter((p) => {
      if (params?.videoId && p.videoId !== params.videoId) return false;
      if (params?.status && p.status !== params.status) return false;
      return true;
    });
    const start = (page - 1) * pageSize;
    return {
      publications: filtered.slice(start, start + pageSize),
      page,
      pageSize,
      total: filtered.length,
    };
  }

  const q = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  if (params?.videoId) q.set('videoId', params.videoId);
  if (params?.status) q.set('status', params.status);
  return request<PaginatedPublications>(`/publications?${q.toString()}`);
}

export async function cancelPublication(id: string): Promise<void> {
  if (USE_MOCK) {
    mockPublications = mockPublications.filter((p) => p.id !== id);
    return;
  }
  await request<void>(`/publications/${id}`, { method: 'DELETE' });
}

export async function getSettings(): Promise<{ settings: Settings }> {
  if (USE_MOCK) {
    return { settings: { ...mockSettings } };
  }
  return request<{ settings: Settings }>('/settings');
}

export async function updateSettings(payload: Partial<Settings>): Promise<{ settings: Settings }> {
  if (USE_MOCK) {
    mockSettings = { ...mockSettings, ...payload };
    return { settings: { ...mockSettings } };
  }
  return request<{ settings: Settings }>('/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function resetMockData(): void {
  mockVideos = structuredClone(INITIAL_VIDEOS);
  mockPublications = structuredClone(INITIAL_PUBLICATIONS);
  mockSettings = structuredClone(INITIAL_SETTINGS);
}
