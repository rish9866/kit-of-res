
const sessions = new Map();

let serverTimeOffset = 0;

let cookieJar = null;

const SESSION_DURATION = 60 * 60 * 1000;

// Simulated server clock.
export function getServerTime() {
	return Date.now() + serverTimeOffset;
}

// Create a session for a logged-in user.
export function createSession(user) {
	const sessionId = crypto.randomUUID();

	const session = {
		id: sessionId,
		userId: user.id,
		email: user.email,
		role: user.role,
		createdAt: getServerTime(),
		expiresAt: getServerTime() + SESSION_DURATION
	};

	sessions.set(sessionId, session);

	// Simulated HttpOnly cookie.
	// In this teaching environment, the cookie is represented
	// by a server-side object rather than a real browser cookie.
	cookieJar = {
		name: 'session',
		value: sessionId,
		httpOnly: true,
		sameSite: 'Lax',
		path: '/',
		maxAge: 3600,
		expiresAt: session.expiresAt
	};

	return session;
}

// Get a valid session.
export function getSession(sessionId) {
	if (!sessionId) return null;

	const session = sessions.get(sessionId);

	if (!session) return null;

	if (getServerTime() >= session.expiresAt) {
		destroySession(sessionId);
		return null;
	}

	return session;
}

// Get the current session from the simulated cookie.
export function getCurrentSession() {
	if (!cookieJar) return null;

	return getSession(cookieJar.value);
}

// Delete a session.
export function destroySession(sessionId) {
	if (!sessionId) return;

	sessions.delete(sessionId);

	if (cookieJar?.value === sessionId) {
		cookieJar = null;
	}
}

// Logout and remove the cookie.
export function clearSession() {
	if (cookieJar) {
		sessions.delete(cookieJar.value);
	}

	cookieJar = null;
}

// Fast-forward the server clock.
export function fastForwardClock(hours) {
	serverTimeOffset += hours * 60 * 60 * 1000;

	return getServerTime();
}

// Show the simulated cookie settings.
export function getCookieJar() {
	if (!cookieJar) return [];

	return [{
		...cookieJar
	}];
}

// HttpOnly cookies cannot be read by document.cookie.
export function getDocumentCookieLine() {
	return '(nothing)';
}

// Show server session memory.
export function getServerSessions() {
	return Array.from(sessions.values());
}

// Remove expired sessions.
export function cleanExpiredSessions() {
	for (const [id, session] of sessions.entries()) {
		if (getServerTime() >= session.expiresAt) {
			destroySession(id);
		}
	}
}
