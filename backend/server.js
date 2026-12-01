require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();

const PORT = Number(process.env.PORT) || 5000;

/* =========================================================
   PATHS
========================================================= */

const BACKEND_DIR = __dirname;
const FRONTEND_DIR = path.resolve(BACKEND_DIR, "..", "frontend");

const PRODUCTS_FILE = path.join(BACKEND_DIR, "products.json");
const USERS_FILE = path.join(BACKEND_DIR, "users.json");
const ORDERS_FILE = path.join(BACKEND_DIR, "orders.json");


/* =========================================================
   MIDDLEWARE
========================================================= */

app.use(cors());

app.use(
    express.json({
        limit: "10mb"
    })
);


/* =========================================================
   FRONTEND
========================================================= */

if (fs.existsSync(FRONTEND_DIR)) {

    app.use(
        "/frontend",
        express.static(FRONTEND_DIR)
    );

    console.log(
        "Frontend folder found:",
        FRONTEND_DIR
    );

} else {

    console.error(
        "ERROR: Frontend folder not found:",
        FRONTEND_DIR
    );

}


/* =========================================================
   HELPER FUNCTIONS
========================================================= */

function ensureFile(filePath, defaultData = []) {

    try {

        if (!fs.existsSync(filePath)) {

            fs.writeFileSync(
                filePath,
                JSON.stringify(
                    defaultData,
                    null,
                    2
                ),
                "utf8"
            );

        }

    } catch (error) {

        console.error(
            "File creation error:",
            filePath,
            error.message
        );

    }

}


function readJSON(filePath, defaultData = []) {

    try {

        ensureFile(
            filePath,
            defaultData
        );

        const data = fs.readFileSync(
            filePath,
            "utf8"
        );

        if (!data.trim()) {
            return defaultData;
        }

        return JSON.parse(data);

    } catch (error) {

        console.error(
            "JSON read error:",
            filePath,
            error.message
        );

        return defaultData;

    }

}


function writeJSON(filePath, data) {

    fs.writeFileSync(
        filePath,
        JSON.stringify(
            data,
            null,
            2
        ),
        "utf8"
    );

}


function asArray(data) {

    if (Array.isArray(data)) {
        return data;
    }

    if (
        data &&
        Array.isArray(data.products)
    ) {
        return data.products;
    }

    if (
        data &&
        Array.isArray(data.users)
    ) {
        return data.users;
    }

    if (
        data &&
        Array.isArray(data.orders)
    ) {
        return data.orders;
    }

    return [];

}


function getNextId(items) {

    if (
        !Array.isArray(items) ||
        items.length === 0
    ) {
        return Date.now();
    }

    const numbers = items
        .map(item => Number(item.id))
        .filter(
            id => Number.isFinite(id)
        );

    if (numbers.length === 0) {
        return Date.now();
    }

    return Math.max(...numbers) + 1;

}


function sendSuccess(
    res,
    data = {},
    statusCode = 200
) {

    return res
        .status(statusCode)
        .json({
            success: true,
            ...data
        });

}


function sendError(
    res,
    message,
    statusCode = 400
) {

    return res
        .status(statusCode)
        .json({
            success: false,
            message
        });

}


/* =========================================================
   PASSWORD HELPERS
========================================================= */

/*
    New users:
    password is stored as a secure scrypt hash.

    Old users:
    If users.json already contains an old plain password,
    login will still work and password will automatically
    be converted to a hash after successful login.
*/

function hashPassword(password) {

    const salt =
        crypto.randomBytes(16).toString("hex");

    const hash =
        crypto
            .scryptSync(
                password,
                salt,
                64
            )
            .toString("hex");

    return `scrypt$${salt}$${hash}`;

}


