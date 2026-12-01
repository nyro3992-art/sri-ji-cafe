/* =========================================================
   SRI JI CAFE - FRONTEND JAVASCRIPT
   ========================================================= */

const API_URL = "http://localhost:5000/api";

/* =========================================================
   GLOBAL DATA
   ========================================================= */

let allProducts = [];

let cart = [];

try {
    cart = JSON.parse(
        localStorage.getItem("sriJiCart")
    ) || [];
} catch (error) {
    console.error("Cart data error:", error);
    cart = [];
}


/* =========================================================
   DOM ELEMENTS
   ========================================================= */

const popularFoodGrid =
    document.getElementById("popularFoodGrid");

const cartCount =
    document.getElementById("cartCount");

const categoryGrid =
    document.getElementById("categoryGrid");

const homeSearch =
    document.getElementById("homeSearch");

const homeSearchBtn =
    document.getElementById("homeSearchBtn");

const mobileMenuBtn =
    document.getElementById("mobileMenuBtn");

const mobileNav =
    document.getElementById("mobileNav");


/* =========================================================
   INITIALIZE WEBSITE
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {

    loadCart();

    updateCartCount();

    loadProducts();

    setupCategoryButtons();

    setupSearch();

    setupMobileMenu();

});


/* =========================================================
   LOAD CART
   ========================================================= */

function loadCart() {

    try {

        const savedCart =
            localStorage.getItem("sriJiCart");

        if (!savedCart) {
            cart = [];
            return;
        }

        const parsedCart =
            JSON.parse(savedCart);

        if (Array.isArray(parsedCart)) {

            cart = parsedCart;

        } else {

            cart = [];

        }

    } catch (error) {

        console.error(
            "Unable to load cart:",
            error
        );

        cart = [];

    }

}


/* =========================================================
   LOAD PRODUCTS FROM BACKEND
   ========================================================= */

async function loadProducts() {

    if (!popularFoodGrid) {
        return;
    }

    try {

        showLoading();

        const response =
            await fetch(
                `${API_URL}/products`
            );


        if (!response.ok) {

            throw new Error(
                `Products API error: ${response.status}`
            );

        }


        const data =
            await response.json();


        console.log(
            "Products API response:",
            data
        );


        /*
         * IMPORTANT:
         *
         * Backend returns:
         *
         * {
         *   success: true,
         *   count: 7,
         *   products: [...]
         * }
         *
         * Therefore we MUST use data.products.
         */

        if (Array.isArray(data)) {

            allProducts = data;

        } else if (
            data &&
            Array.isArray(data.products)
        ) {

            allProducts = data.products;

        } else {

            throw new Error(
                "Invalid products response from backend."
            );

        }


        console.log(
            "Products loaded:",
            allProducts
        );


        const featuredProducts =
            allProducts
                .filter(product =>
                    product &&
                    product.featured === true
                )
                .slice(0, 8);


        /*
         * If no product has featured=true,
         * show all available products.
         */

        if (featuredProducts.length > 0) {

            displayProducts(
                featuredProducts
            );

        } else {

            displayProducts(
                allProducts
                    .filter(product =>
                        product &&
                        product.available !== false
                    )
                    .slice(0, 8)
            );

        }

    } catch (error) {

        console.error(
            "LOAD PRODUCTS ERROR:",
            error
        );


        popularFoodGrid.innerHTML = `

            <div class="loading">

                <i
                    class="fa-solid fa-triangle-exclamation"
                    style="
                        font-size:35px;
                        color:#ff5a1f;
                        margin-bottom:12px;
                    "
                ></i>

                <p>
                    Unable to load food right now.
                </p>

                <button
                    class="primary-btn"
                    onclick="loadProducts()"
                    style="margin-top:15px;"
                >
                    Try Again
                </button>

            </div>

        `;

    }

}


/* =========================================================
   LOADING
   ========================================================= */

function showLoading() {

    if (!popularFoodGrid) {
        return;
    }

    popularFoodGrid.innerHTML = `

        <div class="loading">

            <div class="spinner"></div>

            <p>
                Loading delicious food...
            </p>

        </div>

    `;

}


