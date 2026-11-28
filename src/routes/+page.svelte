
<script>
	import { onMount } from 'svelte';

	import {
		signup,
		login,
		logout,
		getCurrentUser,
		requireMember,
		requireAdmin
	} from '#lib/mock-server/auth.js';

	import {
		getCookieJar,
		getDocumentCookieLine,
		getServerSessions,
		fastForwardClock,
		getServerTime
	} from '#lib/mock-server/sessions.js';

	import {
		getAllUsers
	} from '#lib/mock-server/database.js';

	let currentPage = $state('login');
	let currentUser = $state(null);

	let email = $state('');
	let password = $state('');
	let confirmPassword = $state('');

	let errorMessage = $state('');
	let successMessage = $state('');

	let guestbookMessage = $state('');
	let guestbook = $state([]);

	let cookieJar = $state([]);
	let serverSessions = $state([]);
	let users = $state([]);

	let documentCookie = $state('(nothing)');
	let serverClock = $state('');

	let isLoading = $state(true);

	function refreshPanels() {
		cookieJar = getCookieJar();
		serverSessions = getServerSessions();
		documentCookie = getDocumentCookieLine();
		users = getAllUsers();
		serverClock = new Date(getServerTime()).toLocaleString();
	}

	onMount(async () => {
		currentUser = getCurrentUser();

		refreshPanels();

		isLoading = false;
	});

	function clearMessages() {
		errorMessage = '';
		successMessage = '';
	}

	function goTo(page) {
		clearMessages();

		if (page === 'members') {
			const result = requireMember();

			if (!result.allowed) {
				currentPage = 'login';
				errorMessage = 'Please log in to access the members area.';
				return;
			}
		}

		if (page === 'admin') {
			const result = requireAdmin();

			if (!result.allowed) {
				errorMessage = result.status === 403
					? '403 Forbidden: Admin access only.'
					: 'Please log in first.';

				currentPage = result.status === 302 ? 'login' : currentPage;
				return;
			}
		}

		currentPage = page;
	}

	async function handleSignup() {
		clearMessages();

		if (password !== confirmPassword) {
			errorMessage = 'Passwords do not match.';
			return;
		}

		const result = await signup(email, password);

		if (!result.ok) {
			errorMessage = result.message;
			return;
		}

		successMessage = result.message;

		email = '';
		password = '';
		confirmPassword = '';

		refreshPanels();

		currentPage = 'login';
	}

	async function handleLogin() {
		clearMessages();

		const result = await login(email, password);

		if (!result.ok) {
			errorMessage = result.message;
			return;
		}

		currentUser = result.user;

		email = '';
		password = '';

		currentPage = 'members';

		successMessage = 'Welcome! You are now logged in.';

		refreshPanels();
	}

	function handleLogout() {
		logout();

		currentUser = null;
		currentPage = 'login';

		clearMessages();

		successMessage = 'You have logged out successfully.';

		refreshPanels();
	}

	function fastForward() {
		fastForwardClock(2);

		// The next protected-page visit will check session expiration.
		refreshPanels();

		successMessage = 'Server clock advanced by 2 hours. Try opening Members again.';
		errorMessage = '';
	}

	function addGuestbookMessage() {
		if (!guestbookMessage.trim()) {
			errorMessage = 'Please enter a message.';
			return;
		}

		if (!currentUser) {
			currentPage = 'login';
			errorMessage = 'Please log in first.';
			return;
		}

		guestbook.push({
			email: currentUser.email,
			message: guestbookMessage.trim()
		});

		guestbookMessage = '';
		successMessage = 'Message posted successfully!';
		errorMessage = '';
	}
</script>

<svelte:head>
	<title>Club Portal - Activity 14</title>
	<meta name="description" content="Authentication patterns with Svelte 5" />
</svelte:head>