function verifyPassword(password, storedPassword) {

    if (
        !storedPassword ||
        typeof storedPassword !== "string"
    ) {
        return false;
    }


    /* New hashed password */

    if (
        storedPassword.startsWith("scrypt$")
    ) {

        const parts =
            storedPassword.split("$");

        if (parts.length !== 3) {
            return false;
        }

        const salt = parts[1];
        const storedHash = parts[2];

        try {

            const calculatedHash =
                crypto
                    .scryptSync(
                        password,
                        salt,
                        64
                    )
                    .toString("hex");

            return crypto.timingSafeEqual(
                Buffer.from(
                    calculatedHash,
                    "hex"
                ),
                Buffer.from(
                    storedHash,
                    "hex"
                )
            );

        } catch (error) {

            return false;

        }

    }


    /* Old plain-text password */

    return storedPassword === password;

}


function removePassword(user) {

    if (!user) {
        return null;
    }

    return {
        id: user.id,
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        createdAt: user.createdAt || ""
    };

}


/* =========================================================
   DATABASE FILES
========================================================= */

ensureFile(
    PRODUCTS_FILE,
    []
);

ensureFile(
    USERS_FILE,
    []
);

ensureFile(
    ORDERS_FILE,
    []
);


/* =========================================================
   API HOME
========================================================= */

app.get(
    "/api",
    (req, res) => {

        return sendSuccess(
            res,
            {
                message:
                    "Sri Ji Cafe API is running"
            }
        );

    }
);


/* =========================================================
   HEALTH CHECK
========================================================= */

app.get(
    "/api/health",
    (req, res) => {

        return sendSuccess(
            res,
            {
                message:
                    "Server is healthy"
            }
        );

    }
);


/* =========================================================
   PRODUCTS
========================================================= */


/* GET ALL PRODUCTS */

app.get(
    "/api/products",
    (req, res) => {

        try {

            const products =
                asArray(
                    readJSON(
                        PRODUCTS_FILE,
                        []
                    )
                );

            return sendSuccess(
                res,
                {
                    products
                }
            );

        } catch (error) {

            console.error(
                "Products GET error:",
                error
            );

            return sendError(
                res,
                "Failed to load products",
                500
            );

        }

    }
);


/* GET SINGLE PRODUCT */

app.get(
    "/api/products/:id",
    (req, res) => {

        try {

            const products =
                asArray(
                    readJSON(
                        PRODUCTS_FILE,
                        []
                    )
                );

            const product =
                products.find(
                    item =>
                        String(item.id) ===
                        String(req.params.id)
                );

            if (!product) {

                return sendError(
                    res,
                    "Product not found",
                    404
                );

            }

            return sendSuccess(
                res,
                {
                    product
                }
            );

        } catch (error) {

            console.error(
                "Single product error:",
                error
            );

            return sendError(
                res,
                "Failed to load product",
                500
            );

        }

    }
);


/* ADD PRODUCT */

app.post(
    "/api/products",
    (req, res) => {

        try {

            const products =
                asArray(
                    readJSON(
                        PRODUCTS_FILE,
                        []
                    )
                );

            const body =
                req.body || {};

            const name =
                String(
                    body.name || ""
                ).trim();

            if (!name) {

                return sendError(
                    res,
                    "Product name is required"
                );

            }

            const product = {

                id:
                    getNextId(products),

                name,

                price:
                    Number(body.price) || 0,

                category:
                    String(
                        body.category ||
                        "Food"
                    ).trim(),

                image:
                    String(
                        body.image || ""
                    ).trim(),

                description:
                    String(
                        body.description || ""
                    ).trim(),

                available:
                    body.available !== false

            };

            products.push(product);

            writeJSON(
                PRODUCTS_FILE,
                products
            );

            return sendSuccess(
                res,
                {
                    message:
                        "Product added successfully",

                    product
                },
                201
            );

        } catch (error) {

            console.error(
                "Add product error:",
                error
            );

            return sendError(
                res,
                "Failed to add product",
                500
            );

        }

    }
);


/* UPDATE PRODUCT */

