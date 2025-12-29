class StoreDistance extends HTMLElement {
    constructor() {
        super();

        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition((position) => {
                console.log('aaaaa',position);
                const userLat = position.coords.latitude;
                const userLng = position.coords.longitude;
                
                this.storeLatitude = parseFloat(this.getAttribute('data-store-latitude'));
                this.storeLongitude = parseFloat(this.getAttribute('data-store-longitude'));

                const distance = this.calcGeoDistance(userLat, userLng, this.storeLatitude, this.storeLongitude);
                this.innerText = `${distance} miles away`;
            })
        } else {
            this.innerText = '';
        }
    }

    calcGeoDistance(lat1, lon1, lat2, lon2) {
        const toRad = angle => angle * Math.PI / 180;
        const earthRadius = 3959; // this is mile，km using 6371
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
}

customElements.define('store-distance', StoreDistance);

class StoreTime extends HTMLElement {
    constructor() {
        super();
        this.storeHours = JSON.parse(this.getAttribute('data-json'));
        // this.currentDate = new Date('12/24/2025 11:00:00');
        this.currentDate = new Date();
        this.currentDay = this.currentDate.getDay(); // 0 (Sun) to 6 (Sat)
        this.openStatusTextDom = this.closest('details').querySelector('.store-open-status .status-text');
        this.openStatusTimeDom = this.closest('details').querySelector('.store-open-status .time');
        this.openStatus = {
            status: '',
            hours: ''
        }
        this.renderStoreTime();
    }

    renderStoreTime() {
        const hoursContainer = this.querySelector('.store-hours');
        const holidayContainer = this.querySelector('.holiday-hours');
        const pickupContainer = this.querySelector('.pickup-hours');
        try {
            const hours = JSON.parse(this.dataset.json.replaceAll(/&quot;/g,'"'));

            if (!hours.HolidayHours || hours.HolidayHours.length === 0) {
                holidayContainer.parentElement.style.display = 'none';
            } else {
                for(const day in hours.HolidayHours) {
                    holidayContainer.insertAdjacentHTML('beforeend', `<div>${day}: ${hours.HolidayHours[day]}</div>`);

                    if (this.openStatus.status) continue;
                    
                    const holidayDate = new Date(day);
                    if (this.currentDate.toDateString() === holidayDate.toDateString()) {
                        const timeRange = hours.HolidayHours[day].split(' - ');
                        if (timeRange[0] === 'CLOSED') {
                            this.openStatus = {
                                status: 'Closed',
                                hours: hours.HolidayHours[day]
                            }
                        } else {
                            const openTime = new Date(holidayDate.toDateString());
                            const closeTime = new Date(holidayDate.toDateString());

                            const [openHour, openMinute, openPeriod] = timeRange[0].match(/(\d+):(\d+)\s(AM|PM)/).slice(1);
                            const [closeHour, closeMinute, closePeriod] = timeRange[1].match(/(\d+):(\d+)\s(AM|PM)/).slice(1);

                            openTime.setHours(openPeriod === 'AM' ? parseInt(openHour) % 12 : (parseInt(openHour) % 12) + 12, parseInt(openMinute), 0);
                            closeTime.setHours(closePeriod === 'AM' ? parseInt(closeHour) % 12 : (parseInt(closeHour) % 12) + 12, parseInt(closeMinute), 0);

                            if (this.currentDate.getTime() >= openTime.getTime() && this.currentDate.getTime() <= closeTime.getTime()) {
                                this.openStatus = {
                                    status: 'Open',
                                    hours: hours.HolidayHours[day]
                                }
                            } else {
                                this.openStatus = {
                                    status: 'Closed'
                                }
                            }
                        }
                    }
                }
            }

            if (!hours.StoreHours || Object.keys(hours.StoreHours).length === 0) {
                hoursContainer.parentElement.style.display = 'none';
            } else {
                for(const day in hours.StoreHours) {
                    // Monday: 10:00 AM - 08:00 PM
                    hoursContainer.insertAdjacentHTML('beforeend', `<div>${day}: ${hours.StoreHours[day]}</div>`);
                    if (this.openStatus.status) continue;
                    const dayIndex = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].indexOf(day);
                    if (this.currentDay === dayIndex) {
                        const timeRange = hours.StoreHours[day].split(' - ');
                        const openTime = new Date();
                        const closeTime = new Date();

                        const [openHour, openMinute, openPeriod] = timeRange[0].match(/(\d+):(\d+)\s(AM|PM)/).slice(1);
                        const [closeHour, closeMinute, closePeriod] = timeRange[1].match(/(\d+):(\d+)\s(AM|PM)/).slice(1);

                        openTime.setHours(openPeriod === 'AM' ? parseInt(openHour) % 12 : (parseInt(openHour) % 12) + 12, parseInt(openMinute), 0);
                        closeTime.setHours(closePeriod === 'AM' ? parseInt(closeHour) % 12 : (parseInt(closeHour) % 12) + 12, parseInt(closeMinute), 0);

                        if (this.currentDate >= openTime && this.currentDate <= closeTime) {
                            this.openStatus = {
                                status: 'Open',
                                hours: hours.StoreHours[day]
                            }
                        } else {
                            this.openStatus = {
                                status: 'Closed',
                                hours: hours.StoreHours[day]
                            }
                        }
                    }
                }
            }

            if (!hours.PickupHours || Object.keys(hours.PickupHours).length === 0) {
                pickupContainer.parentElement.style.display = 'none';
            } else {
                for(const day in hours.PickupHours) {
                    pickupContainer.insertAdjacentHTML('beforeend', `<div>${day}: ${hours.PickupHours[day]}</div>`);
                }
            }

            // Render open status
            if (this.openStatus.status === 'Open') {
                this.openStatusTextDom.innerHTML = `Open Now`;
                this.openStatusTimeDom.textContent = this.openStatus.hours;
            } else {
                this.openStatusTextDom.innerHTML = `Closed Now`;
                this.openStatusTimeDom.textContent = '';
            }

        } catch(e) {
            console.error('Error parsing store hours JSON:', e);
        }
    }
}

customElements.define('store-time', StoreTime);