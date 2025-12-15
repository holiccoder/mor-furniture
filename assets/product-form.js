if (!customElements.get('product-form')) {
  customElements.define(
    'product-form',
    class ProductForm extends HTMLElement {
      constructor() {
        super();

        this.form = this.querySelector('form');
        this.variantIdInput.disabled = false;
        this.form.addEventListener('submit', this.onSubmitHandler.bind(this));
        this.cart = document.querySelector('cart-notification') || document.querySelector('cart-drawer');
        this.submitButton = this.querySelector('[type="submit"]');
        this.submitButtonText = this.submitButton.querySelector('span');

        if (document.querySelector('cart-drawer')) this.submitButton.setAttribute('aria-haspopup', 'dialog');

        this.hideErrors = this.dataset.hideErrors === 'true';
      }

      saveAddedToCartProductToLocalStorage() {
        const key = '__recently_added_products';
        const dataDom = this.querySelector('script[product-added-cart-data]');
        if (!dataDom) {
          console.warn('No product-added-cart-data script tag found.');
          return
        }
        const productDataString = this.querySelector('script[product-added-cart-data]').textContent;
        const productData = JSON.parse(productDataString);
        let recentlyAddedProducts = JSON.parse(localStorage.getItem(key)) || [];

        const productIndex = recentlyAddedProducts.findIndex(item => item.id === productData.id);
        if (productIndex !== -1) {
          recentlyAddedProducts.splice(productIndex, 1);
        }
        recentlyAddedProducts.unshift(productData);
        localStorage.setItem(key, JSON.stringify(recentlyAddedProducts));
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

      onSubmitHandler(evt) {
        evt.preventDefault();
        if (this.submitButton.getAttribute('aria-disabled') === 'true') return;

        this.handleErrorMessage();

        this.submitButton.setAttribute('aria-disabled', true);
        this.submitButton.classList.add('loading');
        this.querySelector('.loading__spinner').classList.remove('hidden');

        const config = fetchConfig('javascript');
        config.headers['X-Requested-With'] = 'XMLHttpRequest';
        delete config.headers['Content-Type'];

        const formData = new FormData(this.form);
        if (this.cart) {
          formData.append(
            'sections',
            this.cart.getSectionsToRender().map((section) => section.id)
          );
          formData.append('sections_url', window.location.pathname);
          this.cart.setActiveElement(document.activeElement);
        }

        const storeCode = this.getCookie('mor_store_code');
        if (storeCode) {
          formData.append('attributes[mor_store_code]', storeCode);
        }
        config.body = formData;

        fetch(`${routes.cart_add_url}`, config)
          .then((response) => response.json())
          .then((response) => {
            if (response.status) {
              publish(PUB_SUB_EVENTS.cartError, {
                source: 'product-form',
                productVariantId: formData.get('id'),
                errors: response.errors || response.description,
                message: response.message,
              });
              this.handleErrorMessage(response.description);

              const soldOutMessage = this.submitButton.querySelector('.sold-out-message');
              if (!soldOutMessage) return;
              this.submitButton.setAttribute('aria-disabled', true);
              this.submitButtonText.classList.add('hidden');
              soldOutMessage.classList.remove('hidden');
              this.error = true;
              return;
            } else if (!this.cart) {
              window.location = window.routes.cart_url;
              return;
            }

            const startMarker = CartPerformance.createStartingMarker('add:wait-for-subscribers');
            if (!this.error)
              publish(PUB_SUB_EVENTS.cartUpdate, {
                source: 'product-form',
                productVariantId: formData.get('id'),
                cartData: response,
              }).then(() => {
                CartPerformance.measureFromMarker('add:wait-for-subscribers', startMarker);
              });
            this.error = false;
            const quickAddModal = this.closest('quick-add-modal');
            if (quickAddModal) {
              document.body.addEventListener(
                'modalClosed',
                () => {
                  setTimeout(() => {
                    CartPerformance.measure("add:paint-updated-sections", () => {
                      this.cart.renderContents(response);
                    });
                  });
                },
                { once: true }
              );
              quickAddModal.hide(true);
            } else {
              CartPerformance.measure("add:paint-updated-sections", () => {
                this.cart.renderContents(response);
              });
            }
          })
          .catch((e) => {
            console.error(e);
          })
          .finally(() => {
            this.submitButton.classList.remove('loading');
            if (this.cart && this.cart.classList.contains('is-empty')) this.cart.classList.remove('is-empty');
            if (!this.error) this.submitButton.removeAttribute('aria-disabled');
            this.querySelector('.loading__spinner').classList.add('hidden');

            CartPerformance.measureFromEvent("add:user-action", evt);

            this.saveAddedToCartProductToLocalStorage()
          });
      }

      handleErrorMessage(errorMessage = false) {
        if (this.hideErrors) return;

        this.errorMessageWrapper =
          this.errorMessageWrapper || this.querySelector('.product-form__error-message-wrapper');
        if (!this.errorMessageWrapper) return;
        this.errorMessage = this.errorMessage || this.errorMessageWrapper.querySelector('.product-form__error-message');

        this.errorMessageWrapper.toggleAttribute('hidden', !errorMessage);

        if (errorMessage) {
          this.errorMessage.textContent = errorMessage;
        }
      }

      toggleSubmitButton(disable = true, text) {
        if (disable) {
          this.submitButton.setAttribute('disabled', 'disabled');
          if (text) this.submitButtonText.textContent = text;
        } else {
          this.submitButton.removeAttribute('disabled');
          this.submitButtonText.textContent = window.variantStrings.addToCart;
        }
      }

      get variantIdInput() {
        return this.form.querySelector('[name=id]');
      }
    }
  );
}

if (!customElements.get('product-stock')) {
  customElements.define('product-stock', class extends HTMLElement {
    constructor() {
      super();
      this.storeCode = document.querySelector('header-zipcode-locator')?.getCurrentStoreCode();
      this.inStockDom = this.querySelector('.in-stock');
      this.outOfStockDom = this.querySelector('.out-of-stock');
      this.webInvMessage = '';

      this.stockStatus = true
    }

    getLocationInfo() {
      const locationInfoDom = this.querySelector('script[type="application/json"]');
      if (!locationInfoDom) {
        this.locationInfo = {}

        return
      }
      this.locationInfoString = locationInfoDom.textContent.trim();
      try {
        this.locationInfo = JSON.parse(this.locationInfoString)
      } catch (e) {
        this.locationInfo = {}
      }
    }

    getCurrentStoreStockStatus() {
      if (!this.locationInfo || !this.storeCode) return false;

      const locationData = this.locationInfo[this.storeCode];
      if (!locationData) return false;
      this.webInvMessage = locationData.webInvMessage || '';
      
      return locationData.regionallyAvailable === 'Y';
    }

    connectedCallback() {
      this.getLocationInfo();
      this.stockStatus = this.getCurrentStoreStockStatus();
      this.updateStockStatus();
    }

    updateStockStatus() {
      this.dataset.stock = this.stockStatus ? 'Y' : 'N';
      if (this.inStockDom && this.outOfStockDom) {
        this.inStockDom.innerHTML = this.stockStatus ? this.webInvMessage : 'In Stock';

        const matchedMessage = this.webInvMessage.match('Estimated Product Availability in');
        if (this.stockStatus && matchedMessage) {
          this.classList.add('estimated-availability');
        } else {
          this.classList.remove('estimated-availability');
        }
        this.inStockDom.style.display = this.stockStatus  ? 'block' : 'none';
        this.outOfStockDom.style.display = !this.stockStatus ? 'block' : 'none';
      }

      this.productForm?.toggleSubmitButton(!this.stockStatus, window.variantStrings.soldOut);
    }

    get productForm() {
      return this.closest('.product__info-container')?.querySelector(`product-form`);
    }
  });
}