app.put(
    "/api/products/:id",
    (req, res) => {

        try {

            const products =
                asArray(
                    readJSON(
                        PRODUCTS_FILE,
                        []
                    )
                );

            const index =
                products.findIndex(
                    item =>
                        String(item.id) ===
                        String(req.params.id)
                );

            if (index === -1) {

                return sendError(
                    res,
                    "Product not found",
                    404
                );

            }

            const oldProduct =
                products[index];

            const body =
                req.body || {};

            const updatedProduct = {

                ...oldProduct,

                ...body,

                id:
                    oldProduct.id

            };

            if (
                body.price !== undefined
            ) {

                updatedProduct.price =
                    Number(body.price) || 0;

            }

            if (
                body.name !== undefined
            ) {

                updatedProduct.name =
                    String(
                        body.name
                    ).trim();

            }

            if (
                body.category !== undefined
            ) {

                updatedProduct.category =
                    String(
                        body.category
                    ).trim();

            }

            if (
                body.image !== undefined
            ) {

                updatedProduct.image =
                    String(
                        body.image
                    ).trim();

            }

            if (
                body.description !== undefined
            ) {

                updatedProduct.description =
                    String(
                        body.description
                    ).trim();

            }

            if (
                body.available !== undefined
            ) {

                updatedProduct.available =
                    Boolean(
                        body.available
                    );

            }

            products[index] =
                updatedProduct;

            writeJSON(
                PRODUCTS_FILE,
                products
            );

            return sendSuccess(
                res,
                {
                    message:
                        "Product updated successfully",

                    product:
                        updatedProduct
                }
            );

        } catch (error) {

            console.error(
                "Update product error:",
                error
            );

            return sendError(
                res,
                "Failed to update product",
                500
            );

        }

    }
);


/* DELETE PRODUCT */

app.delete(
    "/api/products/:id",
    (req, res) => {

        try {

            const products =
                asArray(
                    readJSON(
                        PRODUCTS_FILE,
                        []
                    )
                );

            const index =
                products.findIndex(
                    item =>
                        String(item.id) ===
                        String(req.params.id)
                );

            if (index === -1) {

                return sendError(
                    res,
                    "Product not found",
                    404
                );

            }

            products.splice(
                index,
                1
            );

            writeJSON(
                PRODUCTS_FILE,
                products
            );

            return sendSuccess(
                res,
                {
                    message:
                        "Product deleted successfully"
                }
            );

        } catch (error) {

            console.error(
                "Delete product error:",
                error
            );

            return sendError(
                res,
                "Failed to delete product",
                500
            );

        }

    }
);


/* =========================================================
   USERS
========================================================= */


/* GET USERS */

app.get(
    "/api/users",
    (req, res) => {

        try {

            const users =
                asArray(
                    readJSON(
                        USERS_FILE,
                        []
                    )
                );

            /*
                Never send passwords to frontend/admin panel.
            */

            const safeUsers =
                users.map(
                    removePassword
                );

            return sendSuccess(
                res,
                {
                    users:
                        safeUsers
                }
            );

        } catch (error) {

            console.error(
                "Get users error:",
                error
            );

            return sendError(
                res,
                "Failed to load users",
                500
            );

        }

    }
);


/* =========================================================
   REGISTER
========================================================= */

app.post(
    "/api/register",
    (req, res) => {

        try {

            const users =
                asArray(
                    readJSON(
                        USERS_FILE,
                        []
                    )
                );

            const body =
                req.body || {};

            const name =
                String(
                    body.name || ""
                ).trim();

            const email =
                String(
                    body.email || ""
                )
                .trim()
                .toLowerCase();

            const password =
                String(
                    body.password || ""
                );

            const phone =
                String(
                    body.phone || ""
                ).trim();


            if (!name) {

                return sendError(
                    res,
                    "Name is required"
                );

            }


            if (!email) {

                return sendError(
                    res,
                    "Email is required"
                );

            }


            if (!password) {

                return sendError(
                    res,
                    "Password is required"
                );

            }


            if (password.length < 4) {

                return sendError(
                    res,
                    "Password must be at least 4 characters"
                );

            }


            const existingUser =
                users.find(
                    user =>
                        String(
                            user.email || ""
                        )
                        .trim()
                        .toLowerCase() ===
                        email
                );


            if (existingUser) {

                return sendError(
                    res,
                    "Email already registered",
                    409
                );

            }


            const user = {

                id:
                    String(
                        Date.now()
                    ),

                name,

                email,

                password:
                    hashPassword(
                        password
                    ),

                phone,

                createdAt:
                    new Date().toISOString()

            };


            users.push(user);


            writeJSON(
                USERS_FILE,
                users
            );


            return sendSuccess(
                res,
                {
                    message:
                        "Registration successful",

                    user:
                        removePassword(user)
                },
                201
            );

        } catch (error) {

            console.error(
                "Register error:",
                error
            );

            return sendError(
                res,
                "Registration failed",
                500
            );

        }

    }
);


