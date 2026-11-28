import { httpClient } from '../api/http.js';
import { endpoints } from '../api/endpoints.js';

const DRAFT_STORAGE_KEY = 'techskill_enrollment_draft';
const HISTORY_STORAGE_KEY = 'techskill_enrollments_history';

export class EnrollmentService {
  constructor(client = httpClient) {
    this.http = client;
  }

  saveDraft(draftData) {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftData));
    } catch {
      // Ignore storage quota errors
    }
  }

  loadDraft() {
    try {
      const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  clearDraft() {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }

  getLocalHistory() {
    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  appendLocalHistory(enrollment) {
    try {
      const current = this.getLocalHistory();
      const updated = [enrollment, ...current].slice(0, 10);
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
  }

  async submitEnrollment(payload) {
    const body = {
      ...payload,
      createdAt: new Date().toISOString()
    };

    const response = await this.http.post(endpoints.enrollments, body);
    this.appendLocalHistory(response.data);
    this.clearDraft();
    return response.data;
  }
}

export const enrollmentService = new EnrollmentService();