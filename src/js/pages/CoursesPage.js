import { Store } from '../core/store.js';
import { HashRouter } from '../core/HashRouter.js';
import { debounce } from '../core/utils.js';
import { courseService } from '../services/CourseService.js';
import { ListView } from '../components/ListView.js';
import { Paginator } from '../components/Paginator.js';

const PAGE_LIMIT = 6;

export class CoursesPage {
  constructor() {
    this.gridEl = document.getElementById('catalog-grid');
    this.paginationEl = document.getElementById('catalog-pagination');
    this.searchForm = document.querySelector('.catalog__search');
    this.searchInput = document.getElementById('catalog-search-input');
    this.sortSelect = document.getElementById('catalog-sort-select');
    this.filtersForm = document.getElementById('catalog-filters-form');
    this.resultsCountEl = document.getElementById('catalog-results-count');
    this.cacheBadgeEl = document.getElementById('catalog-cache-badge');
    this.toastEl = document.getElementById('catalog-toast');

    this.router = new HashRouter('/list');
    this.store = new Store({
      items: [],
      total: 0,
      page: 1,
      totalPages: 1,
      search: '',
      levels: [],
      stack: [],
      category: '',
      sort: 'default',
      loading: false,
      error: null,
      fromCache: false
    });

    this.listView = new ListView(this.gridEl, {
      onToggleLike: (courseId) => this.handleToggleLike(courseId),
      onRetry: () => this.fetchCourses()
    });

    this.paginator = new Paginator(this.paginationEl, {
      onPageChange: (nextPage) => {
        this.updateFilters({ page: nextPage });
        if (this.gridEl) {
          this.gridEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });

    this.debouncedSearch = debounce((value) => {
      this.updateFilters({ search: value, page: 1 });
    }, 300);
  }

  init() {
    if (!this.gridEl) {
      return;
    }

    this.bindEvents();
    this.syncStateFromRoute(this.router.parseHash());

    this.router.subscribe((route) => {
      this.syncStateFromRoute(route);
    });
  }

  bindEvents() {
    if (this.searchForm) {
      this.searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const value = this.searchInput ? this.searchInput.value : '';
        this.updateFilters({ search: value, page: 1 });
      });
    }

    if (this.searchInput) {
      this.searchInput.addEventListener('input', (event) => {
        this.debouncedSearch(event.target.value);
      });
    }

    if (this.sortSelect) {
      this.sortSelect.addEventListener('change', (event) => {
        this.updateFilters({ sort: event.target.value, page: 1 });
      });
    }

    if (this.filtersForm) {
      this.filtersForm.addEventListener('change', () => {
        const levels = Array.from(
          this.filtersForm.querySelectorAll('input[name="level"]:checked')
        ).map((input) => input.value);

        const stack = Array.from(
          this.filtersForm.querySelectorAll('input[name="stack"]:checked')
        ).map((input) => input.value);

        this.updateFilters({ levels, stack, page: 1 });
      });

      this.filtersForm.addEventListener('reset', () => {
        window.setTimeout(() => {
          if (this.searchInput) {
            this.searchInput.value = '';
          }
          if (this.sortSelect) {
            this.sortSelect.value = 'default';
          }
          this.updateFilters({
            search: '',
            levels: [],
            stack: [],
            category: '',
            sort: 'default',
            page: 1
          });
        }, 0);
      });
    }
  }

  parseArrayParam(rawValue) {
    if (!rawValue) {
      return [];
    }
    return String(rawValue)
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
  }

  syncStateFromRoute(route) {
    if (route.path.startsWith('/item/')) {
      const itemId = route.path.replace('/item/', '').trim();
      if (itemId) {
        window.location.href = `course-details.html#/item/${itemId}`;
        return;
      }
    }

    const params = route.params || {};
    const search = params.q || '';
    const levels = this.parseArrayParam(params.level);
    const stack = this.parseArrayParam(params.stack);
    const category = params.category || '';
    const sort = params.sort || 'default';
    const page = Math.max(1, Number(params.page) || 1);

    this.store.set({
      search,
      levels,
      stack,
      category,
      sort,
      page
    });

    this.syncControlsFromState();
    this.fetchCourses();
  }