/* =========================================================
   USER LOGIN
========================================================= */

app.post(
    "/api/login",
    (req, res) => {

        try {

            const users =
                asArray(
                    readJSON(
                        USERS_FILE,
                        []
                    )
                );

            const body =
                req.body || {};

            const email =
                String(
                    body.email || ""
                )
                .trim()
                .toLowerCase();

            const password =
                String(
                    body.password || ""
                );


            const userIndex =
                users.findIndex(
                    item =>
                        String(
                            item.email || ""
                        )
                        .trim()
                        .toLowerCase() ===
                        email
                );


            if (userIndex === -1) {

                return sendError(
                    res,
                    "Invalid email or password",
                    401
                );

            }


            const user =
                users[userIndex];


            const passwordValid =
                verifyPassword(
                    password,
                    user.password
                );


            if (!passwordValid) {

                return sendError(
                    res,
                    "Invalid email or password",
                    401
                );

            }


            /*
                Automatically upgrade an old
                plain-text password to a hash.
            */

            if (
                !String(
                    user.password || ""
                ).startsWith("scrypt$")
            ) {

                user.password =
                    hashPassword(
                        password
                    );

                users[userIndex] =
                    user;

                writeJSON(
                    USERS_FILE,
                    users
                );

            }


            return sendSuccess(
                res,
                {
                    message:
                        "Login successful",

                    user:
                        removePassword(user)
                }
            );

        } catch (error) {

            console.error(
                "Login error:",
                error
            );

            return sendError(
                res,
                "Login failed",
                500
            );

        }

    }
);


/* =========================================================
   ADMIN LOGIN
========================================================= */

app.post(
    "/api/admin/login",
    (req, res) => {

        try {

            const adminEmail =
                String(
                    process.env.ADMIN_EMAIL ||
                    ""
                )
                .trim()
                .toLowerCase();

            const adminPassword =
                String(
                    process.env.ADMIN_PASSWORD ||
                    ""
                );


            if (
                !adminEmail ||
                !adminPassword
            ) {

                console.error(
                    "ADMIN_EMAIL or ADMIN_PASSWORD is missing."
                );

                return sendError(
                    res,
                    "Admin login is not configured",
                    500
                );

            }


            const body =
                req.body || {};

            const email =
                String(
                    body.email ||
                    body.username ||
                    ""
                )
                .trim()
                .toLowerCase();

            const password =
                String(
                    body.password ||
                    ""
                );


            if (
                email !== adminEmail ||
                password !== adminPassword
            ) {

                return sendError(
                    res,
                    "Invalid admin credentials",
                    401
                );

            }


            return sendSuccess(
                res,
                {
                    message:
                        "Admin login successful",

                    admin: {

                        email:
                            adminEmail,

                        name:
                            "Sri Ji Cafe Admin"

                    }
                }
            );

        } catch (error) {

            console.error(
                "Admin login error:",
                error
            );

            return sendError(
                res,
                "Admin login failed",
                500
            );

        }

    }
);


/* =========================================================
   ORDERS
========================================================= */


/* GET ALL ORDERS */

app.get(
    "/api/orders",
    (req, res) => {

        try {

            const orders =
                asArray(
                    readJSON(
                        ORDERS_FILE,
                        []
                    )
                );


            orders.sort(
                (a, b) =>
                    new Date(
                        b.createdAt || 0
                    ).getTime() -
                    new Date(
                        a.createdAt || 0
                    ).getTime()
            );


            return sendSuccess(
                res,
                {
                    orders
                }
            );

        } catch (error) {

            console.error(
                "Get orders error:",
                error
            );

            return sendError(
                res,
                "Failed to load orders",
                500
            );

        }

    }
);


