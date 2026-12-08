/** Vercel Function: POST /api/extract (free text -> validated facility fields). */
import { handleWebRequest } from '../server/http.js';

export const maxDuration = 60;

export function POST(request: Request): Promise<Response> {
  return handleWebRequest(request, 'extract');
}
