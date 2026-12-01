/* =========================================================
   SRI JI CAFE - ADMIN PANEL
   COMPLETE WORKING ADMIN.JS
========================================================= */

"use strict";

/* =========================================================
   API
========================================================= */

const API_URL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
        ? "http://127.0.0.1:5000/api"
        : window.location.origin + "/api";


/* =========================================================
   GLOBAL STATE
========================================================= */

let products = [];
let orders = [];

let editingProductId = null;

let productSearch = "";
let productCategory = "All";
let productAvailability = "All";

let orderSearch = "";
let orderStatus = "All";

let toastTimer = null;


/* =========================================================
   PAGE LOAD
========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    checkAdminLogin();

    setupEvents();

    loadEverything();

});


/* =========================================================
   ADMIN LOGIN
========================================================= */

function checkAdminLogin() {

    const adminData = localStorage.getItem("sriJiAdmin");

    if (!adminData) {

        window.location.href = "admin-login.html";

        return false;
    }

    try {

        const admin = JSON.parse(adminData);

        const name =
            admin.name ||
            admin.email ||
            "Admin";

        const element =
            document.getElementById("adminName");

        if (element) {

            element.textContent = name;

        }

    } catch {

        const element =
            document.getElementById("adminName");

        if (element) {

            element.textContent = "Admin";

        }

    }

    return true;
}


/* =========================================================
   EVENTS
========================================================= */

function setupEvents() {

    /* Product search */

    const productSearchInput =
        document.getElementById("productSearch");

    if (productSearchInput) {

        productSearchInput.addEventListener("input", function () {

            productSearch =
                this.value.trim().toLowerCase();

            updateClearButtons();

            renderProducts();

        });

    }


    /* Order search */

    const orderSearchInput =
        document.getElementById("orderSearch");

    if (orderSearchInput) {

        orderSearchInput.addEventListener("input", function () {

            orderSearch =
                this.value.trim().toLowerCase();

            updateClearButtons();

            renderOrders();

        });

    }


    /* Product category */

    const categoryFilter =
        document.getElementById("productCategoryFilter");

    if (categoryFilter) {

        categoryFilter.addEventListener("change", function () {

            productCategory = this.value;

            updateProductChips();

            renderProducts();

        });

    }


    /* Product availability */

    const availabilityFilter =
        document.getElementById("productAvailabilityFilter");

    if (availabilityFilter) {

        availabilityFilter.addEventListener("change", function () {

            productAvailability = this.value;

            renderProducts();

        });

    }


    /* Order status */

    const orderStatusFilter =
        document.getElementById("orderStatusFilter");

    if (orderStatusFilter) {

        orderStatusFilter.addEventListener("change", function () {

            orderStatus = this.value;

            updateOrderChips();

            renderOrders();

        });

    }


    /* Product form */

    const productForm =
        document.getElementById("productForm");

    if (productForm) {

        productForm.addEventListener(
            "submit",
            saveProduct
        );

    }


    /* Product chips */

    document.querySelectorAll("[data-category]")
        .forEach(button => {

            button.addEventListener("click", function () {

                productCategory =
                    this.dataset.category;

                const select =
                    document.getElementById(
                        "productCategoryFilter"
                    );

                if (select) {

                    select.value =
                        productCategory;

                }

                updateProductChips();

                renderProducts();

            });

        });


    /* Order chips */

    document.querySelectorAll("[data-status]")
        .forEach(button => {

            button.addEventListener("click", function () {

                orderStatus =
                    this.dataset.status;

                const select =
                    document.getElementById(
                        "orderStatusFilter"
                    );

                if (select) {

                    select.value =
                        orderStatus;

                }

                updateOrderChips();

                renderOrders();

            });

        });


    /* ESC */

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            closeProductModal();

            closeOrderModal();

        }

    });


    /* Outside modal */

    document.addEventListener("click", function (event) {

        const productModal =
            document.getElementById("productModal");

        const orderModal =
            document.getElementById("orderModal");

        if (
            productModal &&
            event.target === productModal
        ) {

            closeProductModal();

        }

        if (
            orderModal &&
            event.target === orderModal
        ) {

            closeOrderModal();

        }

    });

}


