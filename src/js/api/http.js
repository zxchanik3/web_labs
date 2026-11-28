import axios from 'axios';
import { API_BASE_URL } from './endpoints.js';

const CACHE_PREFIX = 'techskill_cache_';
const DEFAULT_TTL_MS = 60 * 1000;

export class HttpClient {
  constructor(baseURL = API_BASE_URL, ttlMs = DEFAULT_TTL_MS) {
    this.ttlMs = ttlMs;
    this.memoryCache = new Map();
    this.client = axios.create({
      baseURL,
      timeout: 8000,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  buildCacheKey(url, params = {}) {
    const sortedParams = Object.keys(params)
      .sort()
      .reduce((acc, key) => {
        if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
          acc[key] = params[key];
        }
        return acc;
      }, {});
    return `${CACHE_PREFIX}${url}?${JSON.stringify(sortedParams)}`;
  }

  readCache(key) {
    const now = Date.now();

    if (this.memoryCache.has(key)) {
      const entry = this.memoryCache.get(key);
      if (now - entry.timestamp < this.ttlMs) {
        return entry.payload;
      }
      this.memoryCache.delete(key);
    }

    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      if (now - parsed.timestamp < this.ttlMs) {
        this.memoryCache.set(key, parsed);
        return parsed.payload;
      }
      window.localStorage.removeItem(key);
    } catch {
      return null;
    }

    return null;
  }

  writeCache(key, payload) {
    const entry = {
      timestamp: Date.now(),
      payload
    };
    this.memoryCache.set(key, entry);

    try {
      window.localStorage.setItem(key, JSON.stringify(entry));
    } catch {
      // Ignore storage quota errors
    }
  }

  clearCache() {
    this.memoryCache.clear();
    try {
      const keysToRemove = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(CACHE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => {
        window.localStorage.removeItem(key);
      });
    } catch {
      // Ignore storage access errors
    }
  }

  async get(url, { params = {}, useCache = true } = {}) {
    const cacheKey = this.buildCacheKey(url, params);

    if (useCache) {
      const cached = this.readCache(cacheKey);
      if (cached) {
        return {
          data: cached.data,
          headers: cached.headers,
          fromCache: true
        };
      }
    }

    const response = await this.client.get(url, { params });
    const payload = {
      data: response.data,
      headers: response.headers
    };

    if (useCache) {
      this.writeCache(cacheKey, payload);
    }

    return {
      data: response.data,
      headers: response.headers,
      fromCache: false
    };
  }

  async post(url, body) {
    const response = await this.client.post(url, body);
    this.clearCache();
    return response;
  }

  async patch(url, body) {
    const response = await this.client.patch(url, body);
    this.clearCache();
    return response;
  }

  async delete(url) {
    const response = await this.client.delete(url);
    this.clearCache();
    return response;
  }
}

export const httpClient = new HttpClient();
export const api = httpClient;