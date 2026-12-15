document.addEventListener("DOMContentLoaded", () => {
    // =========================================
    // 1. DATOS INICIALES Y ESTADO GLOBAL
    // =========================================
    const ADMIN_EMAIL = "admin@dtech.com";
    const ADMIN_PASS = "Dtech2026";
    const WHATSAPP_NUMBER = "593962585121";

    const DEFAULT_PRODUCTS = [
        {
            id: "prod-1",
            name: "SSD NVMe M.2 1TB PCIe 4.0",
            price: 68.00,
            stock: 6,
            category: "Hardware",
            image: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=800&q=80",
            desc: "Unidad de estado sólido de alta velocidad para actualización de laptops y PC. Incluye instalación opcional."
        },
        {
            id: "prod-2",
            name: "Interruptor Inteligente Wi-Fi Touch (2 Canales)",
            price: 24.50,
            stock: 10,
            category: "Domótica",
            image: "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80",
            desc: "Compatible con Alexa, Google Home y app móvil. Panel de vidrio templado con control remoto."
        },
        {
            id: "prod-3",
            name: "Licencia Windows 11 Pro + Office 2021 Pro Plus",
            price: 29.00,
            stock: 25,
            category: "Software",
            image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
            desc: "Activación original permanente con soporte remoto incluido para instalación."
        },
        {
            id: "prod-4",
            name: "Memoria RAM DDR4 16GB 3200MHz Laptop",
            price: 42.00,
            stock: 8,
            category: "Hardware",
            image: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=800&q=80",
            desc: "Módulo SODIMM de alto rendimiento para multitarea fluida y mejora de rendimiento."
        }
    ];

    function getProducts() {
        const stored = localStorage.getItem("dtech_products");
        if (!stored) {
            localStorage.setItem("dtech_products", JSON.stringify(DEFAULT_PRODUCTS));
            return DEFAULT_PRODUCTS;
        }
        return JSON.parse(stored);
    }

    function saveProducts(products) {
        localStorage.setItem("dtech_products", JSON.stringify(products));
    }

    function getCurrentUser() {
        const user = localStorage.getItem("dtech_current_user");
        return user ? JSON.parse(user) : null;
    }

    function getCart() {
        const cart = localStorage.getItem("dtech_cart");
        return cart ? JSON.parse(cart) : [];
    }

    function saveCart(cart) {
        localStorage.setItem("dtech_cart", JSON.stringify(cart));
        updateCartBadge();
    }

    function showToast(message) {
        const toast = document.getElementById("toastNotification");
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add("show");
        setTimeout(() => toast.classList.remove("show"), 3200);
    }

    // =========================================
    // 2. NAVEGACIÓN, MENÚ MÓVIL Y SESIÓN EN HEADER
    // =========================================
    const navbar = document.getElementById("navbar");
    if (navbar && !navbar.classList.contains("scrolled")) {
        window.addEventListener("scroll", () => {
            if (window.scrollY > 50) navbar.classList.add("scrolled");
            else navbar.classList.remove("scrolled");
        });
    }

    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");
    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            navLinks.classList.toggle("open");
        });
    }

    function updateAuthUI() {
        const user = getCurrentUser();
        const authNavBtn = document.getElementById("authNavBtn");
        const mobileAuthLink = document.getElementById("mobileAuthLink");
        if (user) {
            const label = user.role === "admin" ? "Panel Admin" : user.name.split(" ")[0];
            if (authNavBtn) authNavBtn.textContent = label;
            if (mobileAuthLink) mobileAuthLink.textContent = label;
        }
    }

    function updateCartBadge() {
        const cart = getCart();
        const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
        document.querySelectorAll("#navCartCount").forEach(el => el.textContent = totalQty);
    }

    updateAuthUI();
    updateCartBadge();

    // =========================================
    // 3. CARRUSEL HERO Y SCROLL REVEAL
    // =========================================
    const slides = document.querySelectorAll(".slide");
    const dots = document.querySelectorAll(".dot");
    const prevBtn = document.querySelector(".prev");
    const nextBtn = document.querySelector(".next");
    let currentSlide = 0;
    let slideInterval;

    if (slides.length > 0) {
        function showSlide(index) {
            slides.forEach((s) => s.classList.remove("active"));
            dots.forEach((d) => d.classList.remove("active"));
            currentSlide = (index + slides.length) % slides.length;
            slides[currentSlide].classList.add("active");
            dots[currentSlide].classList.add("active");
        }
        function startAutoSlide() {
            slideInterval = setInterval(() => showSlide(currentSlide + 1), 6000);
        }
        nextBtn?.addEventListener("click", () => { showSlide(currentSlide + 1); clearInterval(slideInterval); startAutoSlide(); });
        prevBtn?.addEventListener("click", () => { showSlide(currentSlide - 1); clearInterval(slideInterval); startAutoSlide(); });
        dots.forEach((dot) => {
            dot.addEventListener("click", (e) => {
                showSlide(parseInt(e.target.getAttribute("data-slide")));
                clearInterval(slideInterval);
                startAutoSlide();
            });
        });
        startAutoSlide();
    }

    const reveals = document.querySelectorAll(".reveal");
    if (reveals.length > 0) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) entry.target.classList.add("active");
            });
        }, { threshold: 0.12 });
        reveals.forEach((el) => observer.observe(el));
    }

    // =========================================
    // 4. LÓGICA DE TIENDA EN LÍNEA (tienda.html)
    // =========================================
    const productsGrid = document.getElementById("productsGrid");
    if (productsGrid) {
        const user = getCurrentUser();
        const storeUserBanner = document.getElementById("storeUserBanner");
        if (user && storeUserBanner) {
            storeUserBanner.innerHTML = `Conectado como <strong>${user.name}</strong> (${user.email}) — Ya puedes agregar artículos y generar tu orden.`;
        }

        let selectedCategory = "Todos";
        let searchQuery = "";

        function renderStore() {
            const products = getProducts();
            const filtered = products.filter(p => {
                const matchCat = selectedCategory === "Todos" || p.category === selectedCategory;
                const matchSearch = p.name.toLowerCase().includes(searchQuery) || p.desc.toLowerCase().includes(searchQuery);
                return matchCat && matchSearch;
            });

            if (filtered.length === 0) {
                productsGrid.innerHTML = `<p style="color: var(--text-muted); grid-column: 1/-1; text-align: center;">No se encontraron productos con ese criterio.</p>`;
                return;
            }

            productsGrid.innerHTML = filtered.map(p => `
                <article class="product-card">
                    <img src="${p.image || 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80'}" alt="${p.name}" class="product-img">
                    <div class="product-body">
                        <div class="product-meta">
                            <span class="card-badge" style="margin:0;">${p.category}</span>
                            <span class="product-stock ${p.stock <= 0 ? 'out' : ''}">
                                ${p.stock > 0 ? `Stock: ${p.stock}` : 'Agotado'}
                            </span>
                        </div>
                        <h3>${p.name}</h3>
                        <p>${p.desc}</p>
                        <div class="product-footer">
                            <span class="product-price">$${Number(p.price).toFixed(2)}</span>
                            <button class="btn-add-cart" data-id="${p.id}" ${p.stock <= 0 ? 'disabled style="opacity:0.4;cursor:not-allowed;"' : ''}>
                                <span class="material-symbols-outlined" style="font-size:18px;">add_shopping_cart</span>
                                Agregar
                            </button>
                        </div>
                    </div>
                </article>
            `).join("");

            document.querySelectorAll(".btn-add-cart").forEach(btn => {
                btn.addEventListener("click", () => handleAddToCart(btn.getAttribute("data-id")));
            });
        }

        function handleAddToCart(productId) {
            const activeUser = getCurrentUser();
            if (!activeUser) {
                showToast("Debes iniciar sesión para comprar. Redirigiendo...");
                setTimeout(() => { window.location.href = "login.html"; }, 1200);
                return;
            }

            const products = getProducts();
            const product = products.find(p => p.id === productId);
            if (!product || product.stock <= 0) return;

            const cart = getCart();
            const existing = cart.find(item => item.id === productId);
            if (existing) {
                if (existing.qty < product.stock) {
                    existing.qty += 1;
                } else {
                    showToast("Has alcanzado el stock máximo disponible.");
                    return;
                }
            } else {
                cart.push({ id: product.id, name: product.name, price: Number(product.price), qty: 1 });
            }

            saveCart(cart);
            renderCart();
            showToast(`"${product.name}" agregado al carrito.`);
        }

        // Filtros y búsqueda
        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                selectedCategory = btn.getAttribute("data-category");
                renderStore();
            });
        });

        document.getElementById("storeSearchInput")?.addEventListener("input", (e) => {
            searchQuery = e.target.value.toLowerCase().trim();
            renderStore();
        });

        // Carrito lateral
        const cartDrawer = document.getElementById("cartDrawer");
        const cartOverlay = document.getElementById("cartOverlay");
        const openCartBtn = document.getElementById("openCartBtn");
        const closeCartBtn = document.getElementById("closeCartBtn");

        function toggleCart(open) {
            cartDrawer?.classList.toggle("open", open);
            cartOverlay?.classList.toggle("open", open);
            if (open) renderCart();
        }

        openCartBtn?.addEventListener("click", () => toggleCart(true));
        closeCartBtn?.addEventListener("click", () => toggleCart(false));
        cartOverlay?.addEventListener("click", () => toggleCart(false));

        function renderCart() {
            const container = document.getElementById("cartItemsContainer");
            const totalEl = document.getElementById("cartTotalAmount");
            if (!container || !totalEl) return;

            const cart = getCart();
            if (cart.length === 0) {
                container.innerHTML = `<p style="color: var(--text-muted); text-align:center; margin-top:2rem;">Tu carrito está vacío.</p>`;
                totalEl.textContent = "$0.00";
                return;
            }

            let total = 0;
            container.innerHTML = cart.map((item, idx) => {
                total += item.price * item.qty;
                return `
                    <div class="cart-item">
                        <div>
                            <strong style="display:block; font-size:0.95rem;">${item.name}</strong>
                            <span style="color: var(--accent-bright); font-size:0.85rem;">$${item.price.toFixed(2)} x ${item.qty}</span>
                        </div>
                        <button class="btn-sm btn-del" data-idx="${idx}">Quitar</button>
                    </div>
                `;
            }).join("");

            totalEl.textContent = `$${total.toFixed(2)}`;

            container.querySelectorAll(".btn-del").forEach(btn => {
                btn.addEventListener("click", () => {
                    const idx = parseInt(btn.getAttribute("data-idx"));
                    const updated = getCart();
                    updated.splice(idx, 1);
                    saveCart(updated);
                    renderCart();
                });
            });
        }

        document.getElementById("checkoutWhatsappBtn")?.addEventListener("click", () => {
            const activeUser = getCurrentUser();
            if (!activeUser) {
                window.location.href = "login.html";
                return;
            }
            const cart = getCart();
            if (cart.length === 0) {
                showToast("Agrega al menos un producto al carrito.");
                return;
            }

            let total = 0;
            const lines = cart.map(item => {
                const sub = item.price * item.qty;
                total += sub;
                return `- ${item.qty}x ${item.name} ($${sub.toFixed(2)})`;
            }).join("%0A");

            const msg = `Hola D-Tech Media Solutions, soy *${activeUser.name}* (${activeUser.email}). Quisiera realizar el siguiente pedido:%0A%0A${lines}%0A%0A*Total estimado: $${total.toFixed(2)}*`;
            window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank");
        });

        renderStore();
    }

    // =========================================
    // 5. LOGIN, REGISTRO Y MODO ADMINISTRADOR (login.html)
    // =========================================
    const authFormsContainer = document.getElementById("authFormsContainer");
    const userDashboard = document.getElementById("userDashboard");

    if (authFormsContainer && userDashboard) {
        const tabLogin = document.getElementById("tabLogin");
        const tabRegister = document.getElementById("tabRegister");
        const loginForm = document.getElementById("loginForm");
        const registerForm = document.getElementById("registerForm");

        tabLogin.addEventListener("click", () => {
            tabLogin.classList.add("active");
            tabRegister.classList.remove("active");
            loginForm.classList.remove("hidden");
            registerForm.classList.add("hidden");
        });

        tabRegister.addEventListener("click", () => {
            tabRegister.classList.add("active");
            tabLogin.classList.remove("active");
            registerForm.classList.remove("hidden");
            loginForm.classList.add("hidden");
        });

        // Registro de nuevo cliente
        registerForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("regName").value.trim();
            const phone = document.getElementById("regPhone").value.trim();
            const email = document.getElementById("regEmail").value.trim().toLowerCase();
            const password = document.getElementById("regPassword").value;

            const users = JSON.parse(localStorage.getItem("dtech_users") || "[]");
            if (users.some(u => u.email === email) || email === ADMIN_EMAIL) {
                showToast("Ese correo ya está registrado.");
                return;
            }

            const newUser = { name, phone, email, password, role: "client" };
            users.push(newUser);
            localStorage.setItem("dtech_users", JSON.stringify(users));
            localStorage.setItem("dtech_current_user", JSON.stringify(newUser));
            showToast("Cuenta creada con éxito.");
            renderAccountView();
        });

        // Inicio de sesión (Cliente o Admin)
        loginForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const email = document.getElementById("loginEmail").value.trim().toLowerCase();
            const password = document.getElementById("loginPassword").value;

            if ((email === ADMIN_EMAIL || email === "aldas.dillan.da@gmail.com") && password === ADMIN_PASS) {
                const adminSession = { name: "Dillan Aldás (Admin)", email, role: "admin" };
                localStorage.setItem("dtech_current_user", JSON.stringify(adminSession));
                showToast("Bienvenido al Modo Administrador.");
                renderAccountView();
                return;
            }

            const users = JSON.parse(localStorage.getItem("dtech_users") || "[]");
            const found = users.find(u => u.email === email && u.password === password);
            if (!found) {
                showToast("Correo o contraseña incorrectos.");
                return;
            }

            localStorage.setItem("dtech_current_user", JSON.stringify(found));
            showToast(`Bienvenido, ${found.name}.`);
            renderAccountView();
        });

        document.getElementById("logoutBtn").addEventListener("click", () => {
            localStorage.removeItem("dtech_current_user");
            showToast("Sesión cerrada.");
            renderAccountView();
        });

        function renderAccountView() {
            updateAuthUI();
            const user = getCurrentUser();
            if (!user) {
                authFormsContainer.classList.remove("hidden");
                userDashboard.classList.add("hidden");
                return;
            }

            authFormsContainer.classList.add("hidden");
            userDashboard.classList.remove("hidden");
            document.getElementById("welcomeUserTitle").textContent = `Hola, ${user.name}`;
            document.getElementById("welcomeUserEmail").textContent = user.email;
            document.getElementById("userRoleBadge").textContent = user.role === "admin" ? "ADMINISTRADOR" : "CLIENTE VERIFICADO";

            const adminPanel = document.getElementById("adminPanelSection");
            if (user.role === "admin") {
                adminPanel.classList.remove("hidden");
                renderAdminInventory();
            } else {
                adminPanel.classList.add("hidden");
            }
        }

        // Gestión de Productos (Administrador)
        const productAdminForm = document.getElementById("productAdminForm");
        const prodImageFile = document.getElementById("prodImageFile");
        let uploadedImageBase64 = "";

        prodImageFile?.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => { uploadedImageBase64 = reader.result; };
            reader.readAsDataURL(file);
        });

        productAdminForm?.addEventListener("submit", (e) => {
            e.preventDefault();
            const editId = document.getElementById("editProductId").value;
            const name = document.getElementById("prodName").value.trim();
            const price = parseFloat(document.getElementById("prodPrice").value);
            const stock = parseInt(document.getElementById("prodStock").value);
            const category = document.getElementById("prodCategory").value;
            const imageUrl = document.getElementById("prodImage").value.trim();
            const desc = document.getElementById("prodDesc").value.trim();

            const finalImage = uploadedImageBase64 || imageUrl || "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80";
            const products = getProducts();

            if (editId) {
                const idx = products.findIndex(p => p.id === editId);
                if (idx !== -1) {
                    products[idx] = { ...products[idx], name, price, stock, category, image: finalImage, desc };
                }
                showToast("Producto actualizado.");
            } else {
                products.unshift({
                    id: "prod-" + Date.now(),
                    name,
                    price,
                    stock,
                    category,
                    image: finalImage,
                    desc
                });
                showToast("Producto publicado en la tienda.");
            }

            saveProducts(products);
            resetAdminForm();
            renderAdminInventory();
        });

        function resetAdminForm() {
            productAdminForm.reset();
            document.getElementById("editProductId").value = "";
            document.getElementById("productFormTitle").textContent = "Publicar Nuevo Producto";
            document.getElementById("cancelEditBtn").classList.add("hidden");
            uploadedImageBase64 = "";
        }

        document.getElementById("cancelEditBtn")?.addEventListener("click", resetAdminForm);

        function renderAdminInventory() {
            const list = document.getElementById("adminProductsList");
            const countEl = document.getElementById("adminProductCount");
            const products = getProducts();
            countEl.textContent = products.length;

            list.innerHTML = products.map(p => `
                <div class="admin-product-row">
                    <div>
                        <strong style="display:block;">${p.name}</strong>
                        <span style="font-size:0.82rem; color: var(--text-muted);">${p.category} • $${Number(p.price).toFixed(2)} • Stock: ${p.stock}</span>
                    </div>
                    <div class="admin-row-actions">
                        <button class="btn-sm btn-edit" data-id="${p.id}">Editar</button>
                        <button class="btn-sm btn-del" data-id="${p.id}">Borrar</button>
                    </div>
                </div>
            `).join("");

            list.querySelectorAll(".btn-edit").forEach(btn => {
                btn.addEventListener("click", () => {
                    const prod = getProducts().find(p => p.id === btn.getAttribute("data-id"));
                    if (!prod) return;
                    document.getElementById("editProductId").value = prod.id;
                    document.getElementById("prodName").value = prod.name;
                    document.getElementById("prodPrice").value = prod.price;
                    document.getElementById("prodStock").value = prod.stock;
                    document.getElementById("prodCategory").value = prod.category;
                    document.getElementById("prodImage").value = prod.image.startsWith("data:") ? "" : prod.image;
                    document.getElementById("prodDesc").value = prod.desc;
                    document.getElementById("productFormTitle").textContent = "Editando Producto";
                    document.getElementById("cancelEditBtn").classList.remove("hidden");
                });
            });

            list.querySelectorAll(".btn-del").forEach(btn => {
                btn.addEventListener("click", () => {
                    const updated = getProducts().filter(p => p.id !== btn.getAttribute("data-id"));
                    saveProducts(updated);
                    renderAdminInventory();
                    showToast("Producto eliminado.");
                });
            });
        }

        renderAccountView();
    }
});