/* =========================================================
   DISPLAY PRODUCTS
   ========================================================= */

function displayProducts(products) {

    if (!popularFoodGrid) {
        return;
    }


    if (
        !Array.isArray(products) ||
        products.length === 0
    ) {

        popularFoodGrid.innerHTML = `

            <div class="loading">

                <i
                    class="fa-solid fa-face-sad-tear"
                    style="
                        font-size:35px;
                        color:#ff5a1f;
                        margin-bottom:12px;
                    "
                ></i>

                <p>
                    No food found.
                </p>

            </div>

        `;

        return;

    }


    popularFoodGrid.innerHTML =
        products
            .map(product =>
                createFoodCard(product)
            )
            .join("");

}


/* =========================================================
   CREATE FOOD CARD
   ========================================================= */

function createFoodCard(product) {

    const productId =
        Number(product.id);


    const currentPrice =
        product.discountPrice !== null &&
        product.discountPrice !== undefined &&
        product.discountPrice !== ""
            ? Number(product.discountPrice)
            : Number(product.price);


    const originalPrice =
        product.discountPrice !== null &&
        product.discountPrice !== undefined &&
        product.discountPrice !== ""
            ? Number(product.price)
            : null;


    const productName =
        product.name || "Food Item";


    const productImage =
        product.image ||
        "https://via.placeholder.com/800x600?text=Sri+Ji+Cafe";


    const productDescription =
        product.description ||
        "Delicious food prepared fresh.";


    const rating =
        Number(product.rating || 0).toFixed(1);


    return `

        <article
            class="food-card"
            data-product-id="${productId}"
        >

            <div class="food-image-wrapper">

                <img
                    src="${escapeHTML(productImage)}"
                    alt="${escapeHTML(productName)}"
                    loading="lazy"
                    onerror="
                        this.src='https://via.placeholder.com/800x600?text=Sri+Ji+Cafe'
                    "
                >


                ${
                    product.discountPrice !== null &&
                    product.discountPrice !== undefined &&
                    product.discountPrice !== ""
                        ? `
                            <span class="food-badge">
                                OFFER
                            </span>
                          `
                        : ""
                }


                <button
                    class="food-wishlist"
                    onclick="toggleWishlist(${productId}, this)"
                    aria-label="Add to wishlist"
                >

                    <i class="fa-regular fa-heart"></i>

                </button>

            </div>


            <div class="food-info">

                <div class="food-title-row">

                    <h3 class="food-title">
                        ${escapeHTML(productName)}
                    </h3>


                    <span class="food-rating">

                        <i class="fa-solid fa-star"></i>

                        ${rating}

                    </span>

                </div>


                <p class="food-description">

                    ${escapeHTML(productDescription)}

                </p>


                <div class="food-bottom">

                    <div class="food-price">

                        <span class="current-price">
                            ₹${currentPrice}
                        </span>


                        ${
                            originalPrice !== null
                                ? `
                                    <span class="old-price">
                                        ₹${originalPrice}
                                    </span>
                                  `
                                : ""
                        }

                    </div>


                    <button
                        class="add-btn"
                        onclick="addToCart(${productId})"
                    >

                        <i class="fa-solid fa-plus"></i>

                        Add

                    </button>

                </div>

            </div>

        </article>

    `;

}


/* =========================================================
   CATEGORY BUTTONS
   ========================================================= */

function setupCategoryButtons() {

    if (!categoryGrid) {
        return;
    }


    const buttons =
        categoryGrid.querySelectorAll(
            ".category-card"
        );


    buttons.forEach(button => {

        button.addEventListener(
            "click",
            () => {

                const category =
                    button.dataset.category;


                buttons.forEach(item => {

                    item.classList.remove(
                        "active"
                    );

                });


                button.classList.add(
                    "active"
                );


                if (category === "All") {

                    const featured =
                        allProducts
                            .filter(product =>
                                product &&
                                product.featured === true
                            )
                            .slice(0, 8);


                    displayProducts(
                        featured.length > 0
                            ? featured
                            : allProducts
                    );

                    return;

                }


                const filtered =
                    allProducts.filter(product => {

                        if (!product) {
                            return false;
                        }

                        return String(
                            product.category || ""
                        )
                            .toLowerCase()
                            .trim()
                            ===
                            String(category || "")
                                .toLowerCase()
                                .trim();

                    });


                displayProducts(
                    filtered.slice(0, 8)
                );

            }
        );

    });

}


