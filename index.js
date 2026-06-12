/* -------------------------------------------------------------
   INFLALANDIA PARTY - INTERACTIVE JAVASCRIPT WITH CALENDAR & GAS
   ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {

    // --- 1. CONFIGURATION & STATE ---
    // URL de Google Apps Script Web App (Reemplázala por tu URL después de publicar en GAS)
    const APPS_SCRIPT_URL = ""; 

    // Instagram oficial
    const INSTAGRAM_URL = "https://www.instagram.com/inflalandiaparty2022?igsh=eGw4Mmx4c25qeGJp&utm_source=qr";

    const state = {
        selectedDate: null, // { day, month, year }
        currentYear: 2026,
        currentMonth: 5, // June (0-indexed, so 5 is June)
        catalogFilter: 'todos',
        reservations: [], // Loaded from GAS or fallback mock
        selectedProducts: [] // Array of selected product names
    };

    const monthNames = [
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];

    // Mapeo oficial de datos por producto (Precios, Categoría, Imagen, Icono)
    const productsData = {
        "Castillo": { price: 45000, category: "inflables", img: "assets/castillo.jpeg", icon: "🏰" },
        "Tobogán Doble": { price: 65000, category: "inflables", img: "assets/tobogan_doble.jpeg", icon: "🏰" },
        "Tobogán Kid": { price: 45000, category: "inflables", img: "assets/tobogan_kid.jpeg", icon: "🏰" },
        "Tobogán Sol": { price: 60000, category: "inflables", img: "assets/tobogan_sol.jpeg", icon: "☀️" },
        "Arcade Grande": { price: 30000, category: "electronicos", img: "assets/arcade_grande.jpeg", icon: "🎮" },
        "Taca Taca": { price: 30000, category: "electronicos", img: "assets/taca_taca.jpeg", icon: "⚽" },
        "Disparo Arcade": { price: 30000, category: "electronicos", img: "assets/disparo_arcade.jpeg", icon: "🔫" },
        "Avión Arcade": { price: 30000, category: "electronicos", img: "assets/avion_arcade.jpeg", icon: "✈️" },
        "Golpeador Arcade": { price: 30000, category: "electronicos", img: "assets/golpeador_arcade.jpeg", icon: "🔨" },
        "Dulcera Peluchera": { price: 30000, category: "electronicos", img: "assets/dulcera_peluchera.jpeg", icon: "🧸" },
        "Basquetball Arcade": { price: 30000, category: "electronicos", img: "assets/basquetball_arcade.jpeg", icon: "🏀" },
        "Carpa 3x6": { price: 50000, category: "mobiliario", img: "assets/carpa_3x6.png", icon: "⛺" },
        "Mobiliario": { price: 20000, category: "mobiliario", img: "assets/mobiliario_kids.png", icon: "🪑" },
        "Tobogán Sol + Tobogán Kid": { price: 65000, category: "promociones", img: "assets/tobogan_sol_kid.png", icon: "🎁" },
        "Tobogán Sol + Castillo": { price: 65000, category: "promociones", img: "assets/tobogan_sol_castillo.png", icon: "🎁" },
        "Castillo + Tobogán Kid": { price: 60000, category: "promociones", img: "assets/castillo_tobogan_kid.png", icon: "🎁" },
        "Tobogán Doble + Tobogán Kid": { price: 75000, category: "promociones", img: "assets/tobogan_doble_kid.png", icon: "🎁" },
        "Tobogán Doble + Castillo": { price: 75000, category: "promociones", img: "assets/tobogan_doble_castillo.png", icon: "🎁" },
        "Tobogán Sol + Tobogán Doble": { price: 110000, category: "promociones", img: "assets/tobogan_sol_doble.png", icon: "🎁" }
    };

    // Componentes que consume cada producto (para validación de inventario en combos)
    const productComponents = {
        "Castillo": ["Castillo"],
        "Tobogán Doble": ["Tobogán Doble"],
        "Tobogán Kid": ["Tobogán Kid"],
        "Tobogán Sol": ["Tobogán Sol"],
        "Arcade Grande": ["Arcade Grande"],
        "Taca Taca": ["Taca Taca"],
        "Disparo Arcade": ["Disparo Arcade"],
        "Avión Arcade": ["Avión Arcade"],
        "Golpeador Arcade": ["Golpeador Arcade"],
        "Dulcera Peluchera": ["Dulcera Peluchera"],
        "Basquetball Arcade": ["Basquetball Arcade"],
        "Carpa 3x6": ["Carpa 3x6"],
        "Mobiliario": ["Mobiliario"],
        "Tobogán Sol + Tobogán Kid": ["Tobogán Sol", "Tobogán Kid"],
        "Tobogán Sol + Castillo": ["Tobogán Sol", "Castillo"],
        "Castillo + Tobogán Kid": ["Castillo", "Tobogán Kid"],
        "Tobogán Doble + Tobogán Kid": ["Tobogán Doble", "Tobogán Kid"],
        "Tobogán Doble + Castillo": ["Tobogán Doble", "Castillo"],
        "Tobogán Sol + Tobogán Doble": ["Tobogán Sol", "Tobogán Doble"]
    };

    // Stock máximo disponible por cada componente base
    const baseLimits = {
        "Castillo": 1,
        "Tobogán Doble": 1,
        "Tobogán Sol": 1,
        "Tobogán Kid": 2, // Tobogán Kid tiene 2 unidades disponibles
        "Arcade Grande": 1,
        "Taca Taca": 1,
        "Disparo Arcade": 1,
        "Avión Arcade": 1,
        "Golpeador Arcade": 1,
        "Dulcera Peluchera": 1,
        "Basquetball Arcade": 1,
        "Carpa 3x6": 1,
        "Mobiliario": 1
    };

    // Base de datos de prueba (Fallback) en caso de que APPS_SCRIPT_URL no esté configurada
    const fallbackReservations = [
        { date: "2026-06-06", product: "Tobogán Doble", status: "R" },
        { date: "2026-06-07", product: "Castillo", status: "R" },
        { date: "2026-06-13", product: "Tobogán Sol + Tobogán Kid", status: "P" },
        { date: "2026-06-14", product: "Arcade Grande", status: "R" },
        { date: "2026-06-20", product: "Castillo", status: "P" },
        { date: "2026-06-21", product: "Tobogán Doble + Castillo", status: "R" },
        { date: "2026-06-27", product: "Mobiliario", status: "P" },
        { date: "2026-06-28", product: "Castillo", status: "R" },
        
        { date: "2026-07-04", product: "Castillo", status: "R" },
        { date: "2026-07-05", product: "Tobogán Doble", status: "R" },
        { date: "2026-07-11", product: "Tobogán Sol + Tobogán Kid", status: "P" }
    ];

    // Cargar datos de disponibilidad desde Google Apps Script
    const loadAvailabilityData = async () => {
        if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.trim() === "" || APPS_SCRIPT_URL.startsWith("URL_")) {
            console.log("Usando base de datos de reservas de prueba (Fallback).");
            state.reservations = fallbackReservations;
            renderCalendar(state.currentYear, state.currentMonth);
            renderFormProductsSelectionList();
            updateCatalogAvailability();
            return;
        }

        try {
            const response = await fetch(APPS_SCRIPT_URL);
            const json = await response.json();
            if (json.success && json.data) {
                state.reservations = json.data;
                console.log("Reservas sincronizadas con Google Calendar:", state.reservations.length);
            } else {
                console.error("Error al cargar desde GAS API:", json.error);
                state.reservations = fallbackReservations;
            }
        } catch (error) {
            console.error("Error de red cargando disponibilidad desde GAS. Usando fallback:", error);
            state.reservations = fallbackReservations;
        }

        renderCalendar(state.currentYear, state.currentMonth);
        renderFormProductsSelectionList();
        updateCatalogAvailability();
    };


    // --- 2. HEADER SCROLL & MOBILE NAV ---
    const header = document.querySelector('.main-header');
    const mobileToggle = document.querySelector('.mobile-menu-toggle');
    const mobileOverlay = document.querySelector('.mobile-nav-overlay');
    const mobileNavItems = document.querySelectorAll('.mobile-nav-item');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 20) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    if (mobileToggle && mobileOverlay) {
        mobileToggle.addEventListener('click', () => {
            const isOpen = mobileToggle.classList.toggle('open');
            mobileOverlay.classList.toggle('open', isOpen);
            document.body.style.overflow = isOpen ? 'hidden' : '';
        });

        mobileNavItems.forEach(item => {
            item.addEventListener('click', () => {
                mobileToggle.classList.remove('open');
                mobileOverlay.classList.remove('open');
                document.body.style.overflow = '';
            });
        });
    }


    // --- 3. HERO PARALLAX & ENTRANCE ANIMATIONS ---
    const parallaxBg = document.querySelector('.hero-parallax-bg');
    window.addEventListener('scroll', () => {
        if (parallaxBg) {
            let offset = window.pageYOffset;
            parallaxBg.style.transform = `translate3d(0, ${offset * 0.4}px, 0)`;
        }
    });

    const animateElements = () => {
        const elements = document.querySelectorAll('.valor-card, .servicio-card, .catalog-card, .section-header');
        
        elements.forEach(el => {
            el.classList.add('animate-hidden');
        });

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });

        elements.forEach(el => {
            observer.observe(el);
        });
    };
    
    animateElements();


    // --- 4. CATALOG FILTER SYSTEM ---
    const filterButtons = document.querySelectorAll('.filter-btn');
    const catalogCards = document.querySelectorAll('.catalog-card');

    const filterProducts = (category) => {
        state.catalogFilter = category;
        
        catalogCards.forEach(card => {
            const cardCategory = card.getAttribute('data-category');
            if (category === 'todos' || cardCategory === category) {
                card.style.display = 'flex';
                setTimeout(() => {
                    card.classList.remove('fade-out');
                    card.classList.add('fade-in');
                }, 10);
            } else {
                card.classList.add('fade-out');
                card.classList.remove('fade-in');
                setTimeout(() => {
                    card.style.display = 'none';
                }, 300);
            }
        });
    };

    filterButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const filterValue = btn.getAttribute('data-filter');
            filterProducts(filterValue);
        });
    });

    const serviceFilterActions = document.querySelectorAll('.filter-action');
    serviceFilterActions.forEach(action => {
        action.addEventListener('click', (e) => {
            const filterValue = action.getAttribute('data-filter');
            const targetFilterBtn = document.querySelector(`.filter-btn[data-filter="${filterValue}"]`);
            if (targetFilterBtn) {
                filterButtons.forEach(b => b.classList.remove('active'));
                targetFilterBtn.classList.add('active');
            }
            filterProducts(filterValue);
        });
    });


    // --- 5. TESTIMONIALS CAROUSEL ---
    const track = document.querySelector('.carousel-track');
    const slides = Array.from(document.querySelectorAll('.carousel-slide'));
    const nextBtn = document.querySelector('.next-btn');
    const prevBtn = document.querySelector('.prev-btn');
    const indicators = document.querySelectorAll('.indicator');
    
    let currentSlideIndex = 0;
    let carouselInterval;

    const updateCarousel = (index) => {
        currentSlideIndex = index;
        if (track) {
            track.style.transform = `translate3d(-${index * 100}%, 0, 0)`;
        }
        indicators.forEach((ind, i) => {
            ind.classList.toggle('active', i === index);
        });
    };

    const nextSlide = () => {
        let index = currentSlideIndex + 1;
        if (index >= slides.length) index = 0;
        updateCarousel(index);
    };

    const prevSlide = () => {
        let index = currentSlideIndex - 1;
        if (index < 0) index = slides.length - 1;
        updateCarousel(index);
    };

    const startCarouselAutoPlay = () => {
        carouselInterval = setInterval(nextSlide, 5000);
    };

    const stopCarouselAutoPlay = () => {
        clearInterval(carouselInterval);
    };

    if (track) {
        startCarouselAutoPlay();

        if (nextBtn) nextBtn.addEventListener('click', () => {
            stopCarouselAutoPlay();
            nextSlide();
            startCarouselAutoPlay();
        });

        if (prevBtn) prevBtn.addEventListener('click', () => {
            stopCarouselAutoPlay();
            prevSlide();
            startCarouselAutoPlay();
        });

        indicators.forEach((ind, idx) => {
            ind.addEventListener('click', () => {
                stopCarouselAutoPlay();
                updateCarousel(idx);
                startCarouselAutoPlay();
            });
        });

        track.addEventListener('mouseenter', stopCarouselAutoPlay);
        track.addEventListener('mouseleave', startCarouselAutoPlay);
    }


    // --- 6. DIDACTIC CALENDAR ENGINE & DYNAMIC AVAILABILITY ---
    const calendarDaysGrid = document.getElementById('calendarDaysGrid');
    const prevMonthBtn = document.getElementById('prevMonthBtn');
    const nextMonthBtn = document.getElementById('nextMonthBtn');
    const inputDate = document.getElementById('bookingDate');
    const selectMonth = document.getElementById('selectMonth');
    const selectYear = document.getElementById('selectYear');

    // Inicializar los selects del calendario
    const initCalendarSelectors = () => {
        if (selectMonth && selectYear) {
            selectMonth.value = state.currentMonth;
            selectYear.value = state.currentYear;

            selectMonth.addEventListener('change', (e) => {
                state.currentMonth = parseInt(e.target.value);
                renderCalendar(state.currentYear, state.currentMonth);
            });

            selectYear.addEventListener('change', (e) => {
                state.currentYear = parseInt(e.target.value);
                renderCalendar(state.currentYear, state.currentMonth);
            });
        }
    };

    const syncCalendarSelectors = () => {
        if (selectMonth && selectYear) {
            selectMonth.value = state.currentMonth;
            selectYear.value = state.currentYear;
        }
    };

    const formatDateKey = (year, month, day) => {
        const mm = (month + 1).toString().padStart(2, '0');
        const dd = day.toString().padStart(2, '0');
        return `${year}-${mm}-${dd}`;
    };

    const isPastDate = (year, month, day) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const cellDate = new Date(year, month, day, 0, 0, 0);
        return cellDate < today;
    };

    // Obtener uso de componentes base en una fecha determinada
    const getBaseUsageForDate = (dateKey) => {
        const usage = {
            "Castillo": 0,
            "Tobogán Doble": 0,
            "Tobogán Kid": 0,
            "Tobogán Sol": 0,
            "Arcade Grande": 0,
            "Taca Taca": 0,
            "Disparo Arcade": 0,
            "Avión Arcade": 0,
            "Golpeador Arcade": 0,
            "Dulcera Peluchera": 0,
            "Basquetball Arcade": 0,
            "Carpa 3x6": 0,
            "Mobiliario": 0
        };

        state.reservations.forEach(r => {
            if (r.date !== dateKey) return;
            const prods = r.products || [r.product];
            prods.forEach(p => {
                const comps = productComponents[p] || [p];
                comps.forEach(c => {
                    if (usage[c] !== undefined) {
                        usage[c]++;
                    }
                });
            });
        });

        return usage;
    };

    // Validar disponibilidad de un producto en una fecha dada
    const isProductAvailable = (productName, dateKey) => {
        if (!dateKey) return true;
        const usage = getBaseUsageForDate(dateKey);
        const comps = productComponents[productName] || [productName];
        return comps.every(c => {
            const limit = baseLimits[c] !== undefined ? baseLimits[c] : 1;
            const currentUsage = usage[c] || 0;
            return currentUsage < limit;
        });
    };

    // Calcular estado visual de la celda de fecha para el calendario
    const getDateStatusForSelectedProducts = (dateStr) => {
        const selectedProds = state.selectedProducts;
        if (selectedProds.length === 0) {
            return 'A'; // Si no hay productos seleccionados, todos los días hábiles se muestran verdes (Disponibles)
        }

        const usage = getBaseUsageForDate(dateStr);
        let isBooked = false;
        let isPending = false;

        selectedProds.forEach(p => {
            const comps = productComponents[p] || [p];
            comps.forEach(c => {
                const limit = baseLimits[c] || 1;
                const currentUsage = usage[c] || 0;
                if (currentUsage >= limit) {
                    const matching = state.reservations.filter(r => r.date === dateStr && (r.products || [r.product]).some(rp => (productComponents[rp] || [rp]).includes(c)));
                    const hasConfirmed = matching.some(r => r.status === 'R');
                    if (hasConfirmed) {
                        isBooked = true;
                    } else {
                        isPending = true;
                    }
                }
            });
        });

        if (isBooked) return 'R';
        if (isPending) return 'P';
        return 'A';
    };

    const renderCalendar = (year, month) => {
        if (!calendarDaysGrid) return;
        calendarDaysGrid.innerHTML = '';
        syncCalendarSelectors();

        let firstDayIndex = new Date(year, month, 1).getDay();
        firstDayIndex = firstDayIndex === 0 ? 6 : firstDayIndex - 1;

        const totalDays = new Date(year, month + 1, 0).getDate();
        const prevMonthTotalDays = new Date(year, month, 0).getDate();

        // Rellenar días del mes anterior
        for (let i = firstDayIndex; i > 0; i--) {
            const cell = document.createElement('div');
            cell.className = 'day-cell disabled';
            cell.textContent = prevMonthTotalDays - i + 1;
            calendarDaysGrid.appendChild(cell);
        }

        // Rellenar días del mes actual
        for (let day = 1; day <= totalDays; day++) {
            const cell = document.createElement('div');
            cell.className = 'day-cell';
            cell.textContent = day;

            const dateStr = formatDateKey(year, month, day);

            if (isPastDate(year, month, day)) {
                cell.classList.add('disabled');
            } else {
                const status = getDateStatusForSelectedProducts(dateStr);

                if (status === 'R') {
                    cell.classList.add('booked');
                    cell.title = "No disponible (Reservado)";
                } else if (status === 'P') {
                    cell.classList.add('pending');
                    cell.title = "Pre-reserva pendiente (Amarillo)";
                } else {
                    cell.classList.add('available');
                    cell.title = "Disponible (Hacer clic para seleccionar)";
                }

                if (state.selectedDate && 
                    state.selectedDate.day === day && 
                    state.selectedDate.month === month && 
                    state.selectedDate.year === year) {
                    cell.classList.add('selected');
                }

                cell.addEventListener('click', () => {
                    if (cell.classList.contains('booked')) return;

                    const activeSelected = calendarDaysGrid.querySelector('.day-cell.selected');
                    if (activeSelected) activeSelected.classList.remove('selected');

                    cell.classList.add('selected');
                    state.selectedDate = { day, month, year };

                    const formattedDay = day.toString().padStart(2, '0');
                    const formattedMonth = (month + 1).toString().padStart(2, '0');
                    inputDate.value = `${formattedDay}/${formattedMonth}/${year}`;
                    
                    validateField(inputDate);

                    // Refrescar selección de productos con disponibilidad para esta fecha
                    renderFormProductsSelectionList();
                    // Limpiar selecciones del usuario que queden deshabilitadas para la nueva fecha elegida
                    cleanUnavailableSelections();
                    updateCatalogAvailability();
                });
            }

            calendarDaysGrid.appendChild(cell);
        }
        
        const totalGridCells = 42;
        const currentFilledCells = firstDayIndex + totalDays;
        const nextMonthDaysNeeded = totalGridCells - currentFilledCells;
        
        for (let i = 1; i <= nextMonthDaysNeeded; i++) {
            const cell = document.createElement('div');
            cell.className = 'day-cell disabled';
            cell.textContent = i;
            calendarDaysGrid.appendChild(cell);
        }
    };

    if (prevMonthBtn && nextMonthBtn) {
        prevMonthBtn.addEventListener('click', () => {
            state.currentMonth--;
            if (state.currentMonth < 0) {
                state.currentMonth = 11;
                state.currentYear--;
            }
            renderCalendar(state.currentYear, state.currentMonth);
        });

        nextMonthBtn.addEventListener('click', () => {
            state.currentMonth++;
            if (state.currentMonth > 11) {
                state.currentMonth = 0;
                state.currentYear++;
            }
            renderCalendar(state.currentYear, state.currentMonth);
        });
    }

    // --- 7. CONTROL DE DISPONIBILIDAD POR PRODUCTO & CATÁLOGO ---

    const getSelectedDateKey = () => {
        if (!state.selectedDate) return null;
        return formatDateKey(state.selectedDate.year, state.selectedDate.month, state.selectedDate.day);
    };

    // Deseleccionar productos que no estén disponibles al cambiar la fecha
    const cleanUnavailableSelections = () => {
        const dateKey = getSelectedDateKey();
        if (!dateKey) return;
        
        state.selectedProducts = state.selectedProducts.filter(pName => {
            const isAvailable = isProductAvailable(pName, dateKey);
            return isAvailable;
        });

        updateQuoteSummary();
    };

    // Renderizar listado de selección interactiva de productos
    const renderFormProductsSelectionList = () => {
        const container = document.getElementById('productsSelectionList');
        if (!container) return;

        const dateKey = getSelectedDateKey();
        container.innerHTML = '';

        const productNames = Object.keys(productsData);

        productNames.forEach(productName => {
            const pInfo = productsData[productName];
            const isAvailable = isProductAvailable(productName, dateKey);
            const isChecked = state.selectedProducts.includes(productName);

            const itemDiv = document.createElement('div');
            itemDiv.className = 'product-selection-item';

            let statusClass = 'status-available';
            let statusText = 'Disponible';

            if (dateKey) {
                if (!isAvailable) {
                    statusClass = 'status-booked';
                    statusText = '❌ No Disponible';
                } else {
                    const usage = getBaseUsageForDate(dateKey);
                    const comps = productComponents[productName] || [productName];
                    const hasPendingComp = comps.some(c => {
                        const currentUsage = usage[c] || 0;
                        if (currentUsage > 0) {
                            const matching = state.reservations.filter(r => r.date === dateKey && (r.products || [r.product]).some(rp => (productComponents[rp] || [rp]).includes(c)));
                            return matching.some(r => r.status === 'P');
                        }
                        return false;
                    });
                    if (hasPendingComp) {
                        statusClass = 'status-pending';
                        statusText = '⚠️ Pre-reserva';
                    }
                }
            } else {
                statusText = 'Selecciona una fecha';
                statusClass = 'status-available';
            }

            let imageHtml = '';
            if (pInfo.img && !pInfo.img.includes('placeholder') && pInfo.img !== '') {
                imageHtml = `<img src="${pInfo.img}" alt="${productName}" class="product-thumb" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">`;
            } else {
                imageHtml = `<img src="assets/non_existent.png" style="display:none;" class="product-thumb" onerror="this.nextElementSibling.style.display='flex';">`;
            }
            
            imageHtml += `
                <div class="product-thumb-placeholder" style="display:none;">
                    <span>${pInfo.icon || '🎁'}</span>
                </div>
            `;

            itemDiv.innerHTML = `
                <input type="checkbox" id="select_${productName.replace(/\s+/g, '_')}" name="selected_products" value="${productName}" class="product-checkbox" ${(!isAvailable && dateKey) ? 'disabled' : ''} ${isChecked ? 'checked' : ''}>
                <label for="select_${productName.replace(/\s+/g, '_')}" class="product-item-label">
                    ${imageHtml}
                    <div class="product-item-details">
                       <span class="product-item-name">${productName}</span>
                       <span class="product-item-price">$${formatCurrency(pInfo.price)}</span>
                    </div>
                    <span class="product-item-status ${statusClass}">${statusText}</span>
                </label>
            `;

            const checkbox = itemDiv.querySelector('input[type="checkbox"]');
            checkbox.addEventListener('change', (e) => {
                if (e.target.checked) {
                    if (!state.selectedProducts.includes(productName)) {
                        state.selectedProducts.push(productName);
                    }
                } else {
                    state.selectedProducts = state.selectedProducts.filter(p => p !== productName);
                }
                
                updateQuoteSummary();
                renderCalendar(state.currentYear, state.currentMonth);
                updateCatalogAvailability();
                
                // Validar campo de selección
                const productError = document.getElementById('bookingProductError');
                const formGroup = container.parentElement;
                if (state.selectedProducts.length > 0) {
                    formGroup.classList.remove('error');
                    formGroup.classList.add('success');
                    if (productError) {
                        productError.textContent = "✓ Correcto";
                        productError.style.display = "block";
                        productError.style.color = "var(--color-green-dark)";
                    }
                } else {
                    formGroup.classList.remove('success');
                    formGroup.classList.add('error');
                    if (productError) {
                        productError.textContent = "Debes seleccionar al menos un producto.";
                        productError.style.display = "block";
                        productError.style.color = "var(--color-red-dark)";
                    }
                }
            });

            container.appendChild(itemDiv);
        });
    };

    // Actualiza la disponibilidad en las tarjetas del catálogo
    const updateCatalogAvailability = () => {
        const dateKey = getSelectedDateKey();
        const catalogCards = document.querySelectorAll('.catalog-card');

        catalogCards.forEach(card => {
            const btn = card.querySelector('.book-now-btn');
            if (!btn) return;

            const productName = btn.getAttribute('data-product');
            const statusBadge = card.querySelector('.card-status');
            const isAvailable = isProductAvailable(productName, dateKey);

            if (dateKey) {
                if (!isAvailable) {
                    btn.setAttribute('disabled', 'true');
                    btn.classList.add('disabled');
                    btn.textContent = "No Disponible";
                    
                    if (statusBadge) {
                        statusBadge.className = "card-status status-booked";
                        statusBadge.textContent = "❌ No Disponible";
                    }
                } else {
                    btn.removeAttribute('disabled');
                    btn.classList.remove('disabled');
                    btn.textContent = "Reservar";

                    if (statusBadge) {
                        const usage = getBaseUsageForDate(dateKey);
                        const comps = productComponents[productName] || [productName];
                        const hasPendingComp = comps.some(c => {
                            const currentUsage = usage[c] || 0;
                            if (currentUsage > 0) {
                                const matching = state.reservations.filter(r => r.date === dateKey && (r.products || [r.product]).some(rp => (productComponents[rp] || [rp]).includes(c)));
                                return matching.some(r => r.status === 'P');
                            }
                            return false;
                        });

                        if (hasPendingComp) {
                            statusBadge.className = "card-status status-pending";
                            statusBadge.textContent = "⚠️ Pendiente";
                        } else {
                            statusBadge.className = "card-status status-available";
                            statusBadge.textContent = "Disponible";
                        }
                    }
                }
            } else {
                btn.removeAttribute('disabled');
                btn.classList.remove('disabled');
                btn.textContent = "Reservar";

                if (statusBadge) {
                    if (productName.includes('+') || productName.includes('Sol') || productName.includes('Doble') || productName.includes('Kid') || productName.includes('Castillo')) {
                        statusBadge.className = "card-status status-available";
                        statusBadge.textContent = productName.startsWith("Tobogán Sol +") || productName.startsWith("Tobogán Doble +") || productName.startsWith("Castillo +") ? "¡Oferta!" : "Disponible";
                    } else {
                        statusBadge.className = "card-status status-available";
                        statusBadge.textContent = "Disponible";
                    }
                }
            }
        });
    };

    // --- 8. COTIZADOR Y RESUMEN EN TIEMPO REAL ---
    const getElectronicsPackPrice = (count) => {
        const packPrices = {
            1: 30000,
            2: 55000,
            3: 70000,
            4: 90000,
            5: 110000,
            6: 120000,
            7: 130000,
            8: 140000
        };
        if (count <= 0) return 0;
        if (count >= 8) return packPrices[8];
        return packPrices[count] || (count * 30000);
    };

    const calculateTotalPrice = (selectedList) => {
        let total = 0;
        let electronicsCount = 0;
        
        selectedList.forEach(pName => {
            const pInfo = productsData[pName];
            if (!pInfo) return;
            if (pInfo.category === 'electronicos') {
                electronicsCount++;
            } else {
                total += pInfo.price;
            }
        });

        total += getElectronicsPackPrice(electronicsCount);
        return { total, electronicsCount };
    };

    function formatCurrency(number) {
        return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }

    const updateQuoteSummary = () => {
        const summaryCard = document.getElementById('quoteSummary');
        const summaryItemsContainer = document.getElementById('quoteSummaryItems');
        const totalContainer = document.getElementById('summaryProdTotal');
        const extraMsgContainer = document.getElementById('summaryExtraMsg');

        if (!summaryCard || !summaryItemsContainer || !totalContainer) return;

        const selectedList = state.selectedProducts;

        if (selectedList.length === 0) {
            summaryCard.style.display = 'none';
            return;
        }

        summaryItemsContainer.innerHTML = '';
        const { total, electronicsCount } = calculateTotalPrice(selectedList);

        selectedList.forEach(pName => {
            const pInfo = productsData[pName];
            if (!pInfo) return;

            const row = document.createElement('div');
            row.className = 'summary-line summary-item-row';
            
            if (pInfo.category === 'electronicos') {
                row.innerHTML = `
                    <span>🎮 ${pName} <small style="color:var(--color-orange); font-weight:bold;">(Pack Electrónico)</small></span>
                    <span>$30.000</span>
                `;
            } else {
                row.innerHTML = `
                    <span>${pInfo.category === 'inflables' ? '🏰' : pInfo.category === 'mobiliario' ? '🪑' : '🎁'} ${pName}</span>
                    <span>$${formatCurrency(pInfo.price)}</span>
                `;
            }
            summaryItemsContainer.appendChild(row);
        });

        if (electronicsCount > 1) {
            const electronicsSumValue = electronicsCount * 30000;
            const packPriceValue = getElectronicsPackPrice(electronicsCount);
            const discountValue = electronicsSumValue - packPriceValue;

            if (discountValue > 0) {
                const discountRow = document.createElement('div');
                discountRow.className = 'summary-line summary-item-row';
                discountRow.style.color = 'var(--color-green-dark)';
                discountRow.innerHTML = `
                    <span>✨ Descuento Pack Electrónicos (x${electronicsCount})</span>
                    <span>-$${formatCurrency(discountValue)}</span>
                `;
                summaryItemsContainer.appendChild(discountRow);
            }
        }

        totalContainer.textContent = `$${formatCurrency(total)}`;
        
        if (electronicsCount > 0 && extraMsgContainer) {
            extraMsgContainer.textContent = "Traslado se cotiza por separado.";
            extraMsgContainer.style.display = 'block';
        } else if (extraMsgContainer) {
            extraMsgContainer.style.display = 'none';
        }

        summaryCard.style.display = 'block';
    };


    // --- 9. FORM VALIDATION & BOOKING SYSTEM ---
    const bookingForm = document.getElementById('bookingForm');
    const inputName = document.getElementById('bookingName');
    const inputPhone = document.getElementById('bookingPhone');
    const inputEmail = document.getElementById('bookingEmail');
    const inputAddress = document.getElementById('bookingAddress');

    const validators = {
        name: (value) => {
            if (value.trim().length < 4) return "El nombre debe tener al menos 4 caracteres.";
            const regex = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
            if (!regex.test(value)) return "El nombre solo debe contener letras.";
            return null;
        },
        phone: (value) => {
            const cleanVal = value.replace(/\s/g, '').replace(/\+/g, '');
            if (!value.trim()) return "El teléfono es obligatorio.";
            if (cleanVal.length < 8 || cleanVal.length > 12) return "Número no válido. Debe tener entre 8 y 12 dígitos.";
            return null;
        },
        email: (value) => {
            if (!value.trim()) return null; // Correo opcional
            const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!regex.test(value)) return "Ingresa un correo electrónico válido.";
            return null;
        },
        date: (value) => {
            if (!value) return "Por favor, selecciona una fecha disponible en el calendario.";
            return null;
        },
        address: (value) => {
            if (value.trim().length < 10) return "La dirección de entrega debe tener al menos 10 caracteres.";
            return null;
        }
    };

    const validateField = (input) => {
        const fieldName = input.name;
        const value = input.value;
        const formGroup = input.parentElement;
        const feedback = formGroup.querySelector('.feedback-msg');
        
        if (!validators[fieldName]) return true;

        const errorMessage = validators[fieldName](value);

        if (errorMessage) {
            formGroup.classList.remove('success');
            formGroup.classList.add('error');
            if (feedback) feedback.textContent = errorMessage;
            return false;
        } else {
            formGroup.classList.remove('error');
            formGroup.classList.add('success');
            if (feedback) feedback.textContent = "✓ Campo correcto";
            return true;
        }
    };

    [inputName, inputPhone, inputEmail, inputAddress, inputDate].forEach(input => {
        if (input) {
            input.addEventListener('input', () => validateField(input));
            input.addEventListener('change', () => validateField(input));
            input.addEventListener('blur', () => validateField(input));
        }
    });

    // Manejar clics de los botones "Reservar" en las tarjetas del catálogo
    const bookNowBtns = document.querySelectorAll('.book-now-btn');
    bookNowBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (btn.classList.contains('disabled') || btn.hasAttribute('disabled')) {
                return;
            }

            const productName = btn.getAttribute('data-product');
            const dateKey = getSelectedDateKey();

            // Si hay una fecha seleccionada y el producto no está disponible en esa fecha, advertir al usuario
            if (dateKey && !isProductAvailable(productName, dateKey)) {
                alert(`Lo sentimos, el producto "${productName}" no está disponible para la fecha seleccionada (${inputDate.value}). Por favor, elige otra fecha.`);
                return;
            }

            if (!state.selectedProducts.includes(productName)) {
                state.selectedProducts.push(productName);
            }

            // Seleccionar el checkbox correspondiente visualmente
            const checkboxId = `select_${productName.replace(/\s+/g, '_')}`;
            const checkbox = document.getElementById(checkboxId);
            if (checkbox) {
                checkbox.checked = true;
            }

            updateQuoteSummary();
            renderCalendar(state.currentYear, state.currentMonth);
            updateCatalogAvailability();

            // Hacer focus / validación de productos
            const productError = document.getElementById('bookingProductError');
            const productGroup = document.getElementById('productsSelectionList').parentElement;
            productGroup.classList.remove('error');
            productGroup.classList.add('success');
            if (productError) {
                productError.textContent = "✓ Correcto";
                productError.style.display = "block";
                productError.style.color = "var(--color-green-dark)";
            }
            
            // Hacer scroll hasta el formulario
            const targetSection = document.getElementById('reservas');
            if (targetSection) {
                targetSection.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });


    // --- 10. SUCCESS CONFIRMATION MODAL, CONFETTI & SUBMIT TO GAS + WHATSAPP ---
    const modal = document.getElementById('confirmationModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    
    const summaryName = document.getElementById('summaryName');
    const summaryDate = document.getElementById('summaryDate');
    const summaryAddress = document.getElementById('summaryAddress');
    const summaryService = document.getElementById('summaryService');
    const confettiContainer = document.getElementById('confettiContainer');

    const triggerConfetti = () => {
        if (!confettiContainer) return;
        confettiContainer.innerHTML = '';
        
        const colors = ['#1E56A0', '#FFD200', '#F3811E', '#4CAF50', '#E91E63', '#9C27B0'];
        
        for (let i = 0; i < 60; i++) {
            const piece = document.createElement('div');
            piece.className = 'confetti-piece';
            
            const randomColor = colors[Math.floor(Math.random() * colors.length)];
            const randomLeft = Math.random() * 100;
            const randomDelay = Math.random() * 0.8;
            const randomDuration = Math.random() * 1.5 + 1;
            const randomSize = Math.random() * 6 + 6;
            
            piece.style.backgroundColor = randomColor;
            piece.style.left = `${randomLeft}%`;
            piece.style.animationDelay = `${randomDelay}s`;
            piece.style.animationDuration = `${randomDuration}s`;
            piece.style.width = `${randomSize}px`;
            piece.style.height = `${randomSize}px`;
            piece.style.transform = `rotate(${Math.random() * 360}deg)`;
            
            confettiContainer.appendChild(piece);
        }
    };

    if (bookingForm) {
        bookingForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            // Validar todos los campos del formulario
            const isNameValid = validateField(inputName);
            const isPhoneValid = validateField(inputPhone);
            const isEmailValid = validateField(inputEmail);
            const isDateValid = validateField(inputDate);
            const isAddressValid = validateField(inputAddress);
            const isProductValid = state.selectedProducts.length > 0;
            
            const productError = document.getElementById('bookingProductError');
            const productGroup = document.getElementById('productsSelectionList').parentElement;
            if (!isProductValid) {
                productGroup.classList.remove('success');
                productGroup.classList.add('error');
                if (productError) {
                    productError.textContent = "Debes seleccionar al menos un producto.";
                    productError.style.display = "block";
                    productError.style.color = "var(--color-red-dark)";
                }
            } else {
                productGroup.classList.remove('error');
                productGroup.classList.add('success');
            }
            
            if (isNameValid && isPhoneValid && isEmailValid && isDateValid && isAddressValid && isProductValid) {
                
                const name = inputName.value;
                const phone = inputPhone.value;
                const email = inputEmail.value || "";
                const date = inputDate.value;
                const address = inputAddress.value;
                
                const { total: totalCalculated } = calculateTotalPrice(state.selectedProducts);

                const submitBtn = bookingForm.querySelector('button[type="submit"]');
                const origBtnText = submitBtn.textContent;
                submitBtn.disabled = true;
                submitBtn.textContent = "Procesando Reserva...";

                const bookingData = {
                    name,
                    phone,
                    email: email || 'No especificado',
                    date,
                    address,
                    products: state.selectedProducts,
                    total: formatCurrency(totalCalculated)
                };

                const proceedToWhatsApp = () => {
                    const productsFormattedText = state.selectedProducts.map(p => `- ${p}`).join("\n");
                    const emailFormatted = email ? email : "No especificado";

                    const message = `Hola Inflalandia Party.
Solicito cotización para la siguiente reserva.

Nombre: ${name}
Teléfono: ${phone}
Correo: ${emailFormatted}
Dirección: ${address}
Fecha: ${date}

Productos seleccionados:
${productsFormattedText}

Total estimado:
$${formatCurrency(totalCalculated)}

Quedo atento a la confirmación.`;

                    const whatsappUrl = `https://wa.me/56963743358?text=${encodeURIComponent(message)}`;
                    
                    window.open(whatsappUrl, '_blank');

                    // Llenar datos de éxito en el Modal
                    summaryName.textContent = name;
                    summaryDate.textContent = date;
                    summaryAddress.textContent = address;
                    summaryService.textContent = `${state.selectedProducts.join(", ")} - Total: $${formatCurrency(totalCalculated)}`;

                    modal.classList.add('open');
                    document.body.style.overflow = 'hidden';
                    triggerConfetti();

                    bookingForm.reset();
                    state.selectedDate = null;
                    state.selectedProducts = [];
                    
                    const quoteSummary = document.getElementById('quoteSummary');
                    if (quoteSummary) quoteSummary.style.display = 'none';

                    [inputName, inputPhone, inputEmail, inputAddress, inputDate].forEach(inp => {
                        inp.parentElement.classList.remove('success', 'error');
                    });
                    productGroup.classList.remove('success', 'error');
                    if (productError) productError.style.display = 'none';

                    submitBtn.disabled = false;
                    submitBtn.textContent = origBtnText;

                    loadAvailabilityData();
                };

                // Intentar registro en Google Calendar a través de Apps Script
                if (APPS_SCRIPT_URL && APPS_SCRIPT_URL.trim() !== "" && !APPS_SCRIPT_URL.startsWith("URL_")) {
                    try {
                        const response = await fetch(APPS_SCRIPT_URL, {
                            method: 'POST',
                            mode: 'no-cors',
                            headers: {
                                'Content-Type': 'text/plain'
                            },
                            body: JSON.stringify(bookingData)
                        });
                        console.log("Petición de registro en Calendar enviada a Apps Script.");
                        proceedToWhatsApp();
                    } catch (error) {
                        console.error("Error al registrar en Google Apps Script, procediendo a WhatsApp igualmente:", error);
                        proceedToWhatsApp();
                    }
                } else {
                    console.log("No se detectó APPS_SCRIPT_URL. Procediendo directamente a WhatsApp.");
                    proceedToWhatsApp();
                }

            } else {
                const firstError = document.querySelector('.form-group.error input, .form-group.error select');
                if (firstError) {
                    firstError.focus();
                }
            }
        });
    }

    if (closeModalBtn && modal) {
        closeModalBtn.addEventListener('click', () => {
            modal.classList.remove('open');
            document.body.style.overflow = '';
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('open');
                document.body.style.overflow = '';
            }
        });
    }


    // --- 11. INICIALIZACIÓN ---
    initCalendarSelectors();
    loadAvailabilityData(); // Descarga la disponibilidad en tiempo real

});
