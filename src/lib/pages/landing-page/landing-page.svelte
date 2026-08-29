<script lang="ts">
	import { APP_NAME } from '$lib/constants';
	import './landing.css';
	import LandingHeader from './components/landing-header.svelte';
	import LandingHero from './components/landing-hero.svelte';
	import SectionProblem from './components/section-problem.svelte';
	import SectionAuth from './components/section-auth.svelte';
	import SectionOrgs from './components/section-orgs.svelte';
	import SectionRbac from './components/section-rbac.svelte';
	import SectionStack from './components/section-stack.svelte';
	import SectionScope from './components/section-scope.svelte';
	import SectionCta from './components/section-cta.svelte';
	import LandingFooter from './components/landing-footer.svelte';

	let {
		isAuthenticated = false,
		origin = '',
		githubUrl = ''
	}: { isAuthenticated?: boolean; origin?: string; githubUrl?: string } = $props();

	const title = `${APP_NAME} — auth, orgs & RBAC for Cloudflare Workers`;
	const description =
		'A clone-and-go multi-tenant starter for Cloudflare Workers: email & Google auth, ' +
		'organizations with email invites, and permission-slug RBAC — Better Auth, D1, and ' +
		'Cloudflare Email Sending, in one Worker.';

	// Absolute URLs for social crawlers (fall back to relative during CSR).
	const ogImage = `${origin}/og-image.png`;
	const ogUrl = `${origin}/`;
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />

	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={APP_NAME} />
	<meta property="og:url" content={ogUrl} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content={ogImage} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="{APP_NAME} logo" />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={ogImage} />

	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		rel="stylesheet"
		href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap"
	/>
</svelte:head>

<a href="#main" class="skip-link">Skip to content</a>

<div class="landing">
	<LandingHeader {isAuthenticated} {githubUrl} />

	<main id="main">
		<LandingHero {isAuthenticated} />
		<SectionProblem />
		<SectionAuth />
		<SectionOrgs />
		<SectionRbac />
		<SectionStack />
		<SectionScope />
		<SectionCta {isAuthenticated} />
	</main>

	<LandingFooter {githubUrl} />
</div>
