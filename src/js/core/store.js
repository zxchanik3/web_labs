export class Store {
  constructor(initialState = {}) {
    this.state = { ...initialState };
    this.listeners = new Set();
  }

  get() {
    return { ...this.state };
  }

  set(partialState) {
    this.state = {
      ...this.state,
      ...partialState
    };
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  notify() {
    const snapshot = this.get();
    this.listeners.forEach((listener) => {
      listener(snapshot);
    });
  }
}