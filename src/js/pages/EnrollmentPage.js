import { FormValidator } from '../core/FormValidator.js';
import { escapeHtml, formatDate } from '../core/utils.js';
import { courseService } from '../services/CourseService.js';
import { enrollmentService } from '../services/EnrollmentService.js';

export class EnrollmentPage {
  constructor() {
    this.form = document.getElementById('enrollment-form');
    this.submitBtn = document.getElementById('enrollment-submit');
    this.statusEl = document.getElementById('enrollment-status');
    this.historyEl = document.getElementById('enrollment-history');

    this.courseNameEl = document.getElementById('summary-course-name');
    this.courseMetaEl = document.getElementById('summary-course-meta');
    this.basePriceEl = document.getElementById('summary-base-price');
    this.seatsCountEl = document.getElementById('summary-seats-count');
    this.totalPriceEl = document.getElementById('summary-total-price');
    this.imgWebpEl = document.getElementById('summary-img-webp');
    this.imgPngEl = document.getElementById('summary-img-png');

    this.selectedCourse = {
      id: 1,
      title: 'Frontend Web Development',
      price: 49,
      durationHours: 42
    };

    this.validator = new FormValidator(this.form, {
      fullName: {
        required: 'Full name is required.',
        minlength: 'Enter at least 2 characters.',
        pattern: 'Use Latin letters, spaces, apostrophes, or hyphens only.'
      },
      email: {
        required: 'Email address is required.',
        pattern: 'Enter a valid email (e.g. alex@example.com).'
      },
      seats: {
        required: 'Specify number of licenses.',
        min: 'Minimum 1 license is required.',
        max: 'Maximum 10 licenses per order.'
      },
      cardNumber: {
        required: 'Card number is required.',
        pattern: 'Enter a valid 16-digit card number.'
      },
      expiry: {
        required: 'Expiration date is required.',
        pattern: 'Use MM/YY format (e.g. 08/28).'
      },
      cvc: {
        required: 'Security code is required.',
        pattern: 'Enter 3 or 4 digits.'
      },
      terms: {
        required: 'You must agree to the Terms of Service.'
      }
    });
  }

  async init() {
    if (!this.form) {
      return;
    }

    this.restoreDraft();
    this.renderHistory();
    this.validator.bindLiveValidation();
    this.bindEvents();

    await this.loadSelectedCourse();
    this.recalculateTotal();
  }

  resolveCourseId() {
    const params = new URLSearchParams(window.location.search);
    const id = Number(params.get('courseId'));
    return !Number.isNaN(id) && id > 0 ? id : 1;
  }

  async loadSelectedCourse() {
    const courseId = this.resolveCourseId();
    try {
      const course = await courseService.getCourseById(courseId);
      this.selectedCourse = course;
      this.updateSummaryUI(course);
    } catch {
      // Keep default summary if API is offline
    }
  }

  updateSummaryUI(course) {
    if (this.courseNameEl) {
      this.courseNameEl.textContent = course.title;
    }
    if (this.courseMetaEl) {
      this.courseMetaEl.textContent = `Lifetime Access • ${course.durationHours} Hours`;
    }
    if (this.basePriceEl) {
      this.basePriceEl.textContent = `$${Number(course.price).toFixed(2)}`;
    }
    if (this.imgWebpEl && course.imageWebp) {
      this.imgWebpEl.srcset = course.imageWebp;
    }
    if (this.imgPngEl && course.imagePng) {
      this.imgPngEl.src = course.imagePng;
      this.imgPngEl.alt = `${course.title} thumbnail`;
    }
  }

  getSeatsValue() {
    const seatsInput = this.form.elements.seats;
    const raw = seatsInput ? Number(seatsInput.value) : 1;
    if (Number.isNaN(raw) || raw < 1) {
      return 1;
    }
    return Math.min(10, Math.floor(raw));
  }

  recalculateTotal() {
    const seats = this.getSeatsValue();
    const unitPrice = Number(this.selectedCourse.price) || 49;
    const total = unitPrice * seats;

    if (this.seatsCountEl) {
      this.seatsCountEl.textContent = `${seats}x`;
    }
    if (this.totalPriceEl) {
      this.totalPriceEl.textContent = `$${total}`;
    }

    return total;
  }

  restoreDraft() {
    const draft = enrollmentService.loadDraft();
    if (!draft) {
      return;
    }

    if (draft.fullName && this.form.elements.fullName) {
      this.form.elements.fullName.value = draft.fullName;
    }
    if (draft.email && this.form.elements.email) {
      this.form.elements.email.value = draft.email;
    }
    if (draft.seats && this.form.elements.seats) {
      this.form.elements.seats.value = String(draft.seats);
    }
    if (draft.cardNumber && this.form.elements.cardNumber) {
      this.form.elements.cardNumber.value = draft.cardNumber;
    }
    if (draft.expiry && this.form.elements.expiry) {
      this.form.elements.expiry.value = draft.expiry;
    }
  }