/* =========================================================
   API HELPER
========================================================= */

async function apiRequest(url, options = {}) {

    const config = {
        method: options.method || "GET",
        headers: {
            ...(options.body
                ? {
                    "Content-Type": "application/json"
                }
                : {})
        }
    };


    /* Admin token if available */

    const token =
        localStorage.getItem("sriJiAdminToken");

    if (token) {

        config.headers.Authorization =
            `Bearer ${token}`;

    }


    if (options.body) {

        config.body = options.body;

    }


    let response;

    try {

        response =
            await fetch(url, config);

    } catch (error) {

        throw new Error(
            "Backend server connect nahi ho raha. server.js ko port 5000 par run karo."
        );

    }


    const text =
        await response.text();

    let data = {};

    try {

        data =
            text
                ? JSON.parse(text)
                : {};

    } catch {

        data = {
            message: text
        };

    }


    if (!response.ok) {

        throw new Error(
            data.message ||
            data.error ||
            `Server error: ${response.status}`
        );

    }


    return data;

}


/* =========================================================
   LOAD EVERYTHING
========================================================= */

async function loadEverything() {

    await Promise.all([
        loadProducts(),
        loadOrders()
    ]);

    updateDashboard();

}


/* =========================================================
   PRODUCTS
========================================================= */

async function loadProducts() {

    try {

        const data =
            await apiRequest(
                `${API_URL}/products`
            );


        if (Array.isArray(data)) {

            products = data;

        } else if (Array.isArray(data.products)) {

            products = data.products;

        } else if (Array.isArray(data.data)) {

            products = data.data;

        } else {

            products = [];

        }


        buildCategoryFilter();

        renderProducts();

        updateDashboard();

    } catch (error) {

        console.error(error);

        products = [];

        const container =
            document.getElementById(
                "productsContainer"
            );

        if (container) {

            container.innerHTML = emptyHTML(
                "⚠️",
                "Products Load Error",
                error.message
            );

        }

        showToast(error.message);

    }

}


/* =========================================================
   CATEGORY FILTER
========================================================= */

function buildCategoryFilter() {

    const select =
        document.getElementById(
            "productCategoryFilter"
        );

    if (!select) return;


    const categories =
        [...new Set(
            products.map(product =>
                String(
                    product.category ||
                    product.type ||
                    "Other"
                ).trim()
            ).filter(Boolean)
        )].sort();


    select.innerHTML =
        `<option value="All">All Categories</option>`;


    categories.forEach(category => {

        const option =
            document.createElement("option");

        option.value = category;

        option.textContent = category;

        select.appendChild(option);

    });


    if (
        categories.includes(productCategory)
    ) {

        select.value = productCategory;

    } else {

        productCategory = "All";

        select.value = "All";

    }


    updateProductChips();

}


/* =========================================================
   RENDER PRODUCTS
========================================================= */

function renderProducts() {

    const container =
        document.getElementById(
            "productsContainer"
        );

    if (!container) return;


    const filtered =
        products.filter(product => {

            const name =
                String(
                    product.name ||
                    product.title ||
                    ""
                ).toLowerCase();

            const description =
                String(
                    product.description ||
                    ""
                ).toLowerCase();

            const category =
                String(
                    product.category ||
                    product.type ||
                    "Other"
                );


            const matchesSearch =
                !productSearch ||
                name.includes(productSearch) ||
                description.includes(productSearch) ||
                category.toLowerCase().includes(productSearch);


            const matchesCategory =
                productCategory === "All" ||
                category === productCategory;


            const available =
                getAvailability(product);


            const matchesAvailability =
                productAvailability === "All" ||
                (
                    productAvailability === "Available" &&
                    available
                ) ||
                (
                    productAvailability === "Unavailable" &&
                    !available
                );


            return (
                matchesSearch &&
                matchesCategory &&
                matchesAvailability
            );

        });


    if (!filtered.length) {

        container.innerHTML =
            emptyHTML(
                "🔎",
                "No products found",
                "Search ya filter change karke dekho."
            );

        return;

    }


    container.innerHTML =
        filtered
            .map(productCardHTML)
            .join("");

}