/* GET ORDERS BY USER */

app.get(
    "/api/orders/user/:userId",
    (req, res) => {

        try {

            const orders =
                asArray(
                    readJSON(
                        ORDERS_FILE,
                        []
                    )
                );


            const userId =
                String(
                    req.params.userId
                );


            const userOrders =
                orders.filter(
                    order =>
                        String(
                            order.userId || ""
                        ) ===
                        userId
                );


            userOrders.sort(
                (a, b) =>
                    new Date(
                        b.createdAt || 0
                    ).getTime() -
                    new Date(
                        a.createdAt || 0
                    ).getTime()
            );


            return sendSuccess(
                res,
                {
                    orders:
                        userOrders
                }
            );

        } catch (error) {

            console.error(
                "User orders error:",
                error
            );

            return sendError(
                res,
                "Failed to load user orders",
                500
            );

        }

    }
);


/* GET SINGLE ORDER */

app.get(
    "/api/orders/:id",
    (req, res) => {

        try {

            const orders =
                asArray(
                    readJSON(
                        ORDERS_FILE,
                        []
                    )
                );


            const order =
                orders.find(
                    item =>
                        String(item.id) ===
                        String(req.params.id)
                );


            if (!order) {

                return sendError(
                    res,
                    "Order not found",
                    404
                );

            }


            return sendSuccess(
                res,
                {
                    order
                }
            );

        } catch (error) {

            console.error(
                "Single order error:",
                error
            );

            return sendError(
                res,
                "Failed to load order",
                500
            );

        }

    }
);


/* CREATE ORDER */

app.post(
    "/api/orders",
    (req, res) => {

        try {

            const orders =
                asArray(
                    readJSON(
                        ORDERS_FILE,
                        []
                    )
                );


            const body =
                req.body || {};


            const now =
                new Date().toISOString();


            const customer =
                body.customer &&
                typeof body.customer === "object"
                    ? body.customer
                    : {};


            const newOrder = {

                id:
                    body.id ||
                    `SJC-${Date.now()}`,

                userId:
                    body.userId || "",

                customer: {

                    name:
                        body.customerName ||
                        customer.name ||
                        "",

                    phone:
                        body.phone ||
                        customer.phone ||
                        "",

                    address:
                        body.address ||
                        customer.address ||
                        "",

                    city:
                        body.city ||
                        customer.city ||
                        "",

                    pincode:
                        body.pincode ||
                        customer.pincode ||
                        ""

                },

                customerName:
                    body.customerName ||
                    customer.name ||
                    "",

                phone:
                    body.phone ||
                    customer.phone ||
                    "",

                address:
                    body.address ||
                    customer.address ||
                    "",

                city:
                    body.city ||
                    customer.city ||
                    "",

                pincode:
                    body.pincode ||
                    customer.pincode ||
                    "",

                items:
                    Array.isArray(
                        body.items
                    )
                        ? body.items
                        : [],

                subtotal:
                    Number(
                        body.subtotal
                    ) || 0,

                discount:
                    Number(
                        body.discount
                    ) || 0,

                deliveryFee:
                    Number(
                        body.deliveryFee
                    ) || 0,

                total:
                    Number(
                        body.total
                    ) || 0,

                paymentMethod:
                    body.paymentMethod ||
                    "COD",

                status:
                    body.status ||
                    "Pending",

                createdAt:
                    body.createdAt ||
                    now,

                updatedAt:
                    now

            };


            orders.unshift(
                newOrder
            );


            writeJSON(
                ORDERS_FILE,
                orders
            );


            return sendSuccess(
                res,
                {
                    message:
                        "Order created successfully",

                    order:
                        newOrder
                },
                201
            );

        } catch (error) {

            console.error(
                "Create order error:",
                error
            );

            return sendError(
                res,
                "Failed to create order",
                500
            );

        }

    }
);


/* UPDATE ORDER STATUS */

