(function () {
    const API_BASE =
        window.DASHBOARD_KFG_API_BASE ||
        window.TAB_KFG_API_BASE ||
        window.location.origin;

    let watchId = null;
    let trackingEnabled = false;
    let panel = null;
    let drivers = new Map();
    let lastSentAt = 0;
    let lastLatitude = null;
    let lastLongitude = null;

    function ensurePanel() {
        if (panel) return panel;
        panel = document.createElement('aside');
        panel.className = 'dhs-gps-panel';
        panel.innerHTML = `
            <div class="dhs-gps-head">
                <span class="dhs-gps-title">Live Fleet</span>
                <span class="dhs-gps-count" id="dhsGpsCount">0 driver aktif</span>
            </div>
            <div class="dhs-gps-list" id="dhsGpsList"></div>
        `;
        document.body.appendChild(panel);
        return panel;
    }

    function setVisible(visible) {
        ensurePanel().classList.toggle('show', visible);
    }

    function initials(name) {
        const value = String(name || 'DRV').trim();
        return value.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
    }

    function render() {
        ensurePanel();
        const list = document.getElementById('dhsGpsList');
        const count = document.getElementById('dhsGpsCount');
        const items = [...drivers.values()].sort((a, b) =>
            String(b.updated_at || '').localeCompare(String(a.updated_at || ''))
        );
        count.textContent = `${items.length} driver aktif`;
        list.innerHTML = items.map(driver => `
            <div class="dhs-gps-driver">
                <div class="dhs-gps-avatar">${initials(driver.driver_name)}</div>
                <div class="dhs-gps-info">
                    <strong>${driver.plat_nomor || '-'}</strong>
                    <span>${driver.driver_name || 'Driver'} • akurasi ${Math.round(Number(driver.accuracy) || 0)} m</span>
                </div>
                <div class="dhs-gps-live">Live</div>
            </div>
        `).join('');
    }

    async function loadDrivers() {
        try {
            const response = await fetch(`${API_BASE}/api/gps/drivers`);
            const payload = await response.json();
            if (!payload.success) return;
            drivers = new Map(payload.data.map(driver => [driver.plat_nomor, driver]));
            render();
        } catch (error) {
            console.warn('Gagal memuat lokasi driver:', error);
        }
    }

    async function sendLocation(position) {
        const now = Date.now();
        const distanceMoved = lastLatitude === null
            ? Infinity
            : haversineMeters(lastLatitude, lastLongitude, position.coords.latitude, position.coords.longitude);
        if (now - lastSentAt < 10000 || distanceMoved < 15) return;

        const coords = position.coords;
        const payload = {
            platNomor: sessionStorage.getItem('dhsGpsPlat') || localStorage.getItem('dhsPlat') || '',
            driverName: sessionStorage.getItem('dhsGpsDriver') || '',
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: coords.accuracy,
            speed: coords.speed,
            heading: coords.heading
        };
        if (!payload.platNomor) {
            payload.platNomor = prompt('Masukkan plat nomor kendaraan untuk GPS live:', '')?.trim().toUpperCase();
            if (!payload.platNomor) {
                stop();
                return;
            }
            sessionStorage.setItem('dhsGpsPlat', payload.platNomor);
        }
        try {
            const response = await fetch(`${API_BASE}/api/gps/location`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (response.ok) {
                lastSentAt = now;
                lastLatitude = coords.latitude;
                lastLongitude = coords.longitude;
            }
        } catch (error) {
            console.warn('Gagal mengirim lokasi:', error);
        }
    }

    function haversineMeters(lat1, lon1, lat2, lon2) {
        const toRad = value => value * Math.PI / 180;
        const earthRadius = 6371000;
        const deltaLat = toRad(lat2 - lat1);
        const deltaLon = toRad(lon2 - lon1);
        const a = Math.sin(deltaLat / 2) ** 2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(deltaLon / 2) ** 2;
        return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function start() {
        if (!navigator.geolocation) {
            alert('Browser tidak mendukung GPS.');
            return;
        }
        trackingEnabled = true;
        setVisible(true);
        watchId = navigator.geolocation.watchPosition(
            sendLocation,
            error => console.warn(`GPS gagal: ${error.message}`),
            { enableHighAccuracy: true, maximumAge: 30000, timeout: 20000 }
        );
    }

    function stop() {
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        watchId = null;
        trackingEnabled = false;
    }

    function toggle() {
        if (watchId === null) start();
        else stop();
    }

    function update(driver) {
        if (!driver) return;
        drivers.set(driver.plat_nomor, driver);
        render();
    }

    window.DHSGps = {
        start,
        stop,
        toggle,
        update,
        show: () => setVisible(true),
        hide: () => setVisible(false)
    };
    loadDrivers();

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            loadDrivers();
            if (trackingEnabled && watchId === null) start();
        } else if (watchId !== null) {
            navigator.geolocation.clearWatch(watchId);
            watchId = null;
        }
    });
})();
