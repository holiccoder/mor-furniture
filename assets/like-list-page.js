class LikeList extends HTMLElement {
    constructor() {
        super();

        this.productTemplate = this.querySelector('[data-like-product-template]');
        this.productsContainer = this.querySelector('.like-list__items');
        this.products = [];
        this.noDataDom = this.querySelector('.no-data');
        this.sectionId = this.closest('.shopify-section').id;
        this.loadingSpinner = document.querySelector('.like-list > .loading__spinner');
    }


    getCookie(name) {
    const nameEQ = name + "=";
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
        let c = ca[i];
        while (c.charAt(0) === ' ') c = c.substring(1, c.length);
        if (c.indexOf(nameEQ) === 0) return decodeURIComponent(c.substring(nameEQ.length, c.length));
    }
    return null;
    }

    addAllToCart() {
        const addToCartForms = document.querySelectorAll('.like-list__item--wrapper form');
        const addToCartItems = []

        this.loading(true);

        try {
            addToCartForms.forEach(form => {
                const formData = new FormData(form);
                const storeCode = this.getCookie('mor_store_code');
                const variantId = formData.get('id');
                const quantity = formData.get('quantity') || 1;
                
                if (variantId) {
                    const item = {
                        id: variantId,
                        quantity: parseInt(quantity)
                    };
                    
                    if (storeCode) {
                        item.attributes = {
                            'store-code': storeCode
                        };
                    }
                    
                    addToCartItems.push(item);
                }
            });

            if (addToCartItems.length === 0) {
                console.warn('No items to add to cart');
                this.loading(false);
                return;
            }
        } catch (error) {
            console.error('Error preparing cart items:', error);
            this.loading(false);
            return;
        }
        
        fetch('/cart/add.js', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: JSON.stringify({ items: addToCartItems })
        })
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                return response.json();
            } else {
                return response.text().then(text => {
                    console.log('Non-JSON response:', text);
                    return { success: true, message: text };
                });
            }
        })
        .then(data => {
            console.log('All products added to cart:', data);
            window.location.href = '/cart';
        })
        .catch(error => {
            console.error('Error adding products to cart:', error);
        })
        .finally(() => {
            this.loading(false);
        });
    }

    getLikedProducts() {
        this.products = this.collectList = JSON.parse(
            localStorage.getItem('__product_collect__') || "[]"
        );

        if (this.products.length > 0) {
            this.getProductsData(this.products)
        } else {
            this.loading(false);
            this.noDataDom ? this.noDataDom.style.display = 'block' : null;
            this.productsContainer ? this.productsContainer.style.display = 'none' : null;
        }
    }

    async getProductsData(productHandles) {
        try {
            const handles = '' + productHandles.join(',');
            
            const response = await fetch(`${window.location.origin}${window.location.pathname}?product_handles=${handles}`);
            const html = await response.text();
            
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            const productElements = doc.querySelector('.like-list__items');

            // console.log('productElements', productElements)

            if (productElements && productElements.innerHTML.trim() !== '') {
                this.productsContainer.innerHTML = productElements.innerHTML;
                this.noDataDom ? this.noDataDom.style.display = 'none' : null;
                this.productsContainer ? this.productsContainer.style.display = 'block' : null;
            } else {
                this.noDataDom ? this.noDataDom.style.display = 'block' : null;
                this.productsContainer ? this.productsContainer.style.display = 'none' : null;
            }
            
            console.log('Parsed HTML document:', doc);
        } catch (error) {
            console.error('Error fetching product data:', error);
        } finally {
            this.loading(false);
        }
    }

    loading(isLoading) {
        const addLoadingWrapper = document.querySelector('.like-list');

        if (isLoading) {
        addLoadingWrapper.classList.add('loading');
        } else {
        addLoadingWrapper.classList.remove('loading');
        }
    }
    
    connectedCallback() {
        this.loading(true);
        this.getLikedProducts();

        console.log('Liked products:', this.products);
    }
}

customElements.define('like-list', LikeList);

class LikeQty extends HTMLElement {
    constructor() {
        super();
        this.qtyCount = this.querySelector('.qty-count');
        this.qtyDetails = this.querySelector('.item-qty__details');
    }

    bindOptionsClick() {
        this.options.forEach(option => {
            option.addEventListener('click', () => {
                const selectedQty = option.getAttribute('data-qty');
                this.options.forEach(opt => opt.classList.remove('selected'));
                option.classList.add('selected');
                this.qtyCount.textContent = selectedQty;
                this.formQtyInput ? this.formQtyInput.value = selectedQty : null;
                this.qtyDetails.removeAttribute('open');
            });
        });
    }

    connectedCallback() {
        this.qtyCount.textContent = '1';
        this.options = this.qtyDetails.querySelectorAll('.qty-options__button');
        this.addToCartForm = this.closest('.like-list__item--wrapper').querySelector('form');
        if (this.addToCartForm) {
            this.formQtyInput = this.addToCartForm.querySelector('input[name="quantity"]');
        }
        this.bindOptionsClick();
        
    }
}

customElements.define('like-qty', LikeQty);

class LikeRemove extends HTMLElement {
    constructor() {
        super();
        this.removeButton = this.querySelector('.like-list__item-remove');
    }

    bindRemoveClick() {
        this.removeButton.addEventListener('click', () => {
            const productHandle = this.getAttribute('data-product-handle');
            let likedProducts = JSON.parse(localStorage.getItem('__product_collect__') || "[]");
            likedProducts = likedProducts.filter(handle => handle !== productHandle);
            localStorage.setItem('__product_collect__', JSON.stringify(likedProducts));
            this.closest('.like-list__item--wrapper').remove();
        });
    }

    connectedCallback() {
        this.bindRemoveClick();
    }
}

customElements.define('like-remove', LikeRemove);

class LikeAddAllToCart extends HTMLElement {
    constructor() {
        super();
        this.addAllButton = this.querySelector('.like-list__add-all-to-cart');
    }

    bindAddAllClick() {
        this.addAllButton.addEventListener('click', () => {
            const likeList = document.querySelector('like-list');
            if (likeList) {
                likeList.addAllToCart();
            }
        });
    }

    connectedCallback() {
        this.bindAddAllClick();
    }
}

customElements.define('like-add-all-to-cart', LikeAddAllToCart);