app.put(
    "/api/orders/:id/status",
    (req, res) => {

        try {

            const orders =
                asArray(
                    readJSON(
                        ORDERS_FILE,
                        []
                    )
                );


            const index =
                orders.findIndex(
                    order =>
                        String(
                            order.id
                        ) ===
                        String(
                            req.params.id
                        )
                );


            if (index === -1) {

                return sendError(
                    res,
                    "Order not found",
                    404
                );

            }


            const body =
                req.body || {};


            const newStatus =
                String(
                    body.status || ""
                ).trim();


            if (!newStatus) {

                return sendError(
                    res,
                    "Status is required"
                );

            }


            const allowedStatuses = [
                "Pending",
                "Confirmed",
                "Preparing",
                "Delivered",
                "Cancelled"
            ];


            const matchedStatus =
                allowedStatuses.find(
                    status =>
                        status.toLowerCase() ===
                        newStatus.toLowerCase()
                );


            if (!matchedStatus) {

                return sendError(
                    res,
                    "Invalid order status"
                );

            }


            orders[index].status =
                matchedStatus;

            orders[index].updatedAt =
                new Date().toISOString();


            writeJSON(
                ORDERS_FILE,
                orders
            );


            return sendSuccess(
                res,
                {
                    message:
                        "Order status updated successfully",

                    order:
                        orders[index]
                }
            );

        } catch (error) {

            console.error(
                "Order status error:",
                error
            );

            return sendError(
                res,
                "Failed to update order status",
                500
            );

        }

    }
);


/* =========================================================
   ADMIN STATS
========================================================= */

app.get(
    "/api/admin/stats",
    (req, res) => {

        try {

            const products =
                asArray(
                    readJSON(
                        PRODUCTS_FILE,
                        []
                    )
                );


            const users =
                asArray(
                    readJSON(
                        USERS_FILE,
                        []
                    )
                );


            const orders =
                asArray(
                    readJSON(
                        ORDERS_FILE,
                        []
                    )
                );


            const activeOrders =
                orders.filter(
                    order =>
                        String(
                            order.status || ""
                        ).toLowerCase() !==
                        "cancelled"
                );


            const deliveredOrders =
                orders.filter(
                    order =>
                        String(
                            order.status || ""
                        ).toLowerCase() ===
                        "delivered"
                );


            const totalRevenue =
                deliveredOrders.reduce(
                    (sum, order) =>
                        sum +
                        (
                            Number(
                                order.total
                            ) || 0
                        ),
                    0
                );


            return sendSuccess(
                res,
                {
                    stats: {

                        totalProducts:
                            products.length,

                        totalUsers:
                            users.length,

                        totalOrders:
                            orders.length,

                        activeOrders:
                            activeOrders.length,

                        deliveredOrders:
                            deliveredOrders.length,

                        totalRevenue:
                            totalRevenue

                    }
                }
            );

        } catch (error) {

            console.error(
                "Stats error:",
                error
            );

            return sendError(
                res,
                "Failed to load admin stats",
                500
            );

        }

    }
);


/* =========================================================
   API 404
========================================================= */

app.use(
    "/api",
    (req, res) => {

        return sendError(
            res,
            "API route not found",
            404
        );

    }
);


/* =========================================================
   GLOBAL ERROR HANDLER
========================================================= */

app.use(
    (error, req, res, next) => {

        console.error(
            "SERVER ERROR:",
            error
        );


        if (res.headersSent) {
            return next(error);
        }


        return res
            .status(500)
            .json({
                success: false,
                message:
                    "Internal server error"
            });

    }
);


/* =========================================================
   START SERVER
========================================================= */

app.listen(
    PORT,
    () => {

        console.log("");
        console.log(
            "======================================"
        );

        console.log(
            "      SRI JI CAFE SERVER RUNNING"
        );

        console.log(
            "======================================"
        );

        console.log(
            `Backend API: http://localhost:${PORT}/api`
        );

        console.log(
            `Frontend: http://localhost:${PORT}/frontend/`
        );

        console.log(
            `My Orders: http://localhost:${PORT}/frontend/my-orders.html`
        );

        console.log(
            `Admin Login: http://localhost:${PORT}/frontend/admin-login.html`
        );

        console.log("");

        console.log(
            "Admin credentials loaded from .env"
        );

        console.log(
            "======================================"
        );

    }
);