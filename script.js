document.addEventListener("DOMContentLoaded", () => {
    // =========================================
    // 1. INICIALIZACIÓN DE FIREBASE
    // =========================================
    const firebaseConfig = {
        apiKey: "AIzaSyB1LWmHvPzUTJS0_WyYYgahfbvor0gIhKM",
        authDomain: "d-tech-media-solutions.firebaseapp.com",
        projectId: "d-tech-media-solutions",
        storageBucket: "d-tech-media-solutions.firebasestorage.app",
        messagingSenderId: "600545708326",
        appId: "1:600545708326:web:f1eeaea6f0642e227ad9e7",
        measurementId: "G-CXMQ5MY034"
    };

    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }

    const auth = firebase.auth();
    const db = firebase.firestore();

    const ADMIN_EMAIL = "aldas.dillan.da@gmail.com";
    const WHATSAPP_NUMBER = "593962585121";

    let currentUser = null;
    let allProducts = [];

    // =========================================
    // 2. UTILIDADES (TOAST Y CARRITO LOCAL)
    // =========================================
    function showToast(message) {
        const toast = document.getElementById("toastNotification");
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add("show");
        setTimeout(() => toast.classList.remove("show"), 3400);
    }

    function getCart() {
        const cart = localStorage.getItem("dtech_cart");
        return cart ? JSON.parse(cart) : [];
    }

    function saveCart(cart) {
        localStorage.setItem("dtech_cart", JSON.stringify(cart));
        updateCartBadge();
    }

    function updateCartBadge() {
        const totalQty = getCart().reduce((sum, item) => sum + item.qty, 0);
        document.querySelectorAll("#navCartCount").forEach(el => el.textContent = totalQty);
    }

    updateCartBadge();

    // =========================================
    // 3. NAVEGACIÓN, MENÚ MÓVIL Y ANIMACIONES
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

    // Carrusel Hero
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

    // Scroll Reveal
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
    // 4. ESTADO DE AUTENTICACIÓN EN TIEMPO REAL
    // =========================================
    auth.onAuthStateChanged((user) => {
        currentUser = user;
        const authNavBtn = document.getElementById("authNavBtn");
        const mobileAuthLink = document.getElementById("mobileAuthLink");
        const storeUserBanner = document.getElementById("storeUserBanner");

        if (user) {
            const isAdmin = user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
            const displayName = user.displayName || (isAdmin ? "Dillan (Admin)" : user.email.split("@")[0]);
            const label = isAdmin ? "Panel Admin" : displayName.split(" ")[0];

            if (authNavBtn) authNavBtn.textContent = label;
            if (mobileAuthLink) mobileAuthLink.textContent = label;
            if (storeUserBanner) {
                storeUserBanner.innerHTML = `Conectado como <strong>${displayName}</strong> (${user.email}) — Ya puedes agregar productos y generar tu orden.`;
            }
        } else {
            if (authNavBtn) authNavBtn.textContent = "Ingresar";
            if (mobileAuthLink) mobileAuthLink.textContent = "Iniciar Sesión";
            if (storeUserBanner) {
                storeUserBanner.textContent = "Inicia sesión con tu cuenta de cliente para agregar productos al carrito y generar tu orden.";
            }
        }

        // Si estamos en login.html, actualiza la vista del dashboard
        if (document.getElementById("authFormsContainer")) {
            renderAccountView();
        }
    });

    // =========================================
    // 5. TIENDA EN LÍNEA CON FIRESTORE (tienda.html)
    // =========================================
    const productsGrid = document.getElementById("productsGrid");
    if (productsGrid) {
        let selectedCategory = "Todos";
        let searchQuery = "";

        productsGrid.innerHTML = `<p style="color: var(--text-muted); grid-column: 1/-1; text-align: center;">Cargando catálogo desde la nube...</p>`;

        // Escucha en tiempo real de la colección 'productos'
        db.collection("productos").orderBy("createdAt", "desc").onSnapshot((snapshot) => {
            allProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            renderStore();
        }, (error) => {
            console.error("Error leyendo productos:", error);
            productsGrid.innerHTML = `<p style="color: #f87171; grid-column: 1/-1; text-align: center;">Error al cargar el catálogo. Verifica las reglas de Firestore.</p>`;
        });

        function renderStore() {
            const filtered = allProducts.filter(p => {
                const matchCat = selectedCategory === "Todos" || p.category === selectedCategory;
                const matchSearch = (p.name || "").toLowerCase().includes(searchQuery) || (p.desc || "").toLowerCase().includes(searchQuery);
                return matchCat && matchSearch;
            });

            if (filtered.length === 0) {
                productsGrid.innerHTML = `<p style="color: var(--text-muted); grid-column: 1/-1; text-align: center;">No hay productos publicados en esta categoría todavía.</p>`;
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
            if (!currentUser) {
                showToast("Debes iniciar sesión para comprar. Redirigiendo...");
                setTimeout(() => { window.location.href = "login.html"; }, 1200);
                return;
            }

            const product = allProducts.find(p => p.id === productId);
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

        // Guardar pedido en Firestore y abrir WhatsApp
        document.getElementById("checkoutWhatsappBtn")?.addEventListener("click", async () => {
            if (!currentUser) {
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

            const clientName = currentUser.displayName || currentUser.email;

            try {
                await db.collection("pedidos").add({
                    clienteNombre: clientName,
                    clienteEmail: currentUser.email,
                    items: cart,
                    total: total,
                    estado: "Pendiente",
                    fecha: firebase.firestore.FieldValue.serverTimestamp()
                });
            } catch (err) {
                console.warn("No se pudo registrar en Firestore, continuando a WhatsApp:", err);
            }

            const msg = `Hola D-Tech Media Solutions, soy *${clientName}* (${currentUser.email}). Quisiera realizar el siguiente pedido:%0A%0A${lines}%0A%0A*Total estimado: $${total.toFixed(2)}*`;
            window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, "_blank");
        });
    }

    // =========================================
    // 6. LOGIN, REGISTRO Y MODO ADMINISTRADOR (login.html)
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

        // Registro en Firebase Auth
        registerForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const name = document.getElementById("regName").value.trim();
            const phone = document.getElementById("regPhone").value.trim();
            const email = document.getElementById("regEmail").value.trim().toLowerCase();
            const password = document.getElementById("regPassword").value;

            try {
                const cred = await auth.createUserWithEmailAndPassword(email, password);
                await cred.user.updateProfile({ displayName: `${name} (${phone})` });
                showToast("Cuenta creada con éxito en la nube.");
                renderAccountView();
            } catch (error) {
                if (error.code === "auth/email-already-in-use") showToast("Ese correo ya está registrado.");
                else if (error.code === "auth/weak-password") showToast("La contraseña debe tener al menos 6 caracteres.");
                else showToast("Error al registrar: " + error.message);
            }
        });

        // Inicio de sesión en Firebase Auth
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = document.getElementById("loginEmail").value.trim().toLowerCase();
            const password = document.getElementById("loginPassword").value;

            try {
                await auth.signInWithEmailAndPassword(email, password);
                const isAdmin = email === ADMIN_EMAIL.toLowerCase();
                showToast(isAdmin ? "Bienvenido al Modo Administrador." : "Sesión iniciada correctamente.");
            } catch (error) {
                showToast("Correo o contraseña incorrectos.");
            }
        });

        document.getElementById("logoutBtn").addEventListener("click", async () => {
            await auth.signOut();
            showToast("Sesión cerrada.");
        });

        function renderAccountView() {
            if (!currentUser) {
                authFormsContainer.classList.remove("hidden");
                userDashboard.classList.add("hidden");
                return;
            }

            const isAdmin = currentUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
            authFormsContainer.classList.add("hidden");
            userDashboard.classList.remove("hidden");

            document.getElementById("welcomeUserTitle").textContent = `Hola, ${currentUser.displayName || (isAdmin ? "Dillan Aldás" : "Cliente")}`;
            document.getElementById("welcomeUserEmail").textContent = currentUser.email;
            document.getElementById("userRoleBadge").textContent = isAdmin ? "ADMINISTRADOR" : "CLIENTE VERIFICADO";

            const adminPanel = document.getElementById("adminPanelSection");
            if (isAdmin) {
                adminPanel.classList.remove("hidden");
                subscribeAdminInventory();
            } else {
                adminPanel.classList.add("hidden");
            }
        }

        // Publicar / Editar Producto en Firestore
        const productAdminForm = document.getElementById("productAdminForm");
        const prodImageFile = document.getElementById("prodImageFile");
        let uploadedImageBase64 = "";

        prodImageFile?.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (!file) return;
            if (file.size > 650000) {
                showToast("La imagen debe pesar menos de 650 KB o usa una URL externa.");
                prodImageFile.value = "";
                return;
            }
            const reader = new FileReader();
            reader.onload = () => { uploadedImageBase64 = reader.result; };
            reader.readAsDataURL(file);
        });

        productAdminForm?.addEventListener("submit", async (e) => {
            e.preventDefault();
            const editId = document.getElementById("editProductId").value;
            const name = document.getElementById("prodName").value.trim();
            const price = parseFloat(document.getElementById("prodPrice").value);
            const stock = parseInt(document.getElementById("prodStock").value);
            const category = document.getElementById("prodCategory").value;
            const imageUrl = document.getElementById("prodImage").value.trim();
            const desc = document.getElementById("prodDesc").value.trim();

            const finalImage = uploadedImageBase64 || imageUrl || "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80";

            try {
                if (editId) {
                    await db.collection("productos").doc(editId).update({
                        name, price, stock, category, image: finalImage, desc
                    });
                    showToast("Producto actualizado en la nube.");
                } else {
                    await db.collection("productos").add({
                        name,
                        price,
                        stock,
                        category,
                        image: finalImage,
                        desc,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                    showToast("Producto publicado en la tienda.");
                }
                resetAdminForm();
            } catch (error) {
                console.error("Error guardando producto:", error);
                showToast("Error al guardar en Firestore: " + error.message);
            }
        });

        function resetAdminForm() {
            productAdminForm.reset();
            document.getElementById("editProductId").value = "";
            document.getElementById("productFormTitle").textContent = "Publicar Nuevo Producto";
            document.getElementById("cancelEditBtn").classList.add("hidden");
            uploadedImageBase64 = "";
        }

        document.getElementById("cancelEditBtn")?.addEventListener("click", resetAdminForm);

        let adminUnsubscribe = null;
        function subscribeAdminInventory() {
            if (adminUnsubscribe) return;
            const list = document.getElementById("adminProductsList");
            const countEl = document.getElementById("adminProductCount");

            adminUnsubscribe = db.collection("productos").orderBy("createdAt", "desc").onSnapshot((snapshot) => {
                const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                countEl.textContent = items.length;

                if (items.length === 0) {
                    list.innerHTML = `
                        <p style="color: var(--text-muted); margin-bottom: 1rem;">Aún no tienes productos en Firestore.</p>
                        <button type="button" id="seedDefaultBtn" class="btn-nexxt" style="border:none; cursor:pointer;">Cargar 4 Productos Iniciales</button>
                    `;
                    document.getElementById("seedDefaultBtn")?.addEventListener("click", seedInitialProducts);
                    return;
                }

                list.innerHTML = items.map(p => `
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
                        const prod = items.find(p => p.id === btn.getAttribute("data-id"));
                        if (!prod) return;
                        document.getElementById("editProductId").value = prod.id;
                        document.getElementById("prodName").value = prod.name;
                        document.getElementById("prodPrice").value = prod.price;
                        document.getElementById("prodStock").value = prod.stock;
                        document.getElementById("prodCategory").value = prod.category;
                        document.getElementById("prodImage").value = (prod.image || "").startsWith("data:") ? "" : (prod.image || "");
                        document.getElementById("prodDesc").value = prod.desc;
                        document.getElementById("productFormTitle").textContent = "Editando Producto";
                        document.getElementById("cancelEditBtn").classList.remove("hidden");
                    });
                });

                list.querySelectorAll(".btn-del").forEach(btn => {
                    btn.addEventListener("click", async () => {
                        try {
                            await db.collection("productos").doc(btn.getAttribute("data-id")).delete();
                            showToast("Producto eliminado de Firestore.");
                        } catch (err) {
                            showToast("Error al eliminar: " + err.message);
                        }
                    });
                });
            });
        }

        async function seedInitialProducts() {
            const samples = [
                {
                    name: "SSD NVMe M.2 1TB PCIe 4.0",
                    price: 68.00,
                    stock: 6,
                    category: "Hardware",
                    image: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=800&q=80",
                    desc: "Unidad de estado sólido de alta velocidad para actualización de laptops y PC. Incluye instalación opcional.",
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                },
                {
                    name: "Interruptor Inteligente Wi-Fi Touch (2 Canales)",
                    price: 24.50,
                    stock: 10,
                    category: "Domótica",
                    image: "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80",
                    desc: "Compatible con Alexa, Google Home y app móvil. Panel de vidrio templado con control remoto.",
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                },
                {
                    name: "Licencia Windows 11 Pro + Office 2021 Pro Plus",
                    price: 29.00,
                    stock: 25,
                    category: "Software",
                    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
                    desc: "Activación original permanente con soporte remoto incluido para instalación.",
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                },
                {
                    name: "Memoria RAM DDR4 16GB 3200MHz Laptop",
                    price: 42.00,
                    stock: 8,
                    category: "Hardware",
                    image: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=800&q=80",
                    desc: "Módulo SODIMM de alto rendimiento para multitarea fluida y mejora de rendimiento.",
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                }
            ];

            for (const item of samples) {
                await db.collection("productos").add(item);
            }
            showToast("4 productos iniciales cargados en Firebase.");
        }
    }
});