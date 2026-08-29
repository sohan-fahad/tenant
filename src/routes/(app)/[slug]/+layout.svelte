<script lang="ts">
	// Workspace shell for `/[slug]/*` — the collapsible sidebar plus an inset with
	// a breadcrumb header. The sidebar nav, org switcher and user menu are all
	// scoped to the organization currently in the URL (`data.org`).
	import { afterNavigate, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from 'svelte-sonner';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import * as Breadcrumb from '$lib/components/ui/breadcrumb';
	import { Separator } from '$lib/components/ui/separator';
	import AppSidebar from '$lib/components/app/app-sidebar.svelte';
	import { adminMenuItems } from '$lib/constants';
	import { OrganizationApiService } from '$lib/services/apis';

	let { children, data } = $props();

	const menu = $derived(adminMenuItems(data.org.slug));
	const current = $derived(
		menu.find((i) => page.url.pathname === i.href || page.url.pathname.startsWith(i.href + '/'))
	);

	// The URL is the source of truth for which workspace is active. When it points
	// at a workspace the session has not activated yet (a switch or a deep link),
	// flip the active org before the page's own data loads. Rendering keys off
	// `data.needsActivation` so no child page fetches against the wrong tenant.
	let syncing = false;
	afterNavigate(async () => {
		if (!data.needsActivation || syncing) return;
		syncing = true;
		try {
			await OrganizationApiService.activate(data.org.id);
			await invalidateAll();
		} catch (err) {
			toast.error((err as Error).message);
		} finally {
			syncing = false;
		}
	});
</script>

<Sidebar.Provider>
	<AppSidebar user={data.user} org={data.org} orgRole={data.role} />
	<Sidebar.Inset>
		<header
			class="flex h-16 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12"
		>
			<div class="flex items-center gap-2 px-4">
				<Sidebar.Trigger class="-ms-1" />
				<Separator orientation="vertical" class="me-2 data-[orientation=vertical]:h-4" />
				<Breadcrumb.Root>
					<Breadcrumb.List>
						<Breadcrumb.Item class="hidden md:block">
							<Breadcrumb.Link href={menu[0].href}>{data.org.name}</Breadcrumb.Link>
						</Breadcrumb.Item>
						<Breadcrumb.Separator class="hidden md:block" />
						<Breadcrumb.Item>
							<Breadcrumb.Page>{current?.label ?? 'Overview'}</Breadcrumb.Page>
						</Breadcrumb.Item>
					</Breadcrumb.List>
				</Breadcrumb.Root>
			</div>
		</header>
		<!-- Pages own their padding (each *-page root uses p-6). -->
		<div class="flex flex-1 flex-col">
			{#if data.needsActivation}
				<div class="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
					Switching workspace…
				</div>
			{:else}
				{@render children()}
			{/if}
		</div>
	</Sidebar.Inset>
</Sidebar.Provider>
