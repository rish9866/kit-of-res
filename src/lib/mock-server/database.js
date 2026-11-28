
const users = [];

const encoder = new TextEncoder();

function toHex(buffer) {
	return Array.from(new Uint8Array(buffer))
		.map(byte => byte.toString(16).padStart(2, '0'))
		.join('');
}

function randomSalt() {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	return toHex(bytes);
}

// Demo password hashing using PBKDF2.
// This is stronger than a simple hash, but production apps
// should use a dedicated password hashing library such as Argon2id.
export async function hashPassword(password, salt) {
	const key = await crypto.subtle.importKey(
		'raw',
		encoder.encode(password),
		'PBKDF2',
		false,
		['deriveBits']
	);

	const result = await crypto.subtle.deriveBits(
		{
			name: 'PBKDF2',
			salt: encoder.encode(salt),
			iterations: 100000,
			hash: 'SHA-256'
		},
		key,
		256
	);

	return toHex(result);
}

export async function createUser(email, password, role = 'member') {
	const normalizedEmail = email.trim().toLowerCase();

	if (users.some(user => user.email === normalizedEmail)) {
		throw new Error('Email already exists.');
	}

	const salt = randomSalt();
	const hash = await hashPassword(password, salt);

	const user = {
		id: crypto.randomUUID(),
		email: normalizedEmail,
		salt,
		hash,
		role
	};

	users.push(user);

	return {
		id: user.id,
		email: user.email,
		role: user.role
	};
}

export function findUserByEmail(email) {
	const normalizedEmail = email.trim().toLowerCase();

	return users.find(user => user.email === normalizedEmail) || null;
}

export function findUserById(id) {
	return users.find(user => user.id === id) || null;
}

export function getAllUsers() {
	return users.map(user => ({
		id: user.id,
		email: user.email,
		role: user.role,
		salt: user.salt,
		hash: user.hash
	}));
}

export async function verifyPassword(user, password) {
	if (!user) return false;

	const hash = await hashPassword(password, user.salt);

	return hash === user.hash;
}

// Create two demo accounts.
export async function initializeDatabase() {
	if (users.length > 0) return;

	await createUser('member@club.com', 'member123', 'member');
	await createUser('admin@club.com', 'admin123', 'admin');
}
