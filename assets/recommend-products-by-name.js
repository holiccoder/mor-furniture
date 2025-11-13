class RecommendProductsByName extends HTMLElement {
  constructor() {
    super();
    this.init();
  }

  renderProducts(productItems) {
    let itemHTML = ''
    productItems.forEach(item => {
        // console.log('item', item);
        const itemTitle = item.querySelector('.card__heading a').innerText;
        if (itemTitle && itemTitle.trim && itemTitle.trim() === this.dataset.productTitle) {
            return; // skip the current product
        }
        const price = item.querySelector('.price__container').innerHTML;

        const mediaEl = item.querySelector('.card__media .media');
        const imgEl = item.querySelector('.card__media .media img');
        let imgDom = '';
        if (imgEl) {
            imgEl.classList.add('more-in-collection__image');
        }
        if (mediaEl) {
            imgDom = mediaEl.innerHTML;
        }

        const link = item.querySelector('.card__heading a').href;
        imgDom = `<a href="${link}" class="more-in-collection__link">
                    ${imgDom}
                </a>`;
        const whishDom = item.querySelector('.wishlist-badge').innerHTML;
        const openModal = this.dataset.openModal === 'true';
        const priceSale = Number(item.querySelector('.price__sale .price-item--last').innerHTML);
        const priceRegular = Number(item.querySelector('.price__regular .price-item--regular').innerHTML);
        const actionDom =
            openModal ? `
                <quick-view data-product-url="${link}">
                    <button class="more-in-collection__quicklook">Quicklook</button>
                </quick-view>`
            : `
                <a href="${link}" class="more-in-collection__quicklook">Quicklook</a>
            `;
        let discountDom = '';
        
        if (isNaN(priceRegular) && isNaN(priceSale)) {
            if (priceRegular > priceSale) {
                const discount = Math.round((priceRegular - priceSale) / priceRegular * 100);
                discountDom = `
                    <span class="more-in-collection__discount">
                        ${discount}% OFF
                    </span>
                `;
            }
        }

        itemHTML += `
            <div class="more-in-collection__card">
                ${discountDom}
                
                <div class="more-in-collection__image-wrapper">
                    ${imgDom}
                    <div class="wishlist-badge more-in-collection__wishlist">
                        ${whishDom}
                    </div>
                </div>

                <div class="more-in-collection__info">
                    <a href="${link}" class="more-in-collection__title-link">
                        ${itemTitle}
                    </a>
                    <div class="more-in-collection__info-inner">
                        <div class="more-in-collection__price-wrapper">
                            <div class="more-in-collection__price">
                                ${price}
                            </div>
                        </div>
                        ${actionDom}
                    </div>
                </div>
            </div>
        `
    });

    this.innerHTML = itemHTML

    if (itemHTML) {
        this.closest('.shopify-section').classList.remove('hidden');
    }
  }

  init() {
    const productTitle = this.dataset.productTitle;
    if (!productTitle) return;
    const firstWord = productTitle.split(' ')[0].toLowerCase();

    fetch(`/search?type=product&q=${firstWord}`)
        .then(response => response.text())
        .then(html => {
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            const productItems = doc.querySelectorAll('#MainContent .template-search .template-search__results > ul li');

            console.log('productItems', productItems);
            if (!productItems.length) return;
            this.renderProducts(productItems);
        })
        .catch(error => console.error('Error fetching products:', error));
  }
}

customElements.define('recommend-products-by-name', RecommendProductsByName);