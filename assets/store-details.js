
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