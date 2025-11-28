
class CollectionCustomFilter extends HTMLElement {
    constructor() {
        super();
        this.itemDoms = this.querySelectorAll('.custom-filter-link-item a');

        this.itemDoms.forEach(itemDom => {
            itemDom.addEventListener('click', this.onClick.bind(this));
        });
    }

    onClick(event) {
        event.preventDefault();
        const linkDom = event.currentTarget;
        if (!linkDom) {
            return;
        }
        const link = linkDom.getAttribute('href');
        if (!link || link === '#') {
            return;
        }
        fetch(link, {
            method: 'GET',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'Accept': 'text/html',
            },
        })
        .then((response) => response.text())
        .then((responseText) => {
            const parser = new DOMParser();
            const doc = parser.parseFromString(responseText, 'text/html');
            const newProducts = doc.querySelector('main product-list');
            const currentProducts = document.querySelector('main product-list');
            const newAsideFilter = doc.querySelector('.filter-aside');
            const currentAsideFilter = document.querySelector('.filter-aside');

            if (newProducts && currentProducts) {
                currentProducts.innerHTML = newProducts.innerHTML;
            }
            if (newAsideFilter && currentAsideFilter) {
                currentAsideFilter.innerHTML = newAsideFilter.innerHTML;
            }
        })
        .catch((error) => {
            console.error('Error fetching filtered products:', error);
        });



    }

    loading(isLoading) {
        const loadingClass = 'collection-custom-filter-loading';
        let loadingDom = document.querySelector(`.${loadingClass}`);
        const bodyDom = document.querySelector('body');

        if (isLoading && !loadingDom) {
            loadingDom = document.createElement('div');
            loadingDom.className = loadingClass;
            loadingDom.innerHTML = '<div class="spinner"></div>';
            bodyDom.appendChild(loadingDom);
            loadingDom.classList.add('active');
        } else if (!isLoading && loadingDom) {
            loadingDom.classList.remove('active');
        }
        
    }

}

customElements.define('collection-custom-filter', CollectionCustomFilter);