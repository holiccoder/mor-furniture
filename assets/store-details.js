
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