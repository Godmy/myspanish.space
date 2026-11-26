import { redirect, type RequestHandler } from '@sveltejs/kit';

/** Compatibility address; the actual sign-in screen is /login. */
export const GET: RequestHandler = () => redirect(303, '/login');
