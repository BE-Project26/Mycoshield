import type { Screening } from '../types';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers,
      credentials: 'same-origin'
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the backend server. Ensure the API server is running.');
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.error ?? 'Request failed. Please try again.', data?.code);
  }

  return data as T;
}

export function uploadScreeningWithProgress(
  file: File,
  batch: string,
  onProgress: (percent: number) => void
): Promise<Screening> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/screenings');
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let data: Record<string, unknown> | null = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && data) {
        resolve(data as unknown as Screening);
        return;
      }

      const message =
        typeof data?.error === 'string' ? data.error : 'Image screening failed. Please try again.';
      const code = typeof data?.code === 'string' ? data.code : undefined;
      reject(new ApiError(xhr.status, message, code));
    };

    xhr.onerror = () => {
      reject(new ApiError(0, 'Network error while uploading image to the server.'));
    };

    const form = new FormData();
    form.append('image', file);
    if (batch.trim()) {
      form.append('batch', batch.trim());
    }
    xhr.send(form);
  });
}