/* =========================================================
   PRODUCT CARD
========================================================= */

function productCardHTML(product) {

    const id =
        getProductId(product);

    const name =
        product.name ||
        product.title ||
        "Unnamed Product";

    const price =
        getProductPrice(product);

    const category =
        product.category ||
        product.type ||
        "Other";

    const description =
        product.description ||
        "Delicious item from Sri Ji Cafe.";

    const image =
        product.image ||
        product.imageUrl ||
        product.imageURL ||
        product.photo ||
        "";

    const available =
        getAvailability(product);


    let imageHTML = "";

    if (image) {

        imageHTML = `
            <img
                src="${escapeAttribute(image)}"
                alt="${escapeAttribute(name)}"
                onerror="handleProductImageError(this)"
            >
            <div
                class="placeholder"
                style="display:none;"
            >
                🍔
            </div>
        `;

    } else {

        imageHTML = `
            <div class="placeholder">
                🍔
            </div>
        `;

    }


    const safeId =
        JSON.stringify(String(id))
            .replace(/</g, "\\u003c")
            .replace(/>/g, "\\u003e")
            .replace(/&/g, "\\u0026");


    return `
        <article class="product-card">

            <div class="product-image">

                ${imageHTML}

                <span class="availability ${
                    available
                        ? "available"
                        : "unavailable"
                }">

                    ${
                        available
                            ? "● Available"
                            : "● Unavailable"
                    }

                </span>

            </div>


            <div class="product-body">

                <div class="product-category">
                    ${escapeHTML(category)}
                </div>

                <div class="product-name">
                    ${escapeHTML(name)}
                </div>

                <div class="product-desc">
                    ${escapeHTML(description)}
                </div>


                <div class="product-footer">

                    <div class="price">
                        ₹${formatMoney(price)}
                    </div>


                    <div class="product-actions">

                        <button
                            type="button"
                            class="mini-btn"
                            onclick='editProduct(${safeId})'
                        >
                            Edit
                        </button>


                        <button
                            type="button"
                            class="mini-btn"
                            onclick='toggleProductAvailability(${safeId})'
                        >
                            ${
                                available
                                    ? "Hide"
                                    : "Show"
                            }
                        </button>


                        <button
                            type="button"
                            class="mini-btn danger"
                            onclick='deleteProduct(${safeId})'
                        >
                            Delete
                        </button>

                    </div>

                </div>

            </div>

        </article>
    `;

}


/* =========================================================
   IMAGE ERROR
========================================================= */

function handleProductImageError(image) {

    image.style.display = "none";

    const placeholder =
        image.parentElement?.querySelector(
            ".placeholder"
        );

    if (placeholder) {

        placeholder.style.display = "flex";

    }

}


/* =========================================================
   PRODUCT ID
========================================================= */

function getProductId(product) {

    return (
        product.id ??
        product._id ??
        product.productId ??
        ""
    );

}


/* =========================================================
   PRICE
========================================================= */

function getProductPrice(product) {

    const value =
        product.price ??
        product.amount ??
        0;

    const number =
        Number(value);

    return Number.isFinite(number)
        ? number
        : 0;

}


/* =========================================================
   AVAILABILITY
========================================================= */

function getAvailability(product) {

    if (
        product.available === false ||
        product.isAvailable === false
    ) {

        return false;

    }

    if (
        String(product.status || "")
            .toLowerCase() === "unavailable"
    ) {

        return false;

    }

    return true;

}


/* =========================================================
   ADD PRODUCT MODAL
========================================================= */

