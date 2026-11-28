import '../styles/main.scss';
import { HomePage } from './pages/HomePage.js';
import { CoursesPage } from './pages/CoursesPage.js';
import { CourseDetailsPage } from './pages/CourseDetailsPage.js';
import { EnrollmentPage } from './pages/EnrollmentPage.js';

function highlightActiveNav() {
  const currentFile = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.header__link').forEach((link) => {
    const href = link.getAttribute('href') || '';
    const isMatch =
      href === currentFile ||
      (currentFile === '' && href === 'index.html');
    link.classList.toggle('header__link--active', isMatch);
  });
}

function bootstrap() {
  highlightActiveNav();

  if (document.getElementById('catalog-grid')) {
    const coursesPage = new CoursesPage();
    coursesPage.init();
    return;
  }

  if (document.querySelector('.course-details__container')) {
    const detailsPage = new CourseDetailsPage();
    detailsPage.init();
    return;
  }

  if (document.getElementById('enrollment-form')) {
    const enrollmentPage = new EnrollmentPage();
    enrollmentPage.init();
    return;
  }

  if (document.querySelector('.popular__grid') || document.querySelector('.categories__grid')) {
    const homePage = new HomePage();
    homePage.init();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}