/** Vercel Function: POST /api/brief (server-recomputed assessment -> AI explanation). */
import { handleWebRequest } from '../server/http.js';

export const maxDuration = 60;

export function POST(request: Request): Promise<Response> {
  return handleWebRequest(request, 'brief');
}