/* =========================================================
   SEARCH
   ========================================================= */

function setupSearch() {

    if (!homeSearch) {
        return;
    }


    homeSearch.addEventListener(
        "keydown",
        event => {

            if (event.key === "Enter") {

                performSearch();

            }

        }
    );


    if (homeSearchBtn) {

        homeSearchBtn.addEventListener(
            "click",
            performSearch
        );

    }

}


/* =========================================================
   PERFORM SEARCH
   ========================================================= */

function performSearch() {

    if (!homeSearch) {
        return;
    }


    const query =
        homeSearch.value
            .trim()
            .toLowerCase();


    if (!query) {

        const featured =
            allProducts
                .filter(product =>
                    product &&
                    product.featured === true
                )
                .slice(0, 8);


        displayProducts(
            featured.length > 0
                ? featured
                : allProducts.slice(0, 8)
        );

        return;

    }


    const results =
        allProducts.filter(product => {

            if (!product) {
                return false;
            }


            const name =
                String(
                    product.name || ""
                ).toLowerCase();


            const category =
                String(
                    product.category || ""
                ).toLowerCase();


            const description =
                String(
                    product.description || ""
                ).toLowerCase();


            return (
                name.includes(query) ||
                category.includes(query) ||
                description.includes(query)
            );

        });


    displayProducts(results);


    const menuSection =
        document.querySelector(
            ".menu-section"
        );


    if (menuSection) {

        menuSection.scrollIntoView({
            behavior: "smooth"
        });

    }

}


/* =========================================================
   MOBILE MENU
   ========================================================= */

function setupMobileMenu() {

    if (
        !mobileMenuBtn ||
        !mobileNav
    ) {

        return;

    }


    mobileMenuBtn.addEventListener(
        "click",
        () => {

            mobileNav.classList.toggle(
                "open"
            );


            const icon =
                mobileMenuBtn.querySelector(
                    "i"
                );


            if (!icon) {
                return;
            }


            if (
                mobileNav.classList.contains(
                    "open"
                )
            ) {

                icon.className =
                    "fa-solid fa-xmark";

            } else {

                icon.className =
                    "fa-solid fa-bars";

            }

        }
    );


    mobileNav
        .querySelectorAll("a")
        .forEach(link => {

            link.addEventListener(
                "click",
                () => {

                    mobileNav.classList.remove(
                        "open"
                    );


                    const icon =
                        mobileMenuBtn.querySelector(
                            "i"
                        );


                    if (icon) {

                        icon.className =
                            "fa-solid fa-bars";

                    }

                }
            );

        });

}


/* =========================================================
   ADD TO CART
   ========================================================= */

function addToCart(productId) {

    const product =
        allProducts.find(
            item =>
                Number(item.id) ===
                Number(productId)
        );


    if (!product) {

        console.error(
            "Product not found:",
            productId
        );

        showToast(
            "Product not found."
        );

        return;

    }


    const existingItem =
        cart.find(
            item =>
                Number(item.id) ===
                Number(productId)
        );


    const price =
        product.discountPrice !== null &&
        product.discountPrice !== undefined &&
        product.discountPrice !== ""
            ? Number(product.discountPrice)
            : Number(product.price);


    if (existingItem) {

        existingItem.quantity =
            Number(existingItem.quantity || 0) + 1;

    } else {

        cart.push({

            id: Number(product.id),

            name:
                product.name ||
                "Food Item",

            price: price,

            image:
                product.image || "",

            quantity: 1

        });

    }


    saveCart();

    updateCartCount();


    showToast(
        `${product.name} added to cart`
    );

}


/* =========================================================
   REMOVE FROM CART
   ========================================================= */

