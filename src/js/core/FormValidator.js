export class FormValidator {
  constructor(formElement, customMessages = {}) {
    this.form = formElement;
    this.customMessages = customMessages;
    this.fields = this.form
      ? Array.from(this.form.querySelectorAll('input, select, textarea'))
      : [];
  }

  bindLiveValidation() {
    this.fields.forEach((field) => {
      const eventName = field.type === 'checkbox' ? 'change' : 'input';
      field.addEventListener(eventName, () => {
        this.validateField(field);
      });
      field.addEventListener('blur', () => {
        this.validateField(field);
      });
    });
  }

  getErrorMessage(field) {
    const name = field.name || field.id;
    const custom = this.customMessages[name] || {};
    const rawValue = field.type === 'checkbox' ? '' : field.value.trim();

    if (field.required) {
      if (field.type === 'checkbox' && !field.checked) {
        return custom.required || 'Please accept the required terms to continue.';
      }
      if (field.type !== 'checkbox' && rawValue === '') {
        return custom.required || 'This field is required.';
      }
    }

    if (rawValue === '') {
      return '';
    }

    if (field.minLength > 0 && rawValue.length < field.minLength) {
      return custom.minlength || `Minimum length is ${field.minLength} characters.`;
    }

    if (field.maxLength > 0 && rawValue.length > field.maxLength) {
      return custom.maxlength || `Maximum length is ${field.maxLength} characters.`;
    }

    if (field.type === 'number') {
      const numericValue = Number(rawValue);
      if (Number.isNaN(numericValue)) {
        return custom.number || 'Please enter a valid number.';
      }
      if (field.min !== '' && numericValue < Number(field.min)) {
        return custom.min || `Value must be at least ${field.min}.`;
      }
      if (field.max !== '' && numericValue > Number(field.max)) {
        return custom.max || `Value must not exceed ${field.max}.`;
      }
    }

    const patternAttr = field.getAttribute('pattern');
    if (patternAttr) {
      const regex = new RegExp(patternAttr);
      if (!regex.test(rawValue)) {
        return custom.pattern || 'Please match the requested format.';
      }
    }

    if (field.type === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!emailRegex.test(rawValue)) {
        return custom.email || 'Please enter a valid email address.';
      }
    }

    return '';
  }

  renderFieldState(field, errorMessage) {
    const name = field.name || field.id;
    const errorEl = this.form
      ? this.form.querySelector(`[data-error-for="${name}"]`)
      : null;

    if (errorMessage) {
      field.classList.add('is-invalid');
      field.setAttribute('aria-invalid', 'true');
      if (errorEl) {
        errorEl.textContent = errorMessage;
      }
    } else {
      field.classList.remove('is-invalid');
      field.removeAttribute('aria-invalid');
      if (errorEl) {
        errorEl.textContent = '';
      }
    }
  }

  validateField(field) {
    const message = this.getErrorMessage(field);
    this.renderFieldState(field, message);
    return message === '';
  }

  validateAll() {
    let isValid = true;
    let firstInvalidField = null;

    this.fields.forEach((field) => {
      const fieldValid = this.validateField(field);
      if (!fieldValid) {
        isValid = false;
        if (!firstInvalidField) {
          firstInvalidField = field;
        }
      }
    });

    if (firstInvalidField && typeof firstInvalidField.focus === 'function') {
      firstInvalidField.focus();
    }

    return isValid;
  }

  clearAll() {
    this.fields.forEach((field) => {
      this.renderFieldState(field, '');
    });
  }
}