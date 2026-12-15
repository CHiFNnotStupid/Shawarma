import { authenticate } from '../server/auth.js';
import { withErrorHandling } from '../server/http.js';

export const GET = withErrorHandling(async (req: Request) => {
  const user = authenticate(req);
  return Response.json({ user });
});
