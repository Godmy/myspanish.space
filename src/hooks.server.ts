import { error, redirect, type Handle } from '@sveltejs/kit';
import { clearSessionCookie, readSession, SESSION_COOKIE } from '$lib/server/auth';
import { LOCALE_COOKIE } from '$lib/localization/const/value/locale-cookie/index';
import { parseLocale } from '$lib/localization/function/resolve/parse-locale/index';
import { dev } from '$app/environment';
import { isLocalBotRequest } from '$lib/server/bot-history-database';

export const handle: Handle = async ({ event, resolve }) => {
	const env = event.platform?.env;
	event.locals.user = null;
	event.locals.locale = parseLocale(event.cookies.get(LOCALE_COOKIE));

	if (env?.AUTH_SECRET) {
		try {
			event.locals.user = await readSession(event.cookies.get(SESSION_COOKIE), {
				AUTH_SECRET: env.AUTH_SECRET,
				KV: env.KV,
			});
		} catch (err) {
			console.error('auth session read failed', err);
			clearSessionCookie(event.cookies);
		}
	}

	if (event.url.pathname.startsWith('/admin')) {
		let clientAddress = '';
		try { clientAddress = event.getClientAddress(); } catch { /* No local socket identity. */ }
		if (isLocalBotRequest(dev, event.url, clientAddress)) {
			const now = Math.floor(Date.now() / 1000);
			event.locals.user = { sub: 0, name: 'Локальный просмотр', role: 'admin',
				jti: 'local-bot-history', iat: now, exp: now + 3600 };
		}
		if (!event.locals.user) {
			redirect(302, '/login');
		}
		if (event.locals.user.role !== 'admin') {
			error(403, 'Forbidden');
		}
	}

	const response = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', event.locals.locale),
	});
	if (
		['/admin', '/account', '/staff', '/login', '/api/school'].some((prefix) =>
			event.url.pathname.startsWith(prefix),
		)
	) {
		response.headers.set('Cache-Control', 'no-store');
		response.headers.set('X-Content-Type-Options', 'nosniff');
	}
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'same-origin');
	return response;
};