  saveCurrentDraft() {
    const draft = {
      fullName: this.form.elements.fullName ? this.form.elements.fullName.value.trim() : '',
      email: this.form.elements.email ? this.form.elements.email.value.trim() : '',
      seats: this.getSeatsValue(),
      cardNumber: this.form.elements.cardNumber ? this.form.elements.cardNumber.value.trim() : '',
      expiry: this.form.elements.expiry ? this.form.elements.expiry.value.trim() : ''
    };
    enrollmentService.saveDraft(draft);
  }

  bindEvents() {
    const cardInput = this.form.elements.cardNumber;
    if (cardInput) {
      cardInput.addEventListener('input', () => {
        const digits = cardInput.value.replace(/\D/g, '').slice(0, 16);
        const groups = digits.match(/.{1,4}/g);
        cardInput.value = groups ? groups.join(' ') : '';
      });
    }

    const expiryInput = this.form.elements.expiry;
    if (expiryInput) {
      expiryInput.addEventListener('input', () => {
        const digits = expiryInput.value.replace(/\D/g, '').slice(0, 4);
        if (digits.length >= 3) {
          expiryInput.value = `${digits.slice(0, 2)}/${digits.slice(2)}`;
        } else {
          expiryInput.value = digits;
        }
      });
    }

    const seatsInput = this.form.elements.seats;
    if (seatsInput) {
      seatsInput.addEventListener('input', () => {
        this.recalculateTotal();
      });
    }

    this.form.addEventListener('input', () => {
      this.saveCurrentDraft();
    });

    this.form.addEventListener('submit', async (event) => {
      event.preventDefault();
      await this.handleSubmit();
    });
  }

  showStatus(message, isError = false) {
    if (!this.statusEl) {
      return;
    }

    this.statusEl.textContent = message;
    this.statusEl.classList.toggle('enrollment-status--error', isError);
    this.statusEl.classList.toggle('enrollment-status--success', !isError);
    this.statusEl.hidden = false;
  }

  renderHistory() {
    if (!this.historyEl) {
      return;
    }

    const history = enrollmentService.getLocalHistory();
    if (!Array.isArray(history) || history.length === 0) {
      this.historyEl.hidden = true;
      return;
    }

    this.historyEl.hidden = false;
    const rows = history
      .slice(0, 3)
      .map(
        (item) => `
        <li class="enrollment-history__item">
          <span><strong>${escapeHtml(item.courseTitle || 'Course')}</strong> (${Number(item.seats) || 1}x) &mdash; $${Number(item.total) || 0}</span>
          <span class="text-mono">${escapeHtml(formatDate(item.createdAt, 'MMM D, YYYY HH:mm'))}</span>
        </li>
      `
      )
      .join('');

    this.historyEl.innerHTML = `
      <h3 class="enrollment-history__title">Recent Enrollments (Saved Locally)</h3>
      <ul class="enrollment-history__list">${rows}</ul>
    `;
  }

  async handleSubmit() {
    if (!this.validator.validateAll()) {
      this.showStatus('Please fix the highlighted validation errors before submitting.', true);
      return;
    }

    const seats = this.getSeatsValue();
    const total = this.recalculateTotal();
    const payload = {
      courseId: this.selectedCourse.id,
      courseTitle: this.selectedCourse.title,
      fullName: this.form.elements.fullName.value.trim(),
      email: this.form.elements.email.value.trim(),
      seats,
      total
    };

    if (this.submitBtn) {
      this.submitBtn.disabled = true;
      this.submitBtn.textContent = 'Processing Order...';
    }

    try {
      const created = await enrollmentService.submitEnrollment(payload);
      this.form.reset();
      if (this.form.elements.seats) {
        this.form.elements.seats.value = '1';
      }
      this.validator.clearAll();
      this.recalculateTotal();
      this.renderHistory();
      this.showStatus(
        `Enrollment #${created.id} confirmed for "${payload.courseTitle}" ($${payload.total}). Saved to API & localStorage.`,
        false
      );
    } catch (err) {
      this.showStatus(
        `API Error: ${err?.message || 'Could not reach json-server on port 5174.'}`,
        true
      );
    } finally {
      if (this.submitBtn) {
        this.submitBtn.disabled = false;
        this.submitBtn.innerHTML = 'Confirm Order &rarr;';
      }
    }
  }
}