<div class="app">

	<header>
		<div class="header-content">
			<div class="logo">
				<div class="logo-icon">🔐</div>
				<div>
					<h1>Club Portal</h1>
					<p>Activity 14: Authentication Patterns</p>
				</div>
			</div>

			<div class="user-info">
				{#if currentUser}
					<span>👤 {currentUser.email}</span>
					<span class="role">{currentUser.role}</span>
				{:else}
					<span>Guest Visitor</span>
				{/if}
			</div>
		</div>

		<nav>
			<button class:active={currentPage === 'login'} onclick={() => goTo('login')}>Login</button>
			<button class:active={currentPage === 'signup'} onclick={() => goTo('signup')}>Sign Up</button>
			<button class:active={currentPage === 'members'} onclick={() => goTo('members')}>Members</button>
			<button class:active={currentPage === 'admin'} onclick={() => goTo('admin')}>Admin</button>

			{#if currentUser}
				<button class="logout-btn" onclick={handleLogout}>Logout</button>
			{/if}
		</nav>
	</header>

	<main>
		{#if errorMessage}
			<div class="alert error">
				<span>⚠️</span>
				{errorMessage}
			</div>
		{/if}

		{#if successMessage}
			<div class="alert success">
				<span>✓</span>
				{successMessage}
			</div>
		{/if}

		{#if isLoading}
			<section class="card">
				<p>Loading authentication...</p>
			</section>

		{:else if currentPage === 'login'}

			<section class="card auth-card">
				<div class="icon-circle">🔑</div>

				<h2>Welcome Back</h2>
				<p class="subtitle">Log in to access your club account.</p>

				<form onsubmit={(event) => { event.preventDefault(); handleLogin(); }}>
					<label for="login-email">Email Address</label>
					<input
						id="login-email"
						type="email"
						bind:value={email}
						placeholder="Enter your email"
						required
					/>

					<label for="login-password">Password</label>
					<input
						id="login-password"
						type="password"
						bind:value={password}
						placeholder="Enter your password"
						required
					/>

					<button class="primary full" type="submit">Log In</button>
				</form>

				<p class="switch-text">
					Don't have an account?
					<button class="text-btn" onclick={() => goTo('signup')}>Sign up</button>
				</p>

				<div class="demo-box">
					<strong>Demo accounts</strong>
					<p>Member: member@club.com / member123</p>
					<p>Admin: admin@club.com / admin123</p>
				</div>
			</section>

		{:else if currentPage === 'signup'}

			<section class="card auth-card">
				<div class="icon-circle">📝</div>

				<h2>Create Account</h2>
				<p class="subtitle">Join our school club today.</p>

				<form onsubmit={(event) => { event.preventDefault(); handleSignup(); }}>
					<label for="signup-email">Email Address</label>
					<input
						id="signup-email"
						type="email"
						bind:value={email}
						placeholder="Enter your email"
						required
					/>

					<label for="signup-password">Password</label>
					<input
						id="signup-password"
						type="password"
						bind:value={password}
						placeholder="At least 6 characters"
						minlength="6"
						required
					/>

					<label for="confirm-password">Confirm Password</label>
					<input
						id="confirm-password"
						type="password"
						bind:value={confirmPassword}
						placeholder="Confirm your password"
						required
					/>

					<button class="primary full" type="submit">Create Account</button>
				</form>

				<p class="switch-text">
					Already have an account?
					<button class="text-btn" onclick={() => goTo('login')}>Log in</button>
				</p>
			</section>

		{:else if currentPage === 'members'}

			{#if requireMember().allowed}
				<section class="card">
					<div class="page-heading">
						<div>
							<span class="eyebrow">MEMBER DASHBOARD</span>
							<h2>Welcome to the Members Area!</h2>
							<p class="subtitle">You have successfully authenticated.</p>
						</div>
						<div class="big-icon">🎉</div>
					</div>

					<div class="protected-box">
						<h3>🔒 Protected Content</h3>
						<p>Only logged-in members can access this section.</p>
						<p><strong>Email:</strong> {currentUser.email}</p>
						<p><strong>Role:</strong> {currentUser.role}</p>
					</div>

					<h3>Club Guestbook</h3>
					<p class="subtitle">Share a message with other club members.</p>

					<form onsubmit={(event) => { event.preventDefault(); addGuestbookMessage(); }}>
						<textarea
							bind:value={guestbookMessage}
							placeholder="Write your message here..."
							rows="4"
						></textarea>

						<button class="primary full" type="submit">Post Message</button>
					</form>

					<div class="guestbook-list">
						<h3>Messages</h3>

						{#if guestbook.length === 0}
							<p class="empty">No messages yet. Be the first!</p>
						{:else}
							{#each guestbook as entry, index}
								<div class="message">
									<strong>{entry.email}</strong>
									<p>{entry.message}</p>
									<small>Message #{index + 1}</small>
								</div>
							{/each}
						{/if}
					</div>
				</section>
			{:else}
				<section class="card">
					<h2>Access Denied</h2>
					<p>Please log in first.</p>
					<button class="primary" onclick={() => goTo('login')}>Go to Login</button>
				</section>
			{/if}

		{:else if currentPage === 'admin'}

			{#if requireAdmin().allowed}
				<section class="card">
					<span class="eyebrow">ADMINISTRATION</span>
					<h2>Admin Dashboard</h2>
					<p class="subtitle">Welcome, administrator. You have full admin access.</p>

					<div class="protected-box admin-box">
						<h3>🛡️ Administrator Access Granted</h3>
						<p>Only users with the admin role should access this section.</p>
						<p><strong>Signed in as:</strong> {currentUser.email}</p>
					</div>

					<h3>Registered Users</h3>

					{#each users as user}
						<div class="message">
							<strong>{user.email}</strong>
							<p>Role: {user.role}</p>
							<p class="hash-text">Salt: {user.salt}</p>
							<p class="hash-text">Hash: {user.hash}</p>
						</div>
					{/each}

					<p class="warning">
						⚠️ This is a teaching demo. The displayed hashes are generated with PBKDF2,
						not a production authentication service.
					</p>
				</section>
			{:else}
				<section class="card">
					<h2>403 Forbidden</h2>
					<p>You do not have administrator permission.</p>
					<button class="primary" onclick={() => goTo('members')}>Back to Members</button>
				</section>
			{/if}

		{/if}

		<!-- Cookie and server memory inspection panels -->
		<section class="card inspection">
			<div class="inspection-heading">
				<div>
					<span class="eyebrow">DEVELOPER TOOLS</span>
					<h2>Security Inspection</h2>
				</div>
				<button class="refresh-btn" onclick={refreshPanels}>↻ Refresh</button>
			</div>

			<div class="panel">
				<h3>🍪 Cookie Jar</h3>

				{#if cookieJar.length > 0}
					{#each cookieJar as cookie}
						<div class="cookie-item">
							<strong>{cookie.name}</strong>
							<p>HttpOnly: {String(cookie.httpOnly)}</p>
							<p>SameSite: {cookie.sameSite}</p>
							<p>Path: {cookie.path}</p>
							<p>Max-Age: {cookie.maxAge} seconds</p>
							<p>Value: {cookie.value}</p>
						</div>
					{/each}
				{:else}
					<p class="empty">No active session cookie.</p>
				{/if}

				<div class="document-cookie">
					<strong>document.cookie</strong>
					<p>{documentCookie}</p>
				</div>
			</div>

			<div class="panel">
				<h3>🖥️ Server Memory</h3>

				<p><strong>Server time:</strong> {serverClock}</p>

				<h4>Stored Users</h4>

				{#each users as user}
					<div class="memory-item">
						<strong>{user.email}</strong>
						<p>Role: {user.role}</p>
						<p class="hash-text">Salt: {user.salt}</p>
						<p class="hash-text">Hash: {user.hash}</p>
					</div>
				{/each}

				{#if users.length === 0}
					<p class="empty">No users found.</p>
				{/if}

				<h4>Active Sessions</h4>

				{#if serverSessions.length > 0}
					{#each serverSessions as session}
						<div class="memory-item">
							<strong>{session.email}</strong>
							<p>Role: {session.role}</p>
							<p>Session ID: {session.id}</p>
							<p>Expires: {new Date(session.expiresAt).toLocaleString()}</p>
						</div>
					{/each}
				{:else}
					<p class="empty">No active sessions.</p>
				{/if}

				<button class="warning-btn" onclick={fastForward}>
					⏩ Fast-forward the server clock 2 hours
				</button>
			</div>

			<div class="demo-note">
				<strong>Security note</strong>
				<p>
					This page simulates cookie and session behavior in the browser.
					The cookie panel is not a real browser HttpOnly cookie,
					and the mock server is not isolated from the client.
				</p>
			</div>
		</section>
	</main>

	<footer>
		<p>Club Portal · Activity 14: Authentication Patterns</p>
		<p>Learn about hashing, salts, sessions, cookies and XSS.</p>
	</footer>
</div>

<style>
	:global(*) {
		box-sizing: border-box;
	}

	:global(body) {
		margin: 0;
		font-family: Arial, Helvetica, sans-serif;
		background: #f1f5f9;
		color: #1e293b;
	}

	.app {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}

	header {
		background: #1e3a8a;
		color: white;
		padding: 24px 5%;
	}

	.header-content {
		max-width: 1100px;
		margin: auto;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 20px;
	}

	.logo {
		display: flex;
		align-items: center;
		gap: 14px;
	}

	.logo-icon {
		font-size: 35px;
	}

	header h1 {
		margin: 0 0 5px;
		font-size: 26px;
	}

	header p {
		margin: 0;
		color: #bfdbfe;
	}

	.user-info {
		display: flex;
		gap: 10px;
		align-items: center;
		flex-wrap: wrap;
		font-size: 13px;
	}

	.role {
		background: #dbeafe;
		color: #1e3a8a;
		padding: 5px 10px;
		border-radius: 20px;
		font-weight: bold;
	}

	nav {
		max-width: 1100px;
		margin: 22px auto 0;
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}

	button {
		border: none;
		border-radius: 8px;
		padding: 11px 17px;
		cursor: pointer;
		font-weight: bold;
		transition: 0.2s;
	}

	button:hover {
		transform: translateY(-1px);
		opacity: 0.9;
	}

	nav button {
		background: #dbeafe;
		color: #1e3a8a;
	}

	nav button.active {
		background: white;
		color: #1d4ed8;
	}

	nav .logout-btn {
		background: #fee2e2;
		color: #b91c1c;
	}

	main {
		width: 100%;
		max-width: 900px;
		margin: 35px auto;
		padding: 0 20px;
		flex: 1;
	}

	.card {
		background: white;
		padding: 30px;
		border-radius: 16px;
		box-shadow: 0 5px 25px #00000009;
		margin-bottom: 25px;
	}

	.auth-card {
		max-width: 500px;
		margin: 0 auto 25px;
	}

	.icon-circle {
		width: 60px;
		height: 60px;
		background: #dbeafe;
		border-radius: 50%;
		display: grid;
		place-items: center;
		font-size: 28px;
		margin-bottom: 18px;
	}

	h2 {
		margin-top: 0;
		color: #1e3a8a;
	}

	h3 {
		margin-top: 25px;
	}

	.subtitle {
		color: #64748b;
		line-height: 1.6;
	}

	label {
		display: block;
		margin: 18px 0 7px;
		font-weight: bold;
		font-size: 14px;
	}

	input, textarea {
		width: 100%;
		padding: 13px;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		font-size: 15px;
		font-family: inherit;
	}

	input:focus, textarea:focus {
		outline: 2px solid #93c5fd;
		border-color: #2563eb;
	}

	textarea {
		resize: vertical;
		margin-top: 12px;
	}

	.primary {
		background: #2563eb;
		color: white;
	}

	.full {
		width: 100%;
		margin-top: 20px;
	}

	.switch-text {
		text-align: center;
		margin-top: 20px;
		font-size: 14px;
	}

	.text-btn {
		padding: 0;
		background: none;
		color: #2563eb;
	}

	.demo-box {
		background: #eff6ff;
		padding: 15px;
		border-radius: 9px;
		margin-top: 25px;
		font-size: 13px;
	}

	.demo-box p {
		margin-bottom: 5px;
	}

	.alert {
		padding: 15px;
		border-radius: 9px;
		margin-bottom: 18px;
		display: flex;
		gap: 10px;
		align-items: center;
	}

	.error {
		background: #fee2e2;
		color: #991b1b;
	}

	.success {
		background: #dcfce7;
		color: #166534;
	}

	.page-heading, .inspection-heading {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 15px;
	}

	.big-icon {
		font-size: 45px;
	}

	.eyebrow {
		color: #2563eb;
		font-weight: bold;
		font-size: 11px;
		letter-spacing: 1.5px;
	}

	.protected-box {
		padding: 20px;
		background: #dcfce7;
		color: #166534;
		border-radius: 10px;
		margin: 25px 0;
	}

	.admin-box {
		background: #ede9fe;
		color: #5b21b6;
	}

	.message, .memory-item, .cookie-item {
		border: 1px solid #e2e8f0;
		padding: 14px;
		border-radius: 9px;
		margin-top: 12px;
		overflow-wrap: anywhere;
	}

	.message p {
		white-space: pre-wrap;
	}

	.message small {
		color: #94a3b8;
	}

	.empty {
		color: #94a3b8;
		font-size: 14px;
	}

	.inspection {
		background: #f8fafc;
		border: 1px solid #e2e8f0;
	}

	.inspection-heading {
		margin-bottom: 20px;
	}

	.refresh-btn {
		background: #dbeafe;
		color: #1e40af;
	}

	.panel {
		background: white;
		border: 1px solid #e2e8f0;
		border-radius: 10px;
		padding: 18px;
		margin-top: 16px;
	}

	.panel h3 {
		margin-top: 0;
		color: #1e3a8a;
	}

	.panel h4 {
		margin-bottom: 8px;
	}

	.document-cookie {
		margin-top: 15px;
		padding: 12px;
		background: #f1f5f9;
		border-radius: 8px;
	}

	.hash-text {
		font-family: monospace;
		font-size: 11px;
		overflow-wrap: anywhere;
	}

	.warning {
		padding: 13px;
		background: #fef3c7;
		color: #92400e;
		border-radius: 8px;
		font-size: 13px;
		line-height: 1.6;
	}

	.warning-btn {
		background: #fef3c7;
		color: #92400e;
		margin-top: 15px;
		width: 100%;
	}

	.demo-note {
		background: #fff7ed;
		color: #9a3412;
		padding: 15px;
		border-radius: 9px;
		margin-top: 18px;
		font-size: 13px;
		line-height: 1.6;
	}

	.demo-note p {
		margin-bottom: 0;
	}

	footer {
		text-align: center;
		padding: 25px;
		background: white;
		color: #64748b;
		font-size: 13px;
	}

	@media (max-width: 600px) {
		.header-content {
			align-items: flex-start;
			flex-direction: column;
		}

		.card {
			padding: 20px;
		}

		.page-heading {
			align-items: flex-start;
		}
	}
</style>

