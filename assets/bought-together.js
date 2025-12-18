if(customElements.get('bought-together') === undefined) {
    customElements.define('bought-together', class BoughtTogether extends HTMLElement {
        constructor() {
            super();
        }

        getRecommendedProducts() {
            if (!this.productId) return;

            fetch(
            window.Shopify.routes.root +
                `recommendations/products.json?product_id=${this.productId}&limit=10`
            )
            .then((response) => response.json())
            .then(({ products, intent }) => {
                if (!products || products.length === 0) return;

                console.log('Recommendation intent:', intent, products); // 'related' or 'complementary'
                this.renderProducts(products);
            });
        }


        renderProducts(products) {
            const template = this.querySelector('template[data-product-card-template]').content;
            const container = this.querySelector('.bought-together-products-list .swiper-wrapper');

            container.innerHTML = '';
            products.forEach(product => {
                const productCard = template.cloneNode(true);
                
                const productImageDom = productCard.querySelector('.more-in-collection__image');
                if (productImageDom) {
                    productImageDom.src = product.featured_image ? `${product.featured_image}&width=400` : '';
                }
                const wishlistDom = productCard.querySelector('product-collect');
                if (wishlistDom) {
                    wishlistDom.setAttribute('product-handle', product.handle);
                    wishlistDom.setAttribute('product-img', product.featured_image);
                    wishlistDom.setAttribute('product-title', product.title);
                    wishlistDom.setAttribute('product-sku', product.variants[0]?.sku || '');
                    wishlistDom.setAttribute('product-url', product.url);
                    wishlistDom.setAttribute('product-variant-id', product.variants[0]?.id || '');
                }

                const linkDom = productCard.querySelector('.more-in-collection__link');
                if (linkDom) {
                    linkDom.href = product.url;
                }

                const titleLinkDom = productCard.querySelector('.more-in-collection__title-link');
                if (titleLinkDom) {
                    titleLinkDom.href = product.url;
                    titleLinkDom.innerHTML = product.title;
                }
                container.appendChild(productCard);
            })

        }

        connectedCallback() {
            this.productId = this.dataset.productId;
            this.getRecommendedProducts();
        }
    });
}