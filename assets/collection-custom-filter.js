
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

            if (newProducts && currentProducts) {
                currentProducts.innerHTML = newProducts.innerHTML;
            }
        })
        .catch((error) => {
            console.error('Error fetching filtered products:', error);
        });



    }

}

customElements.define('collection-custom-filter', CollectionCustomFilter);