function openProductModal() {

    editingProductId = null;


    const form =
        document.getElementById(
            "productForm"
        );

    if (form) {

        form.reset();

    }


    setValue("productId", "");

    const title =
        document.getElementById(
            "productModalTitle"
        );

    if (title) {

        title.textContent =
            "Add New Product";

    }


    const available =
        document.getElementById(
            "productAvailable"
        );

    if (available) {

        available.checked = true;

    }


    const modal =
        document.getElementById(
            "productModal"
        );

    if (modal) {

        modal.classList.add("show");

    }

}


/* =========================================================
   EDIT PRODUCT
========================================================= */

function editProduct(id) {

    const product =
        products.find(item =>
            String(getProductId(item)) ===
            String(id)
        );


    if (!product) {

        showToast("Product not found");

        return;

    }


    editingProductId =
        getProductId(product);


    setValue(
        "productId",
        editingProductId
    );

    setValue(
        "productName",
        product.name ||
        product.title ||
        ""
    );

    setValue(
        "productPrice",
        getProductPrice(product)
    );

    setValue(
        "productCategory",
        product.category ||
        product.type ||
        ""
    );

    setValue(
        "productDescription",
        product.description ||
        ""
    );

    setValue(
        "productImage",
        product.image ||
        product.imageUrl ||
        product.imageURL ||
        product.photo ||
        ""
    );


    const available =
        document.getElementById(
            "productAvailable"
        );

    if (available) {

        available.checked =
            getAvailability(product);

    }


    const title =
        document.getElementById(
            "productModalTitle"
        );

    if (title) {

        title.textContent =
            "Edit Product";

    }


    const modal =
        document.getElementById(
            "productModal"
        );

    if (modal) {

        modal.classList.add("show");

    }

}


/* =========================================================
   SAVE PRODUCT
========================================================= */

async function saveProduct(event) {

    event.preventDefault();


    const name =
        getValue("productName").trim();

    const priceText =
        getValue("productPrice").trim();

    const category =
        getValue("productCategory").trim();

    const description =
        getValue("productDescription").trim();

    const image =
        getValue("productImage").trim();


    const availableElement =
        document.getElementById(
            "productAvailable"
        );

    const available =
        availableElement
            ? availableElement.checked
            : true;


    if (!name) {

        showToast("Product name required");

        return;

    }


    if (
        priceText === "" ||
        !Number.isFinite(Number(priceText)) ||
        Number(priceText) < 0
    ) {

        showToast("Valid price enter karo");

        return;

    }


    const productData = {

        name,

        price: Number(priceText),

        category:
            category || "Other",

        description,

        image,

        available

    };


    const id =
        getValue("productId").trim();


    setProductFormLoading(true);


    try {

        if (id) {

            /* UPDATE */

            await apiRequest(
                `${API_URL}/products/${encodeURIComponent(id)}`,
                {
                    method: "PUT",
                    body: JSON.stringify(productData)
                }
            );

            showToast(
                "Product updated successfully"
            );

        } else {

            /* ADD */

            await apiRequest(
                `${API_URL}/products`,
                {
                    method: "POST",
                    body: JSON.stringify(productData)
                }
            );

            showToast(
                "Product added successfully"
            );

        }


        closeProductModal();

        await loadProducts();

        updateDashboard();


    } catch (error) {

        console.error(
            "SAVE PRODUCT:",
            error
        );

        showToast(
            error.message ||
            "Product save failed"
        );

    } finally {

        setProductFormLoading(false);

    }

}


/* =========================================================
   FORM LOADING
========================================================= */

function setProductFormLoading(loading) {

    const form =
        document.getElementById(
            "productForm"
        );

    if (!form) return;


    const button =
        form.querySelector(
            'button[type="submit"]'
        );

    if (!button) return;


    button.disabled =
        loading;

    button.textContent =
        loading
            ? "Saving..."
            : "Save Product";

}


/* =========================================================
   DELETE PRODUCT
========================================================= */

