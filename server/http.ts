export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export function withErrorHandling(
  handler: (req: Request) => Promise<Response>,
): (req: Request) => Promise<Response> {
  return async (req: Request): Promise<Response> => {
    try {
      return await handler(req);
    } catch (err) {
      if (err instanceof HttpError) {
        return Response.json({ error: err.message }, { status: err.status });
      }
      console.error('Unhandled API error:', err);
      return Response.json(
        { error: 'Что-то пошло не так. Попробуйте позже.' },
        { status: 500 },
      );
    }
  };
}

export async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, 'Некорректное тело запроса (ожидался JSON)');
  }
}

export function parsePositiveIntId(req: Request, label = 'ID'): number {
  const url = new URL(req.url);
  const raw = url.searchParams.get('id') ?? url.pathname.split('/').filter(Boolean).pop() ?? '';
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, `Некорректный ${label}`);
  }
  return id;
}
