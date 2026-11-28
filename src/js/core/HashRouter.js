export class HashRouter {
  constructor(defaultRoute = '/list') {
    this.defaultRoute = defaultRoute;
    this.listeners = new Set();
    this.handleHashChange = this.handleHashChange.bind(this);
    window.addEventListener('hashchange', this.handleHashChange);
  }

  parseHash() {
    const rawHash = window.location.hash.replace(/^#/, '');
    if (!rawHash) {
      return {
        path: this.defaultRoute,
        params: {}
      };
    }

    const [pathPart, queryPart = ''] = rawHash.split('?');
    const normalizedPath = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
    const searchParams = new URLSearchParams(queryPart);
    const params = {};

    searchParams.forEach((value, key) => {
      params[key] = value;
    });

    return {
      path: normalizedPath || this.defaultRoute,
      params
    };
  }

  buildHash(path, params = {}) {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) {
          searchParams.set(key, value.join(','));
        }
      } else if (value !== undefined && value !== null && String(value).trim() !== '') {
        searchParams.set(key, String(value));
      }
    });

    const queryString = searchParams.toString();
    return queryString ? `#${normalizedPath}?${queryString}` : `#${normalizedPath}`;
  }

  navigate(path, params = {}, { replace = false } = {}) {
    const nextHash = this.buildHash(path, params);
    if (window.location.hash === nextHash) {
      return;
    }

    if (replace && window.history && typeof window.history.replaceState === 'function') {
      window.history.replaceState(null, '', nextHash);
      this.handleHashChange();
      return;
    }

    window.location.hash = nextHash;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  handleHashChange() {
    const route = this.parseHash();
    this.listeners.forEach((listener) => {
      listener(route);
    });
  }

  destroy() {
    window.removeEventListener('hashchange', this.handleHashChange);
    this.listeners.clear();
  }
}