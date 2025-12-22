
    const mainImage = document.querySelector('.store-details .store-details__media-image img');
    const config =  {
        "direction": "vertical",
        "slidesPerView": 5,
        "centeredSlides": true,
        "spaceBetween": 10,
        "slideToClickedSlide": true,
        "loop": true,
        "navigation": {
            "nextEl": ".store-details__media-slider .swiper-button-next",
            "prevEl": ".store-details__media-slider .swiper-button-prev"
        },
        "breakpoints": {
            "320": {
                "slidesPerView": 3
            },
            "768": {
                "slidesPerView": 5
            }
        }
    }
    const swiper = new Swiper('.store-details__media-slider .swiper', config);
    swiper.on('slideChange', function () {
        const activeSlide = swiper.slides[swiper.activeIndex];
        const newSrc = activeSlide.querySelector('img').getAttribute('src');
        mainImage.setAttribute('src', newSrc);
    });

    const zipcodeSearchBtn = document.querySelector('.store-locator-side__search--button-zipcode');

    if (zipcodeSearchBtn) {
        zipcodeSearchBtn.addEventListener('click', function() {
            const zipcodeInput = document.querySelector('.store-locator-side__search input[type="text"]');
            const zipcode = zipcodeInput.value.trim();
            if (zipcode) {
                const currentUrl = new URL('/pages/store-locator', window.location.origin);
                currentUrl.searchParams.set('zipcode', zipcode);
                window.location.href = currentUrl.toString();
            }
        });
    }

    const makeMyStoreBtn = document.querySelector('.store-details__make-my-store-button');
    const storeCode = makeMyStoreBtn ? makeMyStoreBtn.getAttribute('data-store-code') : '';
    const storeName = makeMyStoreBtn ? makeMyStoreBtn.getAttribute('data-store-name') : '';
    const warehouseCode = makeMyStoreBtn ? makeMyStoreBtn.getAttribute('data-warehouse-code') : '';
    const zipCode = makeMyStoreBtn ? makeMyStoreBtn.getAttribute('data-zip-code') : '';
    if (makeMyStoreBtn) {
        makeMyStoreBtn.addEventListener('click', function() {
            const targetBtn = this;
            if(targetBtn.classList.contains('my-store')) {
                return;
            }
            setCookie('mor_store_code', storeCode || '');
            setCookie('mor_store_name', storeName || '');
            setCookie('mor_warehouse_code', warehouseCode || '');
            setCookie('mor_zipcode', zipCode || '');
            targetBtn.classList.add('my-store');
            targetBtn.textContent = 'My Store';
        });
    }

    function switchToMyStoreIfSet() {
        const cookieStoreCode = getCookie('mor_store_code');

        if (cookieStoreCode && storeCode && cookieStoreCode === storeCode) {
            const makeMyStoreBtn = document.querySelector('.store-details__make-my-store-button');
            if (makeMyStoreBtn) {
                makeMyStoreBtn.classList.add('my-store');
                makeMyStoreBtn.textContent = 'My Store';
            }
        }
    }

    switchToMyStoreIfSet();