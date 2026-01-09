class RecommendProductsByName extends HTMLElement {
  constructor() {
    super();
    this.init();
  }

  getCurrentStoreCode() {
    this.storeCode = getCookie('mor_store_code') || '00'
  }

  renderProducts(productItems) {
    this.querySelector('.recommended-products__wrapper').innerHTML = '';
    productItems.forEach(item => {
        // console.log('item', item);
        const itemTitle = item.title;
        if ((itemTitle && itemTitle.trim && itemTitle.trim() === this.dataset.productTitle.trim()) 
            || !itemTitle
            || (itemTitle.split(' ')[0].toLowerCase() !== this.dataset.productTitle.split(' ')[0].toLowerCase())
        ) {
            return; // skip the current product
        }
        const productTemplate = this.productCardTemplate.cloneNode(true);

        productTemplate.querySelector('.more-in-collection__title-link').textContent = itemTitle;

        if (!item.productUrl) return;
        productTemplate.querySelector('.more-in-collection__link').setAttribute('href', item.productUrl);
        productTemplate.querySelector('.more-in-collection__title-link').setAttribute('href', item.productUrl);

        if(!item.imageUrl[0]) return;
        productTemplate.querySelector('.more-in-collection__image').setAttribute('src', item.imageUrl[0]);
        
        const hoverImageDom = productTemplate.querySelector('.more-in-collection__image--hover');
        if (hoverImageDom) {
            if (item.imageUrl[1]) {
                hoverImageDom.setAttribute('src', item.imageUrl[1]);
            } else {
                hoverImageDom.remove();
            }
        }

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
        productTemplate.querySelector('.more-in-collection__price').innerHTML = priceToDisplay;

        const productForm = productTemplate.querySelector('product-form');
        if(productForm) {
             if (item.variants && item.variants[0] && item.variants[0].variantId) {
                productForm.querySelector('input[name="product-id"]').value = item.uniqueId;
                productForm.querySelector('input[name="id"]').value = item.variants && item.variants[0] && item.variants[0].variantId;
            } else {
                productForm.remove();
            }
        }

        const productCollection = productTemplate.querySelector('product-collect');
        if (productCollection) {
            if (item.handle && item.imageUrl && item.imageUrl[0] && item.variants && item.variants[0] && item.variants[0].variantId) {
                productCollection.setAttribute('product-handle', item.handle);
                productCollection.setAttribute('product-img', item.imageUrl[0] || '');
                productCollection.setAttribute('product-title', item.title);
                productCollection.setAttribute('product-variant-id', item.variants && item.variants[0] && item.variants[0].variantId);
                productCollection.setAttribute('product-url', item.productUrl);
            } else {
                productCollection.remove();
            }
        }

        const quickViewBtuuon = productTemplate.querySelector('quick-view');
        if (quickViewBtuuon) {
            quickViewBtuuon.setAttribute('data-product-url', item.productUrl);
        }

        this.querySelector('.recommended-products__wrapper').appendChild(productTemplate);
    });


    if (this.querySelector('.recommended-products__wrapper').children.length > 0) {
        this.closest('.shopify-section').classList.remove('hidden');
    }
  }

  init() {
    const productTitle = this.dataset.productTitle;
    if (!productTitle) return;
    const firstWord = productTitle.split(' ')[0].toLowerCase();
    this.productCardTemplate = this.querySelector('template[data-recommendation-template]').content;

    fetch(`https://search.unbxd.io/9fb669917c94af22dab7c999739128bd/ss-unbxd-aus-shopify-morfurniture-com811551761318384/search?q=${firstWord}&facet.multiselect=true&variants=true&variants.fields=v_meta_location_info_pricing_only&variants.fields=variantId&variants.count=50&fields=title,uniqueId,productUrl,handle,imageUrl,price,variantCount,variants,meta_on_sale&spellcheck=true&rows=50&start=0&version=V2&filter=v_regionallyAvailable_XX:%22Y%22&fallback=true&fallback.method=maxAllowedFilters=1&facet.version=V2`)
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