import { escapeHtml, formatDate } from '../core/utils.js';

export class ListView {
  constructor(container, { onToggleLike, onRetry } = {}) {
    this.container = container;
    this.onToggleLike = onToggleLike;
    this.onRetry = onRetry;
    this.handleClick = this.handleClick.bind(this);

    if (this.container) {
      this.container.addEventListener('click', this.handleClick);
    }
  }

  handleClick(event) {
    const retryBtn = event.target.closest('[data-action="retry"]');
    if (retryBtn) {
      if (typeof this.onRetry === 'function') {
        this.onRetry();
      }
      return;
    }

    const likeBtn = event.target.closest('[data-action="toggle-like"]');
    if (likeBtn) {
      event.preventDefault();
      const courseId = Number(likeBtn.dataset.id);
      if (!Number.isNaN(courseId) && typeof this.onToggleLike === 'function') {
        this.onToggleLike(courseId);
      }
    }
  }

  renderLoading() {
    if (!this.container) {
      return;
    }

    this.container.setAttribute('aria-busy', 'true');
    this.container.innerHTML = `
      <div class="catalog-state catalog-state--loading" role="status" aria-live="polite">
        <div class="catalog-state__spinner" aria-hidden="true"></div>
        <p class="catalog-state__title">Loading courses...</p>
        <p class="catalog-state__text">Fetching latest catalog data from API.</p>
      </div>
    `;
  }

  renderError(message = 'Failed to load courses.') {
    if (!this.container) {
      return;
    }

    this.container.removeAttribute('aria-busy');
    this.container.innerHTML = `
      <div class="catalog-state catalog-state--error" role="alert">
        <p class="catalog-state__title">Unable to load catalog</p>
        <p class="catalog-state__text">${escapeHtml(message)}</p>
        <button type="button" class="btn btn--primary" data-action="retry">
          Retry Request
        </button>
      </div>
    `;
  }

  renderEmpty() {
    if (!this.container) {
      return;
    }

    this.container.removeAttribute('aria-busy');
    this.container.innerHTML = `
      <div class="catalog-state catalog-state--empty" role="status">
        <p class="catalog-state__title">No courses found</p>
        <p class="catalog-state__text">Try adjusting your search query or clearing active filters.</p>
      </div>
    `;
  }

  createCardMarkup(course) {
    const title = escapeHtml(course.title);
    const track = escapeHtml(course.track || course.categoryName);
    const level = escapeHtml(course.level);
    const instructor = escapeHtml(course.instructorName);
    const description = escapeHtml(course.description);
    const stackTags = Array.isArray(course.stack)
      ? course.stack.map((tag) => `<span class="badge">${escapeHtml(tag)}</span>`).join('')
      : '';
    const formattedDate = formatDate(course.createdAt);
    const isLiked = Boolean(course.liked);
    const likesCount = Number(course.likes) || 0;

    return `
      <article class="course-card" data-course-id="${course.id}" itemscope itemtype="https://schema.org/Course">
        <picture class="course-card__media">
          <source srcset="${escapeHtml(course.imageWebp)}" type="image/webp">
          <img
            src="${escapeHtml(course.imagePng)}"
            alt="${title}"
            class="course-card__img"
            itemprop="image"
            loading="lazy"
          >
        </picture>

        <div class="course-card__body">
          <div class="course-card__top-row">
            <span class="course-card__tag">${track} &bull; ${level}</span>
            <button
              type="button"
              class="course-card__like-btn ${isLiked ? 'course-card__like-btn--active' : ''}"
              data-action="toggle-like"
              data-id="${course.id}"
              aria-pressed="${isLiked}"
              aria-label="${isLiked ? 'Remove from favorites' : 'Add to favorites'}"
              title="Toggle favorite (Optimistic UI)"
            >
              <span class="course-card__like-icon" aria-hidden="true">${isLiked ? '&#9829;' : '&#9825;'}</span>
              <span class="course-card__like-count">${likesCount}</span>
            </button>
          </div>

          <h3 class="course-card__title" itemprop="name">${title}</h3>
          <p class="course-card__description">${description}</p>

          <div class="course-card__meta-row">
            <span>&#9733; ${Number(course.rating).toFixed(1)}</span>
            <span>&bull; ${Number(course.durationHours)}h</span>
            ${formattedDate ? `<span>&bull; ${escapeHtml(formattedDate)}</span>` : ''}
          </div>

          ${stackTags ? `<div class="course-card__tags">${stackTags}</div>` : ''}

          <p class="course-card__instructor" itemprop="provider" itemscope itemtype="https://schema.org/Person">
            Instructor: <span itemprop="name">${instructor}</span>
          </p>

          <div class="course-card__footer">
            <span class="course-card__price" itemprop="offers" itemscope itemtype="https://schema.org/Offer">
              <meta itemprop="price" content="${Number(course.price)}">
              <meta itemprop="priceCurrency" content="USD">
              $${Number(course.price)}
            </span>
            <a href="course-details.html#/item/${course.id}" class="course-card__button">
              View Course
            </a>
          </div>
        </div>
      </article>
    `;
  }

  updateLikeButton(courseId, { liked, likes, rollbackError = false } = {}) {
    if (!this.container) {
      return;
    }

    const button = this.container.querySelector(
      `[data-action="toggle-like"][data-id="${courseId}"]`
    );
    if (!button) {
      return;
    }

    button.classList.toggle('course-card__like-btn--active', Boolean(liked));
    button.setAttribute('aria-pressed', String(Boolean(liked)));
    button.setAttribute(
      'aria-label',
      liked ? 'Remove from favorites' : 'Add to favorites'
    );

    const iconEl = button.querySelector('.course-card__like-icon');
    const countEl = button.querySelector('.course-card__like-count');

    if (iconEl) {
      iconEl.innerHTML = liked ? '&#9829;' : '&#9825;';
    }
    if (countEl) {
      countEl.textContent = String(likes);
    }

    if (rollbackError) {
      button.classList.add('course-card__like-btn--error');
      window.setTimeout(() => {
        button.classList.remove('course-card__like-btn--error');
      }, 1500);
    }
  }

  render(items = []) {
    if (!this.container) {
      return;
    }

    this.container.removeAttribute('aria-busy');

    if (!Array.isArray(items) || items.length === 0) {
      this.renderEmpty();
      return;
    }

    this.container.innerHTML = items.map((item) => this.createCardMarkup(item)).join('');
  }
}