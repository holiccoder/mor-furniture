class StoreLocatorDrawer extends HTMLElement {
  constructor() {
    super();
    this.drawer = document.querySelector('.mobile-drawer-filter');
    this.openButton = document.querySelector('.mobile-filter-button');
    this.closeButton = this.drawer.querySelector('.drawer__close-button');
    this.bindEvents.bind(this)();
  }

  bindEvents() {
    this.openButton.addEventListener('click', () => {
      this.drawer.classList.add('open');
    });
    this.closeButton.addEventListener('click', () => {
      this.drawer.classList.remove('open');
    });
  }
}

customElements.define('store-locator-drawer', StoreLocatorDrawer);