class RecommendProductsByName extends HTMLElement {
  constructor() {
    super();
    this.init();
  }

  getCurrentStoreCode() {
    this.storeCode = getCookie('mor_store_code') || '00'
  }

  renderProducts(productItems) {
    let itemHTML = ''
    productItems.forEach(item => {
        // console.log('item', item);
        const itemTitle = item.title;
        if (itemTitle && itemTitle.trim && itemTitle.trim() === this.dataset.productTitle) {
            return; // skip the current product
        }
        const price = item.price;

        const link = item.productUrl;
        const openModal = this.dataset.openModal === 'true';

        let priceSale = Number(item.price);
        let priceRegular = Number(item.price);
        const storesPriceString = item.variants && item.variants[0] && item.variants[0].v_meta_location_info_pricing_only;
        const storesPrice = storesPriceString ? JSON.parse(storesPriceString) : null;
        
        if (!storesPrice) return

        let priceToDisplay = '';
        if(!this.storeCode) {
            this.getCurrentStoreCode();
        }
        const matchedData = storesPrice[this.storeCode] || null;
        const { webPrice, regionPrice, mapPrice } = matchedData;
        const onSale = item.meta_on_sale === 'true';
        if (mapPrice > webPrice) {
            priceToDisplay = `<span data-store-price-value="">See Price in Cart</span>`;
        } else if (onSale && webPrice < regionPrice) {
            priceToDisplay = `<span data-store-price-value="">$${webPrice} </span><span data-store-original-price-value="">$${regionPrice}</span>`;
        } else if (onSale && webPrice >= regionPrice) {
            priceToDisplay = `<span data-store-price-value="">$${webPrice}</span>`;
        } else {
            priceToDisplay = `<span data-store-price-value="">$${webPrice}</span>`;
        }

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
                    <a href="${item.productUrl}" class="more-in-collection__link" data-uw-rm-brl="PR" data-uw-original-href="${item.productUrl}">
                        <img src="${item.imageUrl[0]}" 
                            sizes="
                                (min-width: 1200px) 19vw,
                                (min-width: 750px) 33vw,
                                77vw
                            "
                            class="more-in-collection__image" 
                            width="100%" 
                            height="auto" loading="lazy"
                        />
                    </a>
                    <div class="wishlist-badge more-in-collection__wishlist">
                        <style data-shopify="">
                            .wishlist-wrapper-intermediate svg {
                            fill: none;
                            width: 30px !important;
                            height: 30px !important;
                        }
                        </style>
                        <product-collect class="wishlist-wrapper-intermediate" product-handle="bloom-reversible-sofa-chaise-zblos" product-id="${item.uniqueId}">
                            <span><svg width="35" height="35" viewBox="0 0 35 35" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect width="35" height="35" rx="17.5" fill="white"></rect>
                            <path fill-rule="evenodd" clip-rule="evenodd" d="M17.9941 12.4113C16.2947 10.5083 13.4608 9.99637 11.3315 11.739C9.2022 13.4816 8.90242 16.3952 10.5746 18.4563L17.9941 25.3276L25.4137 18.4563C27.086 16.3952 26.8228 13.4633 24.6568 11.739C22.4909 10.0147 19.6937 10.5083 17.9941 12.4113Z" stroke="#537075" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>
                            </svg>
                            </span>
                            <span><svg width="35" height="35" viewBox="0 0 35 35" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <rect width="35" height="35" rx="17.5" fill="white"></rect>
                            <path fill-rule="evenodd" clip-rule="evenodd" d="M17.9941 12.4113C16.2947 10.5083 13.4608 9.99637 11.3315 11.739C9.2022 13.4816 8.90242 16.3952 10.5746 18.4563L17.9941 25.3276L25.4137 18.4563C27.086 16.3952 26.8228 13.4633 24.6568 11.739C22.4909 10.0147 19.6937 10.5083 17.9941 12.4113Z" stroke="#537075" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>
                            <path d="M10.5 17.5L17.5 24.5H18L25.5 17.5L26.5 14.5L24.5 11.5L21.5 10L17.5 11.5L16 11L14 10L11 11L9 14L10.5 17.5Z" fill="#537075"></path>
                            </svg>
                            </span>
                        </product-collect>
                    </div>
                </div>

                <div class="more-in-collection__info">
                    <a href="${link}" class="more-in-collection__title-link">
                        ${itemTitle}
                    </a>
                    <div class="more-in-collection__info-inner">
                        <div class="more-in-collection__price-wrapper">
                            <div class="more-in-collection__price">
                                <store-price>${priceToDisplay}</store-price>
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

    fetch(`https://search.unbxd.io/9fb669917c94af22dab7c999739128bd/ss-unbxd-aus-shopify-morfurniture-com811551761318384/search?q=${firstWord}&facet.multiselect=true&variants=true&variants.fields=v_meta_location_info_pricing_only&variants.count=50&fields=title,uniqueId,productUrl,imageUrl,price,variantCount,variants,meta_on_sale&spellcheck=true&rows=50&start=0&version=V2&filter=v_regionallyAvailable_XX:%22Y%22&fallback=true&fallback.method=maxAllowedFilters=1&facet.version=V2`)
        .then(response => response.text())
        .then(result => {
            const parseredResult = JSON.parse(result);
            const productItems = parseredResult.response.products;
            console.log('parseredResult', parseredResult);
            if (!productItems.length) return;
            this.renderProducts(productItems);

            return ;
        })
        .catch(error => console.error('Error fetching products:', error));
  }
}

customElements.define('recommend-products-by-name', RecommendProductsByName);