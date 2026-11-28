import { escapeHtml } from '../core/utils.js';
import { courseService } from '../services/CourseService.js';

export class HomePage {
  constructor() {
    this.popularGrid = document.querySelector('.popular__grid');
    this.categoriesGrid = document.querySelector('.categories__grid');
  }

  async init() {
    if (!this.popularGrid && !this.categoriesGrid) {
      return;
    }

    try {
      const [popularCourses, categories] = await Promise.all([
        courseService.getPopularCourses(3),
        courseService.getCategoriesWithStats()
      ]);

      if (this.categoriesGrid && categories.length > 0) {
        this.renderCategories(categories);
      }

      if (this.popularGrid && popularCourses.length > 0) {
        this.renderPopularCourses(popularCourses);
      }
    } catch {
      // Keep static fallback markup if local API server is offline
    }
  }

  renderCategories(categories) {
    const icons = {
      'web-dev': '<polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline>',
      'data-science': '<rect x="3" y="3" width="18" height="18" rx="2"></rect><line x1="8" y1="16" x2="8" y2="11"></line><line x1="12" y1="16" x2="12" y2="8"></line><line x1="16" y1="16" x2="16" y2="13"></line>',
      devops: '<rect x="2" y="4" width="20" height="16" rx="2"></rect><polyline points="7 10 10 13 7 16"></polyline><line x1="12" y1="16" x2="17" y2="16"></line>',
      mobile: '<rect x="6" y="2" width="12" height="20" rx="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line>'
    };

    this.categoriesGrid.innerHTML = categories
      .map(
        (cat) => `
        <a href="courses.html#/list?category=${encodeURIComponent(cat.slug)}" class="category-card">
          <div class="category-card__icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              ${icons[cat.slug] || icons['web-dev']}
            </svg>
          </div>
          <h3 class="category-card__title">${escapeHtml(cat.name)}</h3>
          <p class="category-card__description">${escapeHtml(cat.description)}</p>
        </a>
      `
      )
      .join('');
  }

  renderPopularCourses(courses) {
    this.popularGrid.innerHTML = courses
      .map(
        (course) => `
        <article class="course-card" itemscope itemtype="https://schema.org/Course">
          <picture class="course-card__media">
            <source srcset="${escapeHtml(course.imageWebp)}" type="image/webp">
            <img src="${escapeHtml(course.imagePng)}" alt="${escapeHtml(course.title)}" class="course-card__img" itemprop="image" loading="lazy">
          </picture>
          <div class="course-card__body">
            <span class="course-card__tag">${escapeHtml(String(course.level).toUpperCase())}</span>
            <h3 class="course-card__title" itemprop="name">${escapeHtml(course.title)}</h3>
            <p class="course-card__instructor" itemprop="provider" itemscope itemtype="https://schema.org/Person">
              Instructor: <span itemprop="name">${escapeHtml(course.instructorName)}</span>
            </p>
            <div class="course-card__footer">
              <span class="course-card__price" itemprop="offers" itemscope itemtype="https://schema.org/Offer">
                <meta itemprop="price" content="${Number(course.price)}">
                <meta itemprop="priceCurrency" content="USD">
                $${Number(course.price)}
              </span>
              <a href="course-details.html#/item/${course.id}" class="course-card__button course-card__button--subtle">
                View Course
              </a>
            </div>
          </div>
        </article>
      `
      )
      .join('');
  }
}