async function deleteProduct(id) {

    const product =
        products.find(item =>
            String(getProductId(item)) ===
            String(id)
        );


    const name =
        product?.name ||
        product?.title ||
        "this product";


    if (
        !window.confirm(
            `Delete "${name}"?`
        )
    ) {

        return;

    }


    try {

        await apiRequest(
            `${API_URL}/products/${encodeURIComponent(id)}`,
            {
                method: "DELETE"
            }
        );


        showToast(
            "Product deleted successfully"
        );


        await loadProducts();

        updateDashboard();


    } catch (error) {

        console.error(
            "DELETE PRODUCT:",
            error
        );

        showToast(
            error.message ||
            "Delete failed"
        );

    }

}


/* =========================================================
   SHOW / HIDE PRODUCT
========================================================= */

async function toggleProductAvailability(id) {

    const product =
        products.find(item =>
            String(getProductId(item)) ===
            String(id)
        );


    if (!product) {

        showToast("Product not found");

        return;

    }


    const newAvailability =
        !getAvailability(product);


    const updatedData = {

        name:
            product.name ||
            product.title ||
            "",

        price:
            getProductPrice(product),

        category:
            product.category ||
            product.type ||
            "Other",

        description:
            product.description ||
            "",

        image:
            product.image ||
            product.imageUrl ||
            product.imageURL ||
            product.photo ||
            "",

        available:
            newAvailability

    };


    try {

        await apiRequest(
            `${API_URL}/products/${encodeURIComponent(id)}`,
            {
                method: "PUT",
                body: JSON.stringify(updatedData)
            }
        );


        showToast(
            newAvailability
                ? "Product is now visible"
                : "Product is now hidden"
        );


        await loadProducts();


    } catch (error) {

        console.error(
            "TOGGLE PRODUCT:",
            error
        );

        showToast(
            error.message ||
            "Availability update failed"
        );

    }

}


/* =========================================================
   CLOSE PRODUCT MODAL
========================================================= */

function closeProductModal() {

    const modal =
        document.getElementById(
            "productModal"
        );

    if (modal) {

        modal.classList.remove("show");

    }

    editingProductId = null;

}


/* =========================================================
   ORDERS
========================================================= */

async function loadOrders() {

    try {

        const data =
            await apiRequest(
                `${API_URL}/orders`
            );


        if (Array.isArray(data)) {

            orders = data;

        } else if (Array.isArray(data.orders)) {

            orders = data.orders;

        } else if (Array.isArray(data.data)) {

            orders = data.data;

        } else {

            orders = [];

        }


        renderOrders();

        updateDashboard();


    } catch (error) {

        console.error(
            "ORDERS:",
            error
        );

        orders = [];

        const container =
            document.getElementById(
                "ordersContainer"
            );

        if (container) {

            container.innerHTML =
                emptyHTML(
                    "⚠️",
                    "Orders could not be loaded",
                    error.message
                );

        }

    }

}


/* =========================================================
   RENDER ORDERS
========================================================= */