function removeFromCart(productId) {

    cart =
        cart.filter(
            item =>
                Number(item.id) !==
                Number(productId)
        );


    saveCart();

    updateCartCount();

}


/* =========================================================
   CHANGE CART QUANTITY
   ========================================================= */

function changeCartQuantity(
    productId,
    change
) {

    const item =
        cart.find(
            product =>
                Number(product.id) ===
                Number(productId)
        );


    if (!item) {
        return;
    }


    item.quantity =
        Number(item.quantity || 0) +
        Number(change);


    if (item.quantity <= 0) {

        removeFromCart(productId);

        return;

    }


    saveCart();

    updateCartCount();

}


/* =========================================================
   SAVE CART
   ========================================================= */

function saveCart() {

    try {

        localStorage.setItem(
            "sriJiCart",
            JSON.stringify(cart)
        );

        console.log(
            "Cart saved:",
            cart
        );

    } catch (error) {

        console.error(
            "Unable to save cart:",
            error
        );

    }

}


/* =========================================================
   UPDATE CART COUNT
   ========================================================= */

function updateCartCount() {

    const totalItems =
        cart.reduce(
            (total, item) => {

                return (
                    total +
                    Number(
                        item.quantity || 0
                    )
                );

            },
            0
        );


    if (cartCount) {

        cartCount.textContent =
            totalItems;

    }


    document
        .querySelectorAll(".cart-count")
        .forEach(element => {

            element.textContent =
                totalItems;

        });

}


/* =========================================================
   GET CART
   ========================================================= */

function getCart() {

    return cart;

}


/* =========================================================
   CART TOTAL
   ========================================================= */

function getCartTotal() {

    return cart.reduce(
        (total, item) => {

            return (
                total +
                Number(item.price || 0) *
                Number(item.quantity || 0)
            );

        },
        0
    );

}


/* =========================================================
   WISHLIST
   ========================================================= */

function toggleWishlist(
    productId,
    button
) {

    let wishlist = [];


    try {

        wishlist =
            JSON.parse(
                localStorage.getItem(
                    "sriJiWishlist"
                )
            ) || [];

    } catch (error) {

        wishlist = [];

    }


    const numericId =
        Number(productId);


    const index =
        wishlist.indexOf(
            numericId
        );


    if (index === -1) {

        wishlist.push(
            numericId
        );


        if (button) {

            button.innerHTML =
                '<i class="fa-solid fa-heart"></i>';

            button.style.color =
                "#ef4444";

        }


        showToast(
            "Added to wishlist"
        );

    } else {

        wishlist.splice(
            index,
            1
        );


        if (button) {

            button.innerHTML =
                '<i class="fa-regular fa-heart"></i>';

            button.style.color =
                "";

        }


        showToast(
            "Removed from wishlist"
        );

    }


    localStorage.setItem(
        "sriJiWishlist",
        JSON.stringify(wishlist)
    );

}


/* =========================================================
   TOAST
   ========================================================= */

function showToast(message) {

    const toast =
        document.getElementById("toast");

    const toastMessage =
        document.getElementById(
            "toastMessage"
        );


    if (!toast) {
        return;
    }


    if (toastMessage) {

        toastMessage.textContent =
            message;

    } else {

        toast.textContent =
            message;

    }


    toast.classList.add(
        "show"
    );


    clearTimeout(
        window.toastTimer
    );


    window.toastTimer =
        setTimeout(() => {

            toast.classList.remove(
                "show"
            );

        }, 2500);

}


/* =========================================================
   HTML ESCAPE
   ========================================================= */

function escapeHTML(value) {

    return String(value ?? "")
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}


/* =========================================================
   GLOBAL FUNCTIONS
   ========================================================= */

window.loadProducts =
    loadProducts;

window.displayProducts =
    displayProducts;

window.addToCart =
    addToCart;

window.removeFromCart =
    removeFromCart;

window.changeCartQuantity =
    changeCartQuantity;

window.toggleWishlist =
    toggleWishlist;

window.showToast =
    showToast;

window.getCart =
    getCart;

window.getCartTotal =
    getCartTotal;