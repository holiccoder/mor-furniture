class StoreLocatorDrawer extends HTMLElement {
  constructor() {
    super();
    this.drawer = document.querySelector('.mobile-drawer-filter');
    this.openButton = document.querySelector('.mobile-filter-button');
    this.closeButton = document.querySelector('.drawer__close-button');
    this.storeListContainer = document.querySelector('.store-locator-main');
    this.zipCodeSearchButton = document.querySelector('.store-locator-side__search--button-zipcode');
    this.allStoresData = []
    try {
      this.allStoresData = JSON.parse(document.querySelector('script[data-stores]').textContent);
    } catch (e) {
      console.error('error', e)
    }
    this.filteredStores = this.allStoresData
    this.storeFeatureOptions = [
      {label: 'Showroom', count: 0},
      {label: 'Warehouse', count: 0}
    ];
    this.storeLocationOptions = {}
    this.filterParams = {
      features: [],
      locations: [],
      zipcode: ''
    };

    console.log('this.allStoresData', this.allStoresData)
    this.renderOptions()
    this.bindZipCodeSearch()
    this.bindDrawerEvent.bind(this)();
    this.getCurrentPosition();

    this.getCurrentStore();
    this.renderCurrentStore();
  }

  getCurrentStore() {
    const storedStore = localStorage.getItem('myStore');
    if (storedStore) {
      try {
        this.currentStore = JSON.parse(storedStore);
      } catch (e) {
        console.error('error parsing stored store', e);
        this.currentStore = {};
      }
    } else {
      this.currentStore = {};
    }
  }

  getCurrentPosition() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;
        console.log('userLat, userLng', userLat, userLng);

        this.allStoresData.forEach(store => {
          if (store.latitude && store.longitude) {
            store.distance = this.calcGeoDistance(userLat, userLng, store.latitude, store.longitude);
          } else {
            store.distance = null;
          }
        });

        this.allStoresData.sort((a, b) => {
          if (a.distance === null) return 1;
          if (b.distance === null) return -1;
          return a.distance - b.distance;
        });
        
        this.filterStores();
      });
    } else {
      console.log("Geolocation is not supported by this browser.");
    }
  }

  calcGeoDistance(lat1, lon1, lat2, lon2) {
    const toRad = angle => angle * Math.PI / 180;
    const earthRadius = 3959; // 英里，公里用 6371
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const lat1Rad = toRad(lat1);
    const lat2Rad = toRad(lat2);

    const a = Math.sin(dLat/2) ** 2 +
              Math.cos(lat1Rad) * Math.cos(lat2Rad) *
              Math.sin(dLon/2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return +(earthRadius * c).toFixed(2);
  }


  bindZipCodeSearch() {
    this.zipCodeSearchButton.addEventListener('click', (e) => {
      e.preventDefault();
      const zipCodeInput = document.querySelector('.store-locator-side__search input');
      const zipCode = zipCodeInput.value.trim();
      this.filterParams.zipcode = zipCode;
      this.filterStores();
    });
  }

  bindDrawerEvent() {
    this.openButton.addEventListener('click', () => {
      this.drawer.classList.add('open');
    });
    this.closeButton.addEventListener('click', () => {
      this.drawer.classList.remove('open');
    });
  }

  getStoreFeaturesOptionsCount() {

    this.filteredStores.forEach(store => {
      if (store['store-name']) {
       if (store['store-name'].toLowerCase().includes('showroom')) {
         this.storeFeatureOptions[0].count += 1;
       }
       if (store['store-name'].toLowerCase().includes('warehouse') || store['store-name'].toLowerCase().includes('distribution center')) {
         this.storeFeatureOptions[1].count += 1;
       }
      }
    });
  }

  getStoreLocationOptionsCount() {
    const _storeLocationOptions = {};
    this.filteredStores.forEach(store => {
      if (store.st) {
        _storeLocationOptions[store.st] = _storeLocationOptions[store.st] ? _storeLocationOptions[store.st] + 1 : 1
      }
    })
    // To array
    const _storeLocationOptionsArray = Object.keys(_storeLocationOptions).map(key => {
      return {label: key, count: _storeLocationOptions[key]}
    });
    // Sort alphabetically
    _storeLocationOptionsArray.sort((a, b) => a.label.localeCompare(b.label));
    this.storeLocationOptions = _storeLocationOptionsArray;
  }

  renderOptions() {
    this.storeFeatureOptions = [
      {label: 'Showroom', count: 0},
      {label: 'Warehouse', count: 0}
    ];
    this.storeLocationOptions = {}
    this.getStoreFeaturesOptionsCount();
    this.getStoreLocationOptionsCount();
    this.renderFilterOptions(this.storeFeatureOptions, 'store-features');
    this.renderFilterOptions(this.storeLocationOptions, 'store-locations');

    this.bindFilterOptionBindChange()
  }

  renderFilterOptions(options, target) {
    const targetContainer = this.querySelector(`[data-filter='${target}'] details .store-locator-side__filters--content`);
    let optionsDom = ''

    options.forEach(option => {
      let isChecked = false
      if (target === 'store-features') {
        isChecked = this.filterParams.features.includes(option.label);
      } else if (target === 'store-locations') {
        isChecked = this.filterParams.locations.includes(option.label);
      }

      if (option.count === 0 && !isChecked) {
        return; // Skip rendering this option
      }
      optionsDom += `<div class="store-locator-side__filters--item">
        <div class="custom-checkbox">
            <input type="checkbox" id="${option.label}" name="${option.label}" value="${option.label}" ${isChecked ? 'checked' : ''}/>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" class="icon icon-checkmark" viewBox="0 0 12 9"><path fill="currentColor" fill-rule="evenodd" d="M11.35.643a.5.5 0 0 1 .006.707l-6.77 6.886a.5.5 0 0 1-.719-.006L.638 4.845a.5.5 0 1 1 .724-.69l2.872 3.011 6.41-6.517a.5.5 0 0 1 .707-.006z" clip-rule="evenodd"></path></svg>
        </div>
        <label for="${option.label}">${option.label} (${option.count})</label>
      </div>
      `;
    });

    targetContainer.innerHTML = optionsDom;
  }

  filterOptionBindChangeHandler(event) {
    const {checked, value} = event.target;
    let nameSpace = event.target.closest("[data-filter]").getAttribute('data-filter');

    if (nameSpace === 'store-features') {
      nameSpace = 'features';
    } else if (nameSpace === 'store-locations') {
      nameSpace = 'locations';
    }

    if (checked) {
      this.filterParams[nameSpace].push(value);
    } else {
      this.filterParams[nameSpace] = this.filterParams[nameSpace].filter(feature => feature !== value);
    }
    this.filterStores();
    console.log('this.filterParams', this.filterParams);
  }

  bindFilterOptionBindChange() {
    const featureCheckboxes = this.querySelectorAll(".custom-checkbox input[type='checkbox']");
    
    featureCheckboxes.forEach(checkbox => {
      checkbox.removeEventListener('change', this.filterOptionBindChangeHandler.bind(this));
      checkbox.addEventListener('change', this.filterOptionBindChangeHandler.bind(this));
    });
  }

  filterStores() {
    this.loading(true);
    // Simulate loading
    setTimeout(() => {
      this.filteredStores = this.allStoresData.filter(store => {
        const zipcode = store['zip-cd'].toString();
        const matchFeatures = this.filterParams.features.length === 0 
          || this.filterParams.features.some(feature => {
            if (feature === 'Showroom') {
              return store['store-name'] && store['store-name'].toLowerCase().includes('showroom');
            }
            if (feature === 'Warehouse') {
              return store['store-name'] && (store['store-name'].toLowerCase().includes('warehouse') || store['store-name'].toLowerCase().includes('distribution center'));
            }
            return store['store-name'] && store['store-name'].toLowerCase().includes(feature.toLowerCase());
          });
        const matchLocations = this.filterParams.locations.length === 0 || this.filterParams.locations.includes(store.st);
        const matchZipcode = this.filterParams.zipcode === '' || zipcode.match(this.filterParams.zipcode);

        return matchFeatures && matchLocations && matchZipcode;
      });
      console.log('this.filteredStores', this.filteredStores);
      this.renderOptions();
      this.renderStoreList();
      this.loading(false);
    }, 500);
  }

  renderStoreList() {
    let storesDom = '';
    if (this.filteredStores.length === 0) {
      this.storeListContainer.innerHTML = '<p class="no-results">No stores found</p>';
      return;
    }
    this.filteredStores.forEach(store => {
      storesDom += `<div class="store-locator-main__item">
      <script type="application/json" data-store>
        ${JSON.stringify(store)}
      </script>
        <div class="store-locator-main__item--header flex justify-between align-center">
            <h2 class="store-name">${store['store-name'] || ''}</h2>
            ${store.distance ? `<div class="store-distance">${store.distance} miles</div>` : ''}
        </div>
        <div class="flex justify-between store-locator-main__item--body">
            <div class="store-info">
                <div class="store-address">
                    ${store.addr1 || ''}, ${store.city || ''}, ${store.st || ''}, ${store['zip-cd'] || ''}
                </div>
                <a href="#" class="store-directions">Directions</a>
                <div class="store-hours">Open Today | 10am - 9pm</div>
                <div class="store-phone">${store.phone || ''}</div>
            </div>
            <div class="store-rating">
                <span class="star">&#9733;</span>
                <span class="star">&#9733;</span>
                <span class="star">&#9733;</span>
                <span class="star">&#9733;</span>
                <span class="half-star">
                  <svg width="16" height="16" viewBox="0 0 24 24">
                      <defs>
                      <linearGradient id="half">
                          <stop offset="50%" stop-color="currentColor"/>
                          <stop offset="50%" stop-color="#E0E0E0"/>
                      </linearGradient>
                      </defs>
                      <polygon points="12,2 15,8.5 22,9.3 17,14.1 18.2,21 12,17.8 5.8,21 7,14.1 2,9.3 9,8.5"
                      fill="url(#half)" />
                  </svg>
                </span>
                <span class="review-count">(201)</span>
            </div>
        </div>
        <div class="store-locator-main__actions">
            <button class="button" type="button">Store Info</button>
            <set-my-store-button>
              <span >Set as My Store</span>
            </set-my-store-button>
        </div>
    </div>`;
    });

    this.storeListContainer.innerHTML = storesDom;

  }

  loading(isLoading) {
    const addLoadingWrapper = document.querySelector('.store-locator__content');

    if (isLoading) {
      addLoadingWrapper.classList.add('loading');
    } else {
      addLoadingWrapper.classList.remove('loading');
    }
  }

  renderCurrentStore() {
    const currentStoreInfoDom = document.querySelector('.store-locator__my-store-info')

    if (!currentStoreInfoDom) return;
    const currentStoreNameDom = currentStoreInfoDom.querySelector('.selected-store span');
    if (!currentStoreNameDom) return;
    currentStoreNameDom.textContent = this.currentStore['store-name'] || '';

    const currentStoreZipcodeDom = currentStoreInfoDom.querySelector('.selected-zipcode span');
    if (!currentStoreZipcodeDom) return;
    currentStoreZipcodeDom.textContent = this.currentStore['zip-cd'] || '';
  }

}