function renderOrders() {

    const container =
        document.getElementById(
            "ordersContainer"
        );

    if (!container) return;


    const filtered =
        orders.filter(order => {

            const searchable = [

                order.id,
                order.orderId,
                order.customerName,
                order.name,
                order.customer,
                order.userName,
                order.phone,
                order.mobile,
                order.email

            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();


            const matchesSearch =
                !orderSearch ||
                searchable.includes(orderSearch);


            const status =
                normalizeStatus(order.status);


            const matchesStatus =
                orderStatus === "All" ||
                status ===
                normalizeStatus(orderStatus);


            return (
                matchesSearch &&
                matchesStatus
            );

        });


    if (!filtered.length) {

        container.innerHTML =
            emptyHTML(
                "🧾",
                "No orders found",
                "No order matches the current filter."
            );

        return;

    }


    container.innerHTML =
        filtered
            .map(orderCardHTML)
            .join("");

}


/* =========================================================
   ORDER CARD
========================================================= */

function orderCardHTML(order) {

    const id =
        order.id ??
        order.orderId ??
        "";


    const customer =
        order.customerName ||
        order.name ||
        order.customer ||
        order.userName ||
        "Customer";


    const phone =
        order.phone ||
        order.mobile ||
        "";


    const total =
        getOrderTotal(order);


    const status =
        normalizeStatus(
            order.status
        );


    const date =
        order.createdAt ||
        order.date ||
        order.created ||
        "";


    const safeId =
        JSON.stringify(String(id))
            .replace(/</g, "\\u003c")
            .replace(/>/g, "\\u003e")
            .replace(/&/g, "\\u0026");


    return `
        <div class="order-card">

            <div>

                <div class="order-id">
                    #${escapeHTML(String(id || "N/A"))}
                </div>

                <div class="order-small">
                    ${escapeHTML(formatDate(date))}
                </div>

            </div>


            <div>

                <div class="order-customer">
                    ${escapeHTML(customer)}
                </div>

                <div class="order-small">
                    ${escapeHTML(phone)}
                </div>

            </div>


            <div>

                <span class="status ${statusClass(status)}">
                    ${escapeHTML(status)}
                </span>

            </div>


            <div class="order-total">
                ₹${formatMoney(total)}
            </div>


            <div>

                <select
                    class="status-select"
                    onchange='changeOrderStatus(${safeId}, this.value)'
                >

                    ${statusOptions(status)}

                </select>

            </div>


            <div class="order-buttons">

                <button
                    type="button"
                    class="view-btn"
                    onclick='viewOrder(${safeId})'
                >
                    View
                </button>

            </div>

        </div>
    `;

}


/* =========================================================
   ORDER TOTAL
========================================================= */

function getOrderTotal(order) {

    const total =
        Number(
            order.total ??
            order.totalAmount ??
            order.grandTotal ??
            order.amount ??
            0
        );

    return Number.isFinite(total)
        ? total
        : 0;

}


/* =========================================================
   STATUS OPTIONS
========================================================= */

function statusOptions(current) {

    const statuses = [
        "Pending",
        "Confirmed",
        "Preparing",
        "Delivered",
        "Completed",
        "Cancelled"
    ];


    return statuses.map(status => {

        return `
            <option
                value="${status}"
                ${status === current ? "selected" : ""}
            >
                ${status}
            </option>
        `;

    }).join("");

}


/* =========================================================
   CHANGE ORDER STATUS
========================================================= */

async function changeOrderStatus(id, status) {

    try {

        await apiRequest(
            `${API_URL}/orders/${encodeURIComponent(id)}/status`,
            {
                method: "PUT",
                body: JSON.stringify({
                    status
                })
            }
        );


        showToast(
            `Order #${id} updated`
        );


        await loadOrders();

        updateDashboard();


    } catch (error) {

        console.error(
            "STATUS:",
            error
        );

        showToast(
            error.message ||
            "Order status update failed"
        );

        await loadOrders();

    }

}


/* =========================================================
   VIEW ORDER
========================================================= */

function viewOrder(id) {

    const order =
        orders.find(item =>
            String(
                item.id ??
                item.orderId
            ) === String(id)
        );


    if (!order) {

        showToast("Order not found");

        return;

    }


    const customer =
        order.customerName ||
        order.name ||
        order.customer ||
        order.userName ||
        "Customer";


    const phone =
        order.phone ||
        order.mobile ||
        "Not provided";


    const email =
        order.email ||
        "Not provided";


    const status =
        normalizeStatus(
            order.status
        );


    const total =
        getOrderTotal(order);


    const items =
        order.items ||
        order.products ||
        order.orderItems ||
        order.cart ||
        [];


    let itemsHTML = "";


    if (
        Array.isArray(items) &&
        items.length
    ) {

        itemsHTML =
            items.map(item => {

                const name =
                    item.name ||
                    item.productName ||
                    item.title ||
                    "Item";


                const quantity =
                    Number(
                        item.quantity ??
                        item.qty ??
                        1
                    );


                const price =
                    Number(
                        item.price ??
                        item.amount ??
                        0
                    );


                const safeQuantity =
                    Number.isFinite(quantity)
                        ? quantity
                        : 1;


                const safePrice =
                    Number.isFinite(price)
                        ? price
                        : 0;


                return `
                    <div class="item-row">

                        <span>
                            ${escapeHTML(name)}
                            × ${safeQuantity}
                        </span>

                        <strong>
                            ₹${formatMoney(
                                safePrice *
                                safeQuantity
                            )}
                        </strong>

                    </div>
                `;

            }).join("");

    } else {

        itemsHTML = `
            <div class="item-row">

                <span>
                    Order Total
                </span>

                <strong>
                    ₹${formatMoney(total)}
                </strong>

            </div>
        `;

    }


    const details =
        document.getElementById(
            "orderDetails"
        );

    if (!details) return;


    details.innerHTML = `

        <div class="detail-grid">

            <div class="detail-box">
                <span>ORDER ID</span>
                <strong>
                    #${escapeHTML(String(id))}
                </strong>
            </div>

            <div class="detail-box">
                <span>STATUS</span>
                <strong>
                    ${escapeHTML(status)}
                </strong>
            </div>

            <div class="detail-box">
                <span>CUSTOMER</span>
                <strong>
                    ${escapeHTML(customer)}
                </strong>
            </div>

            <div class="detail-box">
                <span>PHONE</span>
                <strong>
                    ${escapeHTML(phone)}
                </strong>
            </div>

            <div class="detail-box">
                <span>EMAIL</span>
                <strong>
                    ${escapeHTML(email)}
                </strong>
            </div>

            <div class="detail-box">
                <span>ORDER DATE</span>
                <strong>
                    ${escapeHTML(
                        formatDate(
                            order.createdAt ||
                            order.date ||
                            ""
                        )
                    )}
                </strong>
            </div>

        </div>


        <strong style="display:block;margin:18px 0 10px;">
            Order Items
        </strong>


        <div class="items-list">

            ${itemsHTML}

        </div>


        <div class="grand-total">

            <span>Total</span>

            <span>
                ₹${formatMoney(total)}
            </span>

        </div>

    `;


    const modal =
        document.getElementById(
            "orderModal"
        );

    if (modal) {

        modal.classList.add("show");

    }

}


/* =========================================================
   CLOSE ORDER
========================================================= */

function closeOrderModal() {

    const modal =
        document.getElementById(
            "orderModal"
        );

    if (modal) {

        modal.classList.remove("show");

    }

}


/* =========================================================
   DASHBOARD
========================================================= */

function updateDashboard() {

    const totalOrders =
        orders.length;


    const totalProducts =
        products.length;


    const pendingOrders =
        orders.filter(order =>
            normalizeStatus(
                order.status
            ) === "Pending"
        ).length;


    const revenue =
        orders.reduce(
            (sum, order) => {

                if (
                    normalizeStatus(
                        order.status
                    ) === "Cancelled"
                ) {

                    return sum;

                }

                return (
                    sum +
                    getOrderTotal(order)
                );

            },
            0
        );


    setText(
        "totalOrders",
        totalOrders
    );

    setText(
        "totalProducts",
        totalProducts
    );

    setText(
        "pendingOrders",
        pendingOrders
    );

    setText(
        "totalRevenue",
        "₹" + formatMoney(revenue)
    );

}


/* =========================================================
   CLEAR SEARCH
========================================================= */

function clearProductSearch() {

    const input =
        document.getElementById(
            "productSearch"
        );

    if (input) {

        input.value = "";

    }

    productSearch = "";

    updateClearButtons();

    renderProducts();

}


function clearOrderSearch() {

    const input =
        document.getElementById(
            "orderSearch"
        );

    if (input) {

        input.value = "";

    }

    orderSearch = "";

    updateClearButtons();

    renderOrders();

}


/* =========================================================
   CLEAR BUTTONS
========================================================= */

function updateClearButtons() {

    const productButton =
        document.getElementById(
            "clearProductSearch"
        );

    const orderButton =
        document.getElementById(
            "clearOrderSearch"
        );


    if (productButton) {

        productButton.classList.toggle(
            "visible",
            productSearch.length > 0
        );

    }


    if (orderButton) {

        orderButton.classList.toggle(
            "visible",
            orderSearch.length > 0
        );

    }

}


/* =========================================================
   CHIPS
========================================================= */

function updateProductChips() {

    document
        .querySelectorAll("[data-category]")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.category ===
                productCategory
            );

        });

}


