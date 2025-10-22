class RecentlyViewedProducts extends HTMLElement {
  constructor() {
    super();
    this.recentlyViewedProducts = [];
    this.localStorageKey = this.dataset.localStorageKey || '__recently_viewed_products__';
  }

  connectedCallback() {
    this.loadRecentlyViewedProducts();
  }

  loadRecentlyViewedProducts() {
    const key = '__recently_viewed_products__';
    const storedProducts = JSON.parse(localStorage.getItem(key)) || [];
    this.recentlyViewedProducts = storedProducts;
    this.renderProducts();
  }

  renderProducts() {
    const container = this.querySelector('.recently-viewed-products .swiper-wrapper');
    if (!container) return;

    container.innerHTML = '';

    const productTemplate = this.querySelector('template.recently-viewed--item-template');
    if (!productTemplate) return;

    this.recentlyViewedProducts.forEach(product => {
        const productElement = productTemplate.content.cloneNode(true);
        const productLink = `/products/${product.handle}`;

        productElement.querySelector('.more-in-collection__title-link').textContent = product.title;
        productElement.querySelector('.more-in-collection__price').textContent = product.price;
        productElement.querySelector('.more-in-collection__image-wrapper img').src = product.image;
        productElement.querySelector('product-collect').setAttribute('product-id', product.id);
        productElement.querySelector('.more-in-collection__quicklook').href = productLink;
        productElement.querySelector('.more-in-collection__title-link').href = productLink;

        container.appendChild(productElement);
    });
  }
}

customElements.define('recently-viewed-products', RecentlyViewedProducts);