customElements.define('store-locator-drawer', StoreLocatorDrawer);

class SetMyStoreButton extends HTMLElement {
  constructor() {
    super();
    const storeDataScript = this.closest('.store-locator-main__item').querySelector("script[data-store]");
    if (!storeDataScript) {
      console.error('Store data script not found');
      this.storeData = {};
      return;
    }
    this.storeData = storeDataScript.textContent;
    try {
      this.storeData = JSON.parse(this.storeData);
    } catch (e) {
      console.error('error parsing store data', e);
      this.storeData = {};
    }
    this.bindSetMyStoreEvent();
  }

  bindSetMyStoreEvent() {
    const _this = this
    this.addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.setItem('myStore', JSON.stringify(this.storeData));
      _this.renderCurrentStore()
    });
  }

  renderCurrentStore() {
    const currentStoreInfoDom = document.querySelector('.store-locator__my-store-info')

    if (!currentStoreInfoDom) return;
    const currentStoreNameDom = currentStoreInfoDom.querySelector('.selected-store span');
    if (!currentStoreNameDom) return;
    currentStoreNameDom.textContent = this.storeData['store-name'] || '';

    const currentStoreZipcodeDom = currentStoreInfoDom.querySelector('.selected-zipcode span');
    if (!currentStoreZipcodeDom) return;
    currentStoreZipcodeDom.textContent = this.storeData['zip-cd'] || '';
  }
}

customElements.define('set-my-store-button', SetMyStoreButton);