import { httpClient } from '../api/http.js';
import { endpoints } from '../api/endpoints.js';

export class CourseService {
  constructor(client = httpClient) {
    this.http = client;
  }

  async getLookups() {
    const [instructorsRes, categoriesRes] = await Promise.all([
      this.http.get(endpoints.instructors),
      this.http.get(endpoints.categories)
    ]);

    const instructorsMap = new Map(
      instructorsRes.data.map((instructor) => [instructor.id, instructor])
    );
    const categoriesMap = new Map(
      categoriesRes.data.map((category) => [category.id, category])
    );

    return {
      instructors: instructorsRes.data,
      categories: categoriesRes.data,
      instructorsMap,
      categoriesMap
    };
  }

  enrichCourse(course, instructorsMap, categoriesMap) {
    const instructor = instructorsMap.get(course.instructorId);
    const category = categoriesMap.get(course.categoryId);

    return {
      ...course,
      instructorName: instructor ? instructor.name : 'TechSkill Faculty',
      instructorRole: instructor ? instructor.role : 'Senior Engineer',
      categoryName: category ? category.name : 'Engineering',
      categorySlug: category ? category.slug : 'all'
    };
  }

  parseSort(sortValue) {
    switch (sortValue) {
      case 'price-asc':
        return { field: 'price', order: 'asc' };
      case 'price-desc':
        return { field: 'price', order: 'desc' };
      case 'rating-desc':
        return { field: 'rating', order: 'desc' };
      case 'duration-desc':
        return { field: 'durationHours', order: 'desc' };
      default:
        return { field: 'id', order: 'asc' };
    }
  }

  async getCourses({
    search = '',
    levels = [],
    stack = [],
    category = '',
    sort = 'default',
    page = 1,
    limit = 6
  } = {}) {
    const { field, order } = this.parseSort(sort);
    const params = {
      _sort: field,
      _order: order
    };

    const trimmedSearch = search.trim();
    if (trimmedSearch) {
      params.q = trimmedSearch;
    }

    const [coursesRes, lookups] = await Promise.all([
      this.http.get(endpoints.courses, { params }),
      this.getLookups()
    ]);

    let items = coursesRes.data.map((course) =>
      this.enrichCourse(course, lookups.instructorsMap, lookups.categoriesMap)
    );

    if (category) {
      const normalizedCategory = category.toLowerCase();
      items = items.filter(
        (course) =>
          course.categorySlug.toLowerCase() === normalizedCategory ||
          course.categoryName.toLowerCase() === normalizedCategory
      );
    }

    if (Array.isArray(levels) && levels.length > 0) {
      const allowedLevels = levels.map((lvl) => lvl.toLowerCase());
      items = items.filter((course) =>
        allowedLevels.includes(String(course.level).toLowerCase())
      );
    }

    if (Array.isArray(stack) && stack.length > 0) {
      const allowedStack = stack.map((tag) => tag.toLowerCase());
      items = items.filter((course) =>
        Array.isArray(course.stack) &&
        course.stack.some((tag) => allowedStack.includes(String(tag).toLowerCase()))
      );
    }

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const startIndex = (safePage - 1) * limit;
    const paginatedItems = items.slice(startIndex, startIndex + limit);

    return {
      items: paginatedItems,
      total,
      page: safePage,
      limit,
      totalPages,
      fromCache: coursesRes.fromCache
    };
  }

  async getCourseById(id) {
    const numericId = Number(id) || 1;
    const [courseRes, reviewsRes, lookups] = await Promise.all([
      this.http.get(`${endpoints.courses}/${numericId}`),
      this.http.get(endpoints.reviews, { params: { courseId: numericId } }),
      this.getLookups()
    ]);

    const enriched = this.enrichCourse(
      courseRes.data,
      lookups.instructorsMap,
      lookups.categoriesMap
    );

    return {
      ...enriched,
      reviews: reviewsRes.data,
      fromCache: courseRes.fromCache
    };
  }

  async getCategoriesWithStats() {
    const [coursesRes, categoriesRes] = await Promise.all([
      this.http.get(endpoints.courses),
      this.http.get(endpoints.categories)
    ]);

    return categoriesRes.data.map((cat) => ({
      ...cat,
      coursesCount: coursesRes.data.filter((c) => c.categoryId === cat.id).length
    }));
  }

  async getPopularCourses(limit = 3) {
    const result = await this.getCourses({
      sort: 'rating-desc',
      page: 1,
      limit
    });
    return result.items;
  }

  async toggleLike(courseId, liked, likes) {
    const response = await this.http.patch(`${endpoints.courses}/${courseId}`, {
      liked,
      likes
    });
    return response.data;
  }
}

export const courseService = new CourseService();