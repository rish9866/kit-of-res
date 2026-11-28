
import {
	createUser,
	findUserByEmail,
	verifyPassword,
	initializeDatabase
} from './database.js';

import {
	createSession,
	getCurrentSession,
	getSession,
	clearSession,
	destroySession
} from './sessions.js';

// Make sure demo accounts exist.
let databaseReady = false;

async function ensureDatabase() {
	if (!databaseReady) {
		await initializeDatabase();
		databaseReady = true;
	}
}

// Register a new user.
export async function signup(email, password) {
	await ensureDatabase();

	if (!email || !password) {
		return {
			ok: false,
			message: 'Please fill in all fields.'
		};
	}

	if (!email.includes('@')) {
		return {
			ok: false,
			message: 'Please enter a valid email.'
		};
	}

	if (password.length < 6) {
		return {
			ok: false,
			message: 'Password must be at least 6 characters.'
		};
	}

	if (findUserByEmail(email)) {
		return {
			ok: false,
			message: 'Unable to create account.'
		};
	}

	const user = await createUser(email, password);

	return {
		ok: true,
		message: 'Account created successfully!',
		user
	};
}

// Log in an existing user.
export async function login(email, password) {
	await ensureDatabase();

	const user = findUserByEmail(email || '');

	const passwordCorrect = await verifyPassword(
		user,
		password || ''
	);

	// Same error for unknown email and incorrect password.
	if (!passwordCorrect) {
		return {
			ok: false,
			message: 'Invalid email or password.'
		};
	}

	const session = createSession(user);

	return {
		ok: true,
		message: 'Login successful!',
		user: {
			id: user.id,
			email: user.email,
			role: user.role
		},
		session
	};
}

// Get the currently logged-in user.
export function getCurrentUser() {
	const session = getCurrentSession();

	if (!session) return null;

	return {
		id: session.userId,
		email: session.email,
		role: session.role
	};
}

// Check whether the user is logged in.
export function isAuthenticated() {
	return getCurrentUser() !== null;
}

// Protect the members page.
export function requireMember() {
	const user = getCurrentUser();

	if (!user) {
		return {
			allowed: false,
			status: 302,
			redirect: '/login'
		};
	}

	return {
		allowed: true,
		user
	};
}

// Protect the admin page.
export function requireAdmin() {
	const user = getCurrentUser();

	if (!user) {
		return {
			allowed: false,
			status: 302,
			redirect: '/login'
		};
	}

	if (user.role !== 'admin') {
		return {
			allowed: false,
			status: 403,
			message: 'Forbidden: Admin access only.'
		};
	}

	return {
		allowed: true,
		user
	};
}

// Log out and destroy the session.
export function logout() {
	clearSession();

	return {
		ok: true,
		message: 'Logged out successfully.'
	};
}
