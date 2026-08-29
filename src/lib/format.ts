// Shared display formatting helpers used across pages and components.

/** Format a number in Bangladeshi grouping (e.g. 1,25,000). */
export function fmt(n: number) {
	return new Intl.NumberFormat('en-BD').format(n);
}

export function escapeHtml(v: unknown) {
	return String(v ?? '')
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

/** First letters of the first two words, uppercased — for avatar fallbacks. */
export function initials(name: string) {
	return name
		.split(' ')
		.map((n) => n[0])
		.join('')
		.toUpperCase()
		.slice(0, 2);
}

const STATUS_BADGE_CLASSES: Record<string, string> = {
	active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
	inactive: 'bg-gray-100 text-gray-600 border-gray-200',
	suspended: 'bg-red-50 text-red-600 border-red-200',
	dropped: 'bg-orange-50 text-orange-600 border-orange-200',
	completed: 'bg-blue-50 text-blue-600 border-blue-200',
	paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
	partial: 'bg-amber-50 text-amber-700 border-amber-200',
	unpaid: 'bg-red-50 text-red-600 border-red-200',
	closed: 'bg-gray-100 text-gray-600 border-gray-200'
};

const STATUS_BADGE_LABELS: Record<string, string> = {
	active: 'Active',
	inactive: 'Inactive',
	suspended: 'Suspended',
	dropped: 'Dropped',
	completed: 'Completed',
	paid: 'Paid',
	partial: 'Partial',
	unpaid: 'Unpaid',
	closed: 'Closed'
};

export function statusBadgeClass(status: string) {
	return STATUS_BADGE_CLASSES[status] ?? STATUS_BADGE_CLASSES['active'];
}

export function statusBadgeLabel(status: string) {
	return STATUS_BADGE_LABELS[status] ?? status;
}
