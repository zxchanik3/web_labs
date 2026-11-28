# TechSkill — Online IT Courses Catalog

Interactive multi-page web application built with **Vite**, **SCSS (7-1 architecture + BEM)**, and **Modular Vanilla JavaScript** backed by **json-server**.

## Pages
1. **Home (`index.html`)** — Hero overview, dynamic course categories (`#/list?category=...`), and top-rated courses loaded from API.
2. **Courses Catalog (`courses.html`)** — Live debounced search, level & tech stack filters, sorting (rating, price, duration), pagination, hash routing (`#/list`), and optimistic favorite toggles.
3. **Course Details (`course-details.html`)** — Dynamic syllabus, learning outcomes, instructor metadata, student reviews, and optimistic favorites (`#/item/:id`).
4. **Enrollment (`enrollment.html`)** — Interactive checkout with `FormValidator` (`required`, `pattern`, `min`, `maxlength`), `localStorage` draft & order history persistence, and `POST` submission to `json-server`.

## JavaScript & API Architecture (`src/js/`)
- `api/http.js` — `HttpClient` class wrapping `axios` with in-memory + `localStorage` TTL caching (`60s`) for `GET` requests and automatic cache invalidation on mutations.
- `api/endpoints.js` — Centralized REST API endpoint configuration (`http://localhost:5174`).
- `services/CourseService.js` — Data enrichment (`courses` + `instructors` + `categories`), filtering, sorting, pagination, and `PATCH` favorite updates.
- `services/EnrollmentService.js` — Draft autosave, local order history, and `POST /t5_enrollments` submission.
- `core/HashRouter.js` — Dependency-free hash router (`#/list`, `#/item/:id`) with URL query synchronization.
- `core/FormValidator.js` — Reusable HTML5 & regex constraint validation engine.
- `core/store.js` & `core/utils.js` — Reactive state store, `dayjs` date formatting, XSS HTML escaping, and debounce helper.
- `components/ListView.js` & `components/Paginator.js` — Modular DOM rendering components with loading, error/retry, empty, and optimistic UI states.