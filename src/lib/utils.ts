import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';

dayjs.extend(customParseFormat);
dayjs.extend(utc);
dayjs.extend(timezone);

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

// Type helpers expected by shadcn-svelte components
export type WithElementRef<T, E extends HTMLElement = HTMLElement> = T & { ref?: E | null };
export type WithoutChildren<T> = Omit<T, 'children'>;
export type WithoutChildrenOrChild<T> = Omit<T, 'children' | 'child'>;
export type WithoutChild<T> = Omit<T, 'child'>;

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Grab-bag of helpers shared by API services and ViewModels. Static-only class
 * (rather than loose exports) so call sites read `UtilsService.queryNormalizer(...)`
 * and stay greppable.
 */
export class UtilsService {
	public static isDesktop() {
		return typeof window !== 'undefined' && window.innerWidth >= 1024;
	}

	public static formatCurrency(price: number, currency = 'BDT') {
		return new Intl.NumberFormat('en-BD', {
			style: 'currency',
			currency,
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		}).format(price);
	}

	/**
	 * Serialises a filter state object into a query string, skipping anything
	 * falsy (null, undefined, '', false, 0) plus empty arrays/objects — so a
	 * ViewModel can pass its whole state without emitting `?status=undefined`.
	 */
	public static queryNormalizer = (options: any): string => {
		const items: string[] = [];

		for (const key in options) {
			const value = options[key];

			if (!value) continue;

			if (
				(Array.isArray(value) && value.length === 0) ||
				(typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0)
			) {
				continue;
			}

			const serializedValue = typeof value === 'object' ? JSON.stringify(value) : String(value);

			items.push(`${encodeURIComponent(key)}=${encodeURIComponent(serializedValue)}`);
		}

		return items.join('&');
	};

	/** Convert a plain object to FormData (nested objects/arrays, Files, Dates). */
	public static toFormData(
		data: any,
		opts?: {
			prefix?: string;
			indices?: boolean;
			nullsAsEmptyStrings?: boolean;
			booleansAsIntegers?: boolean;
		}
	): FormData {
		const {
			prefix,
			indices = false,
			nullsAsEmptyStrings = false,
			booleansAsIntegers = false
		} = opts ?? {};

		const form = new FormData();

		const append = (fd: FormData, value: any, key: string) => {
			if (value === undefined) return;

			if (value === null) {
				if (nullsAsEmptyStrings) fd.append(key, '');
				return;
			}

			if (value instanceof File || value instanceof Blob) {
				fd.append(key, value);
				return;
			}

			if (value instanceof Date) {
				fd.append(key, value.toISOString());
				return;
			}

			if (typeof value === 'boolean') {
				fd.append(key, booleansAsIntegers ? (value ? '1' : '0') : String(value));
				return;
			}

			if (typeof value !== 'object') {
				fd.append(key, String(value));
				return;
			}

			if (Array.isArray(value)) {
				if (value.length === 0) {
					fd.append(indices ? `${key}[0]` : `${key}[]`, '');
					return;
				}
				value.forEach((v, i) => {
					append(fd, v, indices ? `${key}[${i}]` : `${key}[]`);
				});
				return;
			}

			for (const k of Object.keys(value)) {
				append(fd, value[k], `${key}[${k}]`);
			}
		};

		if (prefix) {
			append(form, data, prefix);
		} else {
			for (const key of Object.keys(data ?? {})) {
				append(form, data[key], key);
			}
		}

		return form;
	}

	public static dateFormat(date: any, format = 'DD MMM YYYY') {
		return dayjs(date).format(format);
	}

	public static timeFormat(time: any) {
		return dayjs(time, 'HH:mm:ss').format('hh:mm A');
	}

	public static getUtcTime(date: any) {
		return dayjs(date).utc().format();
	}

	public static debounce = (cb: any, wait: number) => {
		let timeout: ReturnType<typeof setTimeout>;
		return function (...args: any[]) {
			clearTimeout(timeout);
			timeout = setTimeout(() => cb(...args), wait);
		};
	};

	public static delay = (delayInms: number) => {
		return new Promise((resolve) => setTimeout(resolve, delayInms));
	};

	public static truncateText(text: string, maxLength: number = 25): string {
		if (text.length <= maxLength) return text;
		return text.slice(0, maxLength) + '...';
	}

	/** Recursively drops null/undefined/'' so payloads stay minimal. */
	static sanitizeObject(obj: any): any {
		if (Array.isArray(obj)) {
			return obj
				.map(UtilsService.sanitizeObject)
				.filter((item) => item !== null && item !== undefined && item !== '');
		} else if (typeof obj === 'object' && obj !== null) {
			return Object.entries(obj).reduce(
				(acc, [key, value]) => {
					const sanitizedValue = UtilsService.sanitizeObject(value);
					if (sanitizedValue !== null && sanitizedValue !== undefined && sanitizedValue !== '') {
						acc[key] = sanitizedValue;
					}
					return acc;
				},
				{} as Record<string, any>
			);
		}
		return obj;
	}
}

/* eslint-enable @typescript-eslint/no-explicit-any */
