import { BehaviorSubject, Observable } from 'rxjs';

const hasBrowserStorage =
	typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const LocalStorageService = {
	set: (key: string, value: string): void => {
		if (!hasBrowserStorage) return;
		window.localStorage.setItem(key, value);
	},
	get: (key: string): string | null => {
		if (!hasBrowserStorage) return null;
		return window.localStorage.getItem(key);
	},
	delete: (key: string): void => {
		if (!hasBrowserStorage) return;
		window.localStorage.removeItem(key);
	},
	clearAll: (): void => {
		if (!hasBrowserStorage) return;
		window.localStorage.clear();
	}
};

export const CacheStore = {
	get: (key: string) => {
		try {
			return JSON.parse(LocalStorageService.get(key) as string);
		} catch {
			return {};
		}
	},
	set: (key: string, value: unknown) => {
		return LocalStorageService.set(key, JSON.stringify(value));
	},
	remove: (key: string) => {
		return LocalStorageService.delete(key);
	}
};

/**
 * Global persistent state container. Pass a `cacheKey` to mirror every write
 * into localStorage; leave it empty for in-memory-only state.
 */
export class BaseStore<T> {
	private obs$!: BehaviorSubject<T>;
	private cacheKey: string | undefined;
	private initialValueSnapShot: T;

	constructor(initialValue: T, cacheKey: string = '') {
		this.cacheKey = cacheKey;
		if (initialValue === null) {
			this.obs$ = new BehaviorSubject<T>(CacheStore.get(cacheKey));
		} else {
			this.obs$ = new BehaviorSubject<T>(initialValue);
		}
		this.initialValueSnapShot = initialValue;
	}

	getValue = (): T => this.obs$.value;

	get get(): Observable<T> {
		return this.obs$.asObservable();
	}

	getCacheStore = (): T =>
		hasBrowserStorage && this.cacheKey ? CacheStore.get(this.cacheKey) : this.initialValueSnapShot;

	set = (payload: T) => {
		if (this.cacheKey) CacheStore.set(this.cacheKey, payload);
		this.obs$.next(payload);
	};

	update = (callBack: (pv: T) => T) => {
		const updatedValues = callBack(this.getValue());
		if (this.cacheKey) CacheStore.set(this.cacheKey, updatedValues);
		this.obs$.next(updatedValues);
	};

	patch = (payload: Partial<T>) => {
		const mergedValues = { ...this.obs$.value, ...payload };
		if (this.cacheKey) CacheStore.set(this.cacheKey, mergedValues);
		this.obs$.next(mergedValues);
	};

	reset = () => {
		if (this.cacheKey) CacheStore.remove(this.cacheKey);
		this.obs$.next(this.initialValueSnapShot);
	};

	clear = () => {
		this.obs$.next(this.initialValueSnapShot);
		if (this.cacheKey) CacheStore.remove(this.cacheKey);
	};
}