function updateOrderChips() {

    document
        .querySelectorAll("[data-status]")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.status ===
                orderStatus
            );

        });

}


/* =========================================================
   REFRESH
========================================================= */

async function refreshDashboard() {

    showToast("Refreshing...");

    await loadEverything();

    showToast("Dashboard refreshed");

}


/* =========================================================
   SIDEBAR
========================================================= */

function scrollToSection(id, button = null) {

    const section =
        document.getElementById(id);

    if (section) {

        section.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }


    document
        .querySelectorAll(".side-btn")
        .forEach(item => {

            item.classList.remove("active");

        });


    if (button) {

        button.classList.add("active");

    }

}


/* =========================================================
   LOGOUT
========================================================= */

function logout() {

    localStorage.removeItem(
        "sriJiAdmin"
    );

    localStorage.removeItem(
        "sriJiAdminToken"
    );

    window.location.href =
        "admin-login.html";

}


/* =========================================================
   TOAST
========================================================= */

function showToast(message) {

    const toast =
        document.getElementById(
            "toast"
        );

    if (!toast) {

        alert(message);

        return;

    }


    toast.textContent =
        message;


    toast.classList.add("show");


    clearTimeout(toastTimer);


    toastTimer =
        setTimeout(() => {

            toast.classList.remove("show");

        }, 2800);

}


