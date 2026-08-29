<script lang="ts">
	import { LogOut } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { APP_NAME, ROUTES } from '$lib/constants';
	import { signOut } from '$lib/client/auth';
	import CreateOrganizationWizard from './components/create-organization-wizard.svelte';

	let { user }: { user?: { name?: string | null; email?: string | null } } = $props();

	const firstName = $derived((user?.name || user?.email || '').split(' ')[0]);

	async function logout() {
		await signOut();
		await goto(ROUTES.AUTH.LOGIN);
	}
</script>

<div class="flex min-h-svh flex-col bg-background">
	<header class="flex items-center justify-between px-6 py-5">
		<a href={ROUTES.HOME} class="flex items-center gap-2" aria-label="{APP_NAME} home">
			<span class="grid size-8 place-items-center rounded-lg bg-foreground p-1.5">
				<img src="/logo.svg" alt="" class="size-full" />
			</span>
			<span class="text-sm font-medium">{APP_NAME}</span>
		</a>
		<button
			type="button"
			onclick={logout}
			class="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
		>
			<LogOut class="size-4" /> Sign out
		</button>
	</header>

	<main class="flex flex-1 items-center justify-center px-6 py-10">
		<div class="w-full max-w-lg">
			<div class="mb-8">
				<p class="font-mono text-xs tracking-wide text-muted-foreground uppercase">
					{firstName ? `Welcome, ${firstName}` : 'Welcome'}
				</p>
				<h1 class="mt-2 font-serif text-3xl tracking-tight">Create your organization</h1>
				<p class="mt-2 text-sm text-muted-foreground">
					An organization is your team's workspace — members, roles and permissions all live inside
					it. You'll be its owner.
				</p>
			</div>

			<div class="rounded-2xl border bg-card p-6 sm:p-8">
				<CreateOrganizationWizard />
			</div>
		</div>
	</main>
</div>
