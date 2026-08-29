<script lang="ts">
	import { ChevronLeft, ChevronRight } from '@lucide/svelte';

	let {
		page = 1,
		totalPages = 1,
		total = 0,
		pageSize = 20,
		onPageChange
	}: {
		page?: number;
		totalPages?: number;
		total?: number;
		pageSize?: number;
		onPageChange: (page: number) => void;
	} = $props();

	const from = $derived((page - 1) * pageSize + 1);
	const to = $derived(Math.min(page * pageSize, total));

	function pages() {
		const arr: (number | '...')[] = [];
		if (totalPages <= 7) {
			for (let i = 1; i <= totalPages; i++) arr.push(i);
		} else {
			arr.push(1);
			if (page > 3) arr.push('...');
			for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) arr.push(i);
			if (page < totalPages - 2) arr.push('...');
			arr.push(totalPages);
		}
		return arr;
	}
</script>

{#if totalPages > 1}
	<div class="flex items-center justify-between py-2.5">
		<span class="text-xs text-muted-foreground">
			{total > 0 ? `${from}–${to} of ${total}` : 'No results'}
		</span>
		<div class="flex items-center gap-1">
			<button
				onclick={() => onPageChange(Math.max(1, page - 1))}
				disabled={page === 1}
				class="inline-flex size-[30px] items-center justify-center rounded-md border border-input bg-transparent text-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-40"
			>
				<ChevronLeft size={14} />
			</button>
			{#each pages() as p, i (i)}
				{#if p === '...'}
					<span class="w-[30px] text-center text-sm text-muted-foreground">…</span>
				{:else}
					<button
						onclick={() => onPageChange(p as number)}
						class={[
							'inline-flex size-[30px] items-center justify-center rounded-md border text-sm font-medium transition-colors',
							page === p
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-input bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground'
						]}
					>
						{p}
					</button>
				{/if}
			{/each}
			<button
				onclick={() => onPageChange(Math.min(totalPages, page + 1))}
				disabled={page === totalPages}
				class="inline-flex size-[30px] items-center justify-center rounded-md border border-input bg-transparent text-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-40"
			>
				<ChevronRight size={14} />
			</button>
		</div>
	</div>
{/if}
