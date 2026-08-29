<script lang="ts">
	import { browser } from '$app/environment';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';

	const DISMISSED_KEY = 'pwa-install-dismissed-at';
	const SNOOZE_DAYS = 14;

	type BeforeInstallPromptEvent = Event & {
		prompt: () => Promise<void>;
		userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
	};

	let deferredPrompt = $state<BeforeInstallPromptEvent | null>(null);
	let open = $state(false);
	let installing = $state(false);

	function wasRecentlyDismissed() {
		const raw = localStorage.getItem(DISMISSED_KEY);
		if (!raw) return false;
		const dismissedAt = Number(raw);
		if (Number.isNaN(dismissedAt)) return false;
		const days = (Date.now() - dismissedAt) / (1000 * 60 * 60 * 24);
		return days < SNOOZE_DAYS;
	}

	function isStandalone() {
		return (
			window.matchMedia('(display-mode: standalone)').matches ||
			(navigator as unknown as { standalone?: boolean }).standalone === true
		);
	}

	$effect(() => {
		if (!browser || isStandalone() || wasRecentlyDismissed()) return;

		const onBeforeInstallPrompt = (event: Event) => {
			event.preventDefault();
			deferredPrompt = event as BeforeInstallPromptEvent;
			open = true;
		};

		const onInstalled = () => {
			open = false;
			deferredPrompt = null;
		};

		window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
		window.addEventListener('appinstalled', onInstalled);

		return () => {
			window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
			window.removeEventListener('appinstalled', onInstalled);
		};
	});

	function dismiss() {
		localStorage.setItem(DISMISSED_KEY, String(Date.now()));
		open = false;
	}

	async function install() {
		if (!deferredPrompt) return;
		installing = true;
		try {
			await deferredPrompt.prompt();
			const { outcome } = await deferredPrompt.userChoice;
			if (outcome === 'dismissed') {
				localStorage.setItem(DISMISSED_KEY, String(Date.now()));
			}
		} finally {
			installing = false;
			deferredPrompt = null;
			open = false;
		}
	}

	function onOpenChange(next: boolean) {
		if (!next) dismiss();
	}
</script>

<Dialog.Root {open} {onOpenChange}>
	<Dialog.Content class="sm:max-w-sm">
		<Dialog.Header class="items-center text-center">
			<img src="/logo.png" alt="Excellence Academy" class="mb-2 h-10 w-auto" />
			<Dialog.Title>Install Excellence Academy</Dialog.Title>
			<Dialog.Description>
				Add this app to your device for quick, full-screen access without opening a browser tab.
			</Dialog.Description>
		</Dialog.Header>
		<Dialog.Footer class="flex-row justify-center gap-2 sm:justify-center">
			<Button variant="outline" onclick={dismiss}>Not now</Button>
			<Button onclick={install} disabled={installing}>
				{installing ? 'Installing…' : 'Install'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
