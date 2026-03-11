export type PaginatedResponse<T> = {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
  count: number;
  rows: T[];
};

export type Notification = {
  id: number;
  paymentType?: string;
  originBankReference: string;
  destinationBankReference?: string | null;
  originBankCode: string;
  destinationBankCode?: string | null;
  txHour?: string | null;
  currencyCode: string;
  amount: string;
  txDate: string;
  txTimestamp?: string | null;
  receivedAt: string;
  processed: boolean;
  validationErrors?: unknown;
  raw?: unknown;
};

export type Log = {
  id: number;
  level: string;
  statusCode: number;
  endpoint: string;
  message: string;
  details?: unknown;
  createdAt: string;
};

type NotificationQuery = {
  page?: number;
  limit?: number;
  offset?: number;
  processed?: boolean;
  id?: number;
  originBankReference?: string;
  destinationBankReference?: string;
  txDate?: string;
  amount?: string;
};

type LogsQuery = {
  page?: number;
  limit?: number;
  offset?: number;
  level?: string;
  endpoint?: string;
  statusCode?: number;
};

const getBaseUrl = () => {
  const url = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (!url) {
    throw new Error('VITE_API_BASE_URL no está configurada en las variables de entorno.');
  }
  return url.replace(/\/+$/, '');
};

const buildHeaders = () => {
  const apiKey = import.meta.env.VITE_API_KEY as string | undefined;
  const token = import.meta.env.VITE_API_TOKEN as string | undefined;
  const authType = (import.meta.env.VITE_API_AUTH_TYPE as string | undefined)?.toLowerCase();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (authType === 'bearer' && token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (apiKey) {
    headers['x-api-key'] = apiKey;
  }

  return headers;
};

const handleResponse = async <T>(res: Response): Promise<T> => {
  const text = await res.text();
  const payload = text ? (JSON.parse(text) as T) : ({} as T);

  if (!res.ok) {
    if (res.status === 503) {
      throw new Error('503 - Servicio no disponible (base de datos no accesible).');
    }

    const baseMessage = `Error ${res.status} al consultar la API.`;
    throw new Error(
      typeof payload === 'object' && payload && 'message' in (payload as any)
        ? `${baseMessage} ${(payload as any).message as string}`
        : baseMessage,
    );
  }

  return payload;
};

export const fetchNotifications = async (
  query: NotificationQuery,
  signal?: AbortSignal,
): Promise<PaginatedResponse<Notification>> => {
  const url = new URL(`${getBaseUrl()}/notifications`);

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    url.searchParams.append(key, String(value));
  });

  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: buildHeaders(),
    signal,
  });

  return handleResponse<PaginatedResponse<Notification>>(res);
};

export const fetchLogs = async (
  query: LogsQuery,
  signal?: AbortSignal,
): Promise<PaginatedResponse<Log>> => {
  const url = new URL(`${getBaseUrl()}/logs`);

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    url.searchParams.append(key, String(value));
  });

  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: buildHeaders(),
    signal,
  });

  return handleResponse<PaginatedResponse<Log>>(res);
};