/* =========================================================
   EMPTY
========================================================= */

function emptyHTML(icon, title, message) {

    return `
        <div class="empty">

            <div class="empty-icon">
                ${icon}
            </div>

            <strong>
                ${escapeHTML(title)}
            </strong>

            <span>
                ${escapeHTML(message)}
            </span>

        </div>
    `;

}


/* =========================================================
   STATUS
========================================================= */

function normalizeStatus(status) {

    if (!status) {

        return "Pending";

    }


    const value =
        String(status)
            .trim()
            .toLowerCase();


    const map = {

        pending: "Pending",
        confirmed: "Confirmed",
        preparing: "Preparing",
        delivered: "Delivered",
        completed: "Completed",
        cancelled: "Cancelled",
        canceled: "Cancelled"

    };


    return map[value] ||
        (
            value.charAt(0).toUpperCase() +
            value.slice(1)
        );

}


function statusClass(status) {

    return String(status)
        .toLowerCase()
        .replace(/\s+/g, "-");

}


/* =========================================================
   DATE
========================================================= */

function formatDate(value) {

    if (!value) {

        return "Date unavailable";

    }


    const date =
        new Date(value);


    if (Number.isNaN(date.getTime())) {

        return String(value);

    }


    return date.toLocaleString(
        "en-IN",
        {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }
    );

}


/* =========================================================
   MONEY
========================================================= */

function formatMoney(value) {

    const number =
        Number(value);


    if (!Number.isFinite(number)) {

        return "0";

    }


    return number.toLocaleString(
        "en-IN",
        {
            maximumFractionDigits: 2
        }
    );

}


/* =========================================================
   GET VALUE
========================================================= */

function getValue(id) {

    const element =
        document.getElementById(id);

    return element
        ? element.value
        : "";

}


/* =========================================================
   SET VALUE
========================================================= */

function setValue(id, value) {

    const element =
        document.getElementById(id);

    if (element) {

        element.value =
            value ?? "";

    }

}


/* =========================================================
   SET TEXT
========================================================= */

function setText(id, value) {

    const element =
        document.getElementById(id);

    if (element) {

        element.textContent =
            value;

    }

}


/* =========================================================
   ESCAPE HTML
========================================================= */

function escapeHTML(value) {

    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


function escapeAttribute(value) {

    return escapeHTML(value);

}