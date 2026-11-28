import { HashRouter } from '../core/HashRouter.js';
import { escapeHtml, formatDate } from '../core/utils.js';
import { courseService } from '../services/CourseService.js';

export class CourseDetailsPage {
  constructor() {
    this.container = document.querySelector('.course-details__container');
    this.router = new HashRouter('/item/1');
    this.currentCourse = null;
  }

  init() {
    if (!this.container) {
      return;
    }

    this.loadCourseFromUrl();
    this.router.subscribe(() => {
      this.loadCourseFromUrl();
    });
  }

  resolveCourseId() {
    const route = this.router.parseHash();
    if (route.path.startsWith('/item/')) {
      const hashId = Number(route.path.replace('/item/', ''));
      if (!Number.isNaN(hashId) && hashId > 0) {
        return hashId;
      }
    }

    const searchParams = new URLSearchParams(window.location.search);
    const queryId = Number(searchParams.get('id'));
    if (!Number.isNaN(queryId) && queryId > 0) {
      return queryId;
    }

    return 1;
  }

  renderLoading() {
    this.container.innerHTML = `
      <div class="catalog-state catalog-state--loading" role="status" aria-live="polite">
        <div class="catalog-state__spinner" aria-hidden="true"></div>
        <p class="catalog-state__title">Loading course syllabus...</p>
        <p class="catalog-state__text">Fetching curriculum and instructor details.</p>
      </div>
    `;
  }

