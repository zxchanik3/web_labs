export class Paginator {
  constructor(container, { onPageChange } = {}) {
    this.container = container;
    this.onPageChange = onPageChange;
    this.handleClick = this.handleClick.bind(this);

    if (this.container) {
      this.container.addEventListener('click', this.handleClick);
    }
  }

  handleClick(event) {
    const button = event.target.closest('button[data-page]');
    if (!button || button.disabled) {
      return;
    }

    const targetPage = Number(button.dataset.page);
    if (!Number.isNaN(targetPage) && typeof this.onPageChange === 'function') {
      this.onPageChange(targetPage);
    }
  }

  render({ page = 1, totalPages = 1, total = 0 } = {}) {
    if (!this.container) {
      return;
    }

    if (total === 0 || totalPages <= 1) {
      this.container.innerHTML = '';
      this.container.hidden = true;
      return;
    }

    this.container.hidden = false;
    const buttons = [];

    buttons.push(`
      <button
        type="button"
        class="pagination__btn"
        data-page="${page - 1}"
        ${page <= 1 ? 'disabled' : ''}
        aria-label="Previous page"
      >
        &larr; Prev
      </button>
    `);

    for (let current = 1; current <= totalPages; current += 1) {
      const isActive = current === page;
      buttons.push(`
        <button
          type="button"
          class="pagination__btn ${isActive ? 'pagination__btn--active' : ''}"
          data-page="${current}"
          ${isActive ? 'aria-current="page"' : ''}
        >
          ${current}
        </button>
      `);
    }

    buttons.push(`
      <button
        type="button"
        class="pagination__btn"
        data-page="${page + 1}"
        ${page >= totalPages ? 'disabled' : ''}
        aria-label="Next page"
      >
        Next &rarr;
      </button>
    `);

    this.container.innerHTML = `
      <div class="pagination__controls" role="navigation" aria-label="Courses pagination">
        ${buttons.join('')}
      </div>
    `;
  }
}