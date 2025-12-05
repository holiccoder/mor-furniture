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