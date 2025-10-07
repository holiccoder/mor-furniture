document.addEventListener("DOMContentLoaded", function() {
    const faqNavDoms = document.querySelectorAll('.faq-nav li');

    if (faqNavDoms.length > 0) {
        faqNavDoms.forEach((item, index) => {
            item.addEventListener('click', function() {

                const targetId = this.getAttribute('data-nav-id');
                if (!targetId) return;

                const targetElement = document.querySelector(`[data-faq-target-id=${targetId}]`);
                if (targetElement) {
                    targetElement.scrollIntoView({ behavior: 'smooth' });
                }
            });
        });
    }
});