  renderError(message) {
    this.container.innerHTML = `
      <div class="catalog-state catalog-state--error" role="alert">
        <p class="catalog-state__title">Unable to load course details</p>
        <p class="catalog-state__text">${escapeHtml(message)}</p>
        <button type="button" class="btn btn--primary" id="details-retry-btn">
          Retry Request
        </button>
      </div>
    `;

    const retryBtn = document.getElementById('details-retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        this.loadCourseFromUrl();
      });
    }
  }

  async loadCourseFromUrl() {
    const courseId = this.resolveCourseId();
    this.renderLoading();

    try {
      const course = await courseService.getCourseById(courseId);
      this.currentCourse = course;
      document.title = `${course.title} - TechSkill`;
      this.renderCourse(course);
    } catch (err) {
      this.renderError(err?.message || 'Course not found or API server is unavailable.');
    }
  }

  renderCourse(course) {
    const title = escapeHtml(course.title);
    const track = escapeHtml(course.track);
    const levelUpper = escapeHtml(String(course.level).toUpperCase());
    const levelLabel = escapeHtml(course.level);
    const description = escapeHtml(course.description);
    const instructorName = escapeHtml(course.instructorName);
    const instructorRole = escapeHtml(course.instructorRole);
    const durationHours = Number(course.durationHours) || 40;
    const price = Number(course.price) || 49;
    const rating = Number(course.rating || 4.8).toFixed(1);
    const isLiked = Boolean(course.liked);
    const likes = Number(course.likes) || 0;

    const outcomesHtml = (course.outcomes || [])
      .map((item) => `<li class="learning-outcomes__item">${escapeHtml(item)}</li>`)
      .join('');

    const curriculumHtml = (course.curriculum || [])
      .map(
        (lesson, idx) => `
        <details class="curriculum__item" ${idx === 0 ? 'open' : ''}>
          <summary class="curriculum__summary">
            <span class="curriculum__num">${escapeHtml(lesson.number)}</span>
            <span class="curriculum__lesson-title">${escapeHtml(lesson.title)}</span>
          </summary>
          <div class="curriculum__content">
            <p>${escapeHtml(lesson.description)}</p>
          </div>
        </details>
      `
      )
      .join('');

    const reviewsHtml =
      Array.isArray(course.reviews) && course.reviews.length > 0
        ? course.reviews
            .map(
              (rev) => `
              <article class="course-review">
                <div class="course-review__header">
                  <strong>${escapeHtml(rev.author)}</strong>
                  <span>&#9733; ${Number(rev.rating).toFixed(1)} &bull; ${escapeHtml(formatDate(rev.date))}</span>
                </div>
                <p class="course-review__text">${escapeHtml(rev.text)}</p>
              </article>
            `
            )
            .join('')
        : '<p class="catalog-state__text">No student reviews yet for this track.</p>';

    this.container.innerHTML = `
      <div class="course-details__layout" itemscope itemtype="https://schema.org/Course">
        <div class="course-details__main">
          <header class="course-details__header">
            <div class="course-details__meta">
              <span class="badge">${track}</span>
              <span class="course-details__level-text">/ ${levelUpper} LEVEL</span>
              <button
                type="button"
                id="details-like-btn"
                class="course-card__like-btn ${isLiked ? 'course-card__like-btn--active' : ''}"
                aria-pressed="${isLiked}"
              >
                <span aria-hidden="true">${isLiked ? '&#9829;' : '&#9825;'}</span>
                <span id="details-like-count">${likes}</span>
              </button>
            </div>

            <h1 class="course-details__title" itemprop="name">${title}</h1>
            <p class="course-details__description" itemprop="description">${description}</p>

            <p class="course-card__instructor" itemprop="provider" itemscope itemtype="https://schema.org/Person">
              Instructor: <strong itemprop="name">${instructorName}</strong> (${instructorRole}) &bull; &#9733; ${rating}
            </p>
          </header>

          <figure class="course-details__preview">
            <picture class="course-details__picture">
              <source srcset="${escapeHtml(course.imageWebp)}" type="image/webp">
              <img src="${escapeHtml(course.imagePng)}" alt="${title}" class="course-details__img" itemprop="image">
            </picture>

            <figcaption class="course-details__preview-badges">
              <span class="course-details__pill">
                <time datetime="PT${durationHours}H">&#9201; ${durationHours} Hours Total</time>
              </span>
              <span class="course-details__pill">&#128246; ${levelLabel}</span>
            </figcaption>
          </figure>

          <section class="learning-outcomes" aria-labelledby="outcomes-heading">
            <h2 id="outcomes-heading" class="learning-outcomes__title">What you will learn</h2>
            <ul class="learning-outcomes__list">${outcomesHtml}</ul>
          </section>

          <section class="curriculum" aria-labelledby="curriculum-heading">
            <h2 id="curriculum-heading" class="curriculum__title">Curriculum Outline</h2>
            ${curriculumHtml}
          </section>

          <section class="learning-outcomes" aria-labelledby="reviews-heading">
            <h2 id="reviews-heading" class="learning-outcomes__title">Student Reviews</h2>
            ${reviewsHtml}
          </section>
        </div>

        <aside class="course-details__sidebar" aria-label="Course tuition and enrollment">
          <div class="tuition-card" itemprop="offers" itemscope itemtype="https://schema.org/Offer">
            <meta itemprop="price" content="${price}">
            <meta itemprop="priceCurrency" content="USD">

            <div class="tuition-card__header">
              <span class="tuition-card__label">TUITION</span>
              <div class="tuition-card__price-wrap">
                <span class="tuition-card__amount">$${price}</span>
                <span class="tuition-card__currency">USD</span>
              </div>
            </div>

            <ul class="tuition-card__list">
              <li class="tuition-card__item">Full lifetime access</li>
              <li class="tuition-card__item">Certificate of completion</li>
              <li class="tuition-card__item">Downloadable resources</li>
            </ul>

            <a href="enrollment.html?courseId=${course.id}" class="tuition-card__button">
              Enroll Now
            </a>

            <p class="tuition-card__guarantee">30-Day Money-Back Guarantee</p>
          </div>
        </aside>
      </div>
    `;

    const likeBtn = document.getElementById('details-like-btn');
    if (likeBtn) {
      likeBtn.addEventListener('click', () => this.handleOptimisticLike());
    }
  }

  async handleOptimisticLike() {
    if (!this.currentCourse) {
      return;
    }

    const prevLiked = Boolean(this.currentCourse.liked);
    const prevLikes = Number(this.currentCourse.likes) || 0;
    const nextLiked = !prevLiked;
    const nextLikes = Math.max(0, prevLikes + (nextLiked ? 1 : -1));

    this.currentCourse = {
      ...this.currentCourse,
      liked: nextLiked,
      likes: nextLikes
    };
    this.syncLikeButton(nextLiked, nextLikes, false);

    try {
      await courseService.toggleLike(this.currentCourse.id, nextLiked, nextLikes);
    } catch {
      this.currentCourse = {
        ...this.currentCourse,
        liked: prevLiked,
        likes: prevLikes
      };
      this.syncLikeButton(prevLiked, prevLikes, true);
    }
  }

  syncLikeButton(liked, likes, isError) {
    const likeBtn = document.getElementById('details-like-btn');
    if (!likeBtn) {
      return;
    }

    likeBtn.classList.toggle('course-card__like-btn--active', liked);
    likeBtn.setAttribute('aria-pressed', String(liked));
    likeBtn.innerHTML = `
      <span aria-hidden="true">${liked ? '&#9829;' : '&#9825;'}</span>
      <span id="details-like-count">${likes}</span>
    `;

    if (isError) {
      likeBtn.classList.add('course-card__like-btn--error');
      window.setTimeout(() => {
        likeBtn.classList.remove('course-card__like-btn--error');
      }, 1500);
    }
  }
}