  syncControlsFromState() {
    const state = this.store.get();

    if (this.searchInput && this.searchInput.value !== state.search) {
      this.searchInput.value = state.search;
    }

    if (this.sortSelect) {
      this.sortSelect.value = state.sort;
    }

    if (this.filtersForm) {
      this.filtersForm.querySelectorAll('input[name="level"]').forEach((checkbox) => {
        checkbox.checked = state.levels.includes(checkbox.value.toLowerCase());
      });

      this.filtersForm.querySelectorAll('input[name="stack"]').forEach((checkbox) => {
        checkbox.checked = state.stack.includes(checkbox.value.toLowerCase());
      });
    }
  }

  updateFilters(partialFilters) {
    const current = this.store.get();
    const next = {
      ...current,
      ...partialFilters
    };

    this.store.set(next);

    const routeParams = {
      q: next.search,
      level: next.levels,
      stack: next.stack,
      category: next.category,
      sort: next.sort !== 'default' ? next.sort : '',
      page: next.page > 1 ? next.page : ''
    };

    const currentHash = window.location.hash;
    const targetHash = this.router.buildHash('/list', routeParams);

    if (currentHash === targetHash || (!currentHash && targetHash === '#/list')) {
      this.fetchCourses();
    } else {
      this.router.navigate('/list', routeParams);
    }
  }

  async fetchCourses() {
    const { search, levels, stack, category, sort, page } = this.store.get();

    this.store.set({ loading: true, error: null });
    this.listView.renderLoading();
    if (this.paginationEl) {
      this.paginationEl.hidden = true;
    }

    try {
      const result = await courseService.getCourses({
        search,
        levels,
        stack,
        category,
        sort,
        page,
        limit: PAGE_LIMIT
      });

      this.store.set({
        items: result.items,
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
        fromCache: result.fromCache,
        loading: false,
        error: null
      });

      this.listView.render(result.items);
      this.paginator.render({
        page: result.page,
        totalPages: result.totalPages,
        total: result.total
      });
      this.updateMetaUI();
    } catch (err) {
      const errorMessage = err?.message || 'Could not connect to json-server on port 5174.';
      this.store.set({
        loading: false,
        error: errorMessage
      });
      this.listView.renderError(errorMessage);
      this.updateMetaUI();
    }
  }

  updateMetaUI() {
    const { total, page, totalPages, fromCache, loading, error, category } = this.store.get();

    if (this.resultsCountEl) {
      if (loading) {
        this.resultsCountEl.textContent = 'Loading catalog...';
      } else if (error) {
        this.resultsCountEl.textContent = 'API connection error';
      } else {
        const categorySuffix = category ? ` in "${category}"` : '';
        this.resultsCountEl.textContent = `Showing ${total} course${total === 1 ? '' : 's'}${categorySuffix} (Page ${page} of ${totalPages})`;
      }
    }

    if (this.cacheBadgeEl) {
      this.cacheBadgeEl.hidden = !fromCache || loading || Boolean(error);
    }
  }

  showToast(message, isError = false) {
    if (!this.toastEl) {
      return;
    }

    this.toastEl.textContent = message;
    this.toastEl.classList.toggle('catalog__toast--error', isError);
    this.toastEl.hidden = false;

    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.hidden = true;
    }, 3000);
  }

  async handleToggleLike(courseId) {
    const state = this.store.get();
    const targetCourse = state.items.find((item) => item.id === courseId);
    if (!targetCourse) {
      return;
    }

    const previousLiked = Boolean(targetCourse.liked);
    const previousLikes = Number(targetCourse.likes) || 0;
    const optimisticLiked = !previousLiked;
    const optimisticLikes = Math.max(0, previousLikes + (optimisticLiked ? 1 : -1));

    // 1. Optimistic UI update before server response
    const optimisticItems = state.items.map((item) =>
      item.id === courseId
        ? { ...item, liked: optimisticLiked, likes: optimisticLikes }
        : item
    );
    this.store.set({ items: optimisticItems });
    this.listView.updateLikeButton(courseId, {
      liked: optimisticLiked,
      likes: optimisticLikes
    });

    // 2. Sync with json-server and rollback on failure
    try {
      await courseService.toggleLike(courseId, optimisticLiked, optimisticLikes);
      this.showToast(
        optimisticLiked ? 'Added to favorites.' : 'Removed from favorites.',
        false
      );
    } catch {
      const rolledBackItems = this.store.get().items.map((item) =>
        item.id === courseId
          ? { ...item, liked: previousLiked, likes: previousLikes }
          : item
      );
      this.store.set({ items: rolledBackItems });
      this.listView.updateLikeButton(courseId, {
        liked: previousLiked,
        likes: previousLikes,
        rollbackError: true
      });
      this.showToast('Network error: favorite action rolled back.', true);
    }
  }
}