const API = "http://localhost:5000/api";

/* ---------- SCREEN SWITCH ---------- */

function showLanding() {
    document.getElementById("loginOptionsScreen").style.display = "none";
    document.getElementById("userAuthScreen").style.display = "none";
    document.getElementById("hotelAuthScreen").style.display = "none";
    document.getElementById("adminAuthScreen").style.display = "none";
    document.getElementById("userDashScreen").style.display = "none";
    document.getElementById("hotelDashScreen").style.display = "none";
    document.getElementById("adminDashScreen").style.display = "none";
    document.getElementById("landingScreen").style.display = "block";
}

function showLoginOptions() {
    document.getElementById("landingScreen").style.display = "none";
    document.getElementById("userAuthScreen").style.display = "none";
    document.getElementById("hotelAuthScreen").style.display = "none";
    document.getElementById("adminAuthScreen").style.display = "none";
    document.getElementById("loginOptionsScreen").style.display = "block";
}

function showUserAuth() {
    document.getElementById("landingScreen").style.display = "none";
    document.getElementById("loginOptionsScreen").style.display = "none";
    document.getElementById("hotelAuthScreen").style.display = "none";
    document.getElementById("adminAuthScreen").style.display = "none";
    document.getElementById("userAuthScreen").style.display = "block";
    toggleUserAuthMode('login');
}

function showHotelAuth() {
    document.getElementById("landingScreen").style.display = "none";
    document.getElementById("loginOptionsScreen").style.display = "none";
    document.getElementById("userAuthScreen").style.display = "none";
    document.getElementById("adminAuthScreen").style.display = "none";
    document.getElementById("hotelAuthScreen").style.display = "block";
    toggleHotelAuthMode('login');
}

function showAdminAuth() {
    document.getElementById("landingScreen").style.display = "none";
    document.getElementById("loginOptionsScreen").style.display = "none";
    document.getElementById("userAuthScreen").style.display = "none";
    document.getElementById("hotelAuthScreen").style.display = "none";
    document.getElementById("adminAuthScreen").style.display = "block";
}

function toggleUserAuthMode(mode) {
    if (mode === 'register') {
        document.getElementById("userLoginSection").style.display = "none";
        document.getElementById("userRegisterSection").style.display = "block";
    } else {
        document.getElementById("userLoginSection").style.display = "block";
        document.getElementById("userRegisterSection").style.display = "none";
    }
}

function toggleHotelAuthMode(mode) {
    if (mode === 'register') {
        document.getElementById("hotelLoginSection").style.display = "none";
        document.getElementById("hotelRegisterSection").style.display = "block";
    } else {
        document.getElementById("hotelLoginSection").style.display = "block";
        document.getElementById("hotelRegisterSection").style.display = "none";
    }
}

/* ---------- NAVBAR AUTHENTICATION STATUS ---------- */

function updateAuthStatus() {
    const userToken = localStorage.getItem("user_token");
    const hotelToken = localStorage.getItem("hotel_token");
    const adminToken = localStorage.getItem("admin_token");

    const isLoggedIn = !!(userToken || hotelToken || adminToken);

    // Show/hide buttons based on login status
    document.getElementById("loginBtn").style.display = isLoggedIn ? "none" : "block";
    document.getElementById("logoutBtn").style.display = isLoggedIn ? "block" : "none";
}

// Initialize auth status and loader on page load
window.addEventListener("load", function () {
    const adminToken = localStorage.getItem("admin_token");
    const userToken = localStorage.getItem("user_token");
    const hotelToken = localStorage.getItem("hotel_token");

    if (adminToken) {
        document.getElementById("landingScreen").style.display = "none";
        document.getElementById("adminDashScreen").style.display = "block";
        loadAdminDashboardStats();
        loadAdminOrders();
        updateAdminUI();
    } else if (userToken) {
        document.getElementById("landingScreen").style.display = "none";
        document.getElementById("userDashScreen").style.display = "block";
        loadFoods(true);
        loadOrders();
    } else if (hotelToken) {
        document.getElementById("landingScreen").style.display = "none";
        document.getElementById("userDashScreen").style.display = "none";
        document.getElementById("hotelDashScreen").style.display = "block";
        loadHotelFoods();
        loadHotelOrders();
    }

    updateAuthStatus();

    // Hide loader
    const loader = document.getElementById("loader");
    setTimeout(() => {
        if (loader) loader.classList.add("loader-hidden");
    }, 2000); // Match refined 2s animation duration
});

function logout() {
    localStorage.clear();
    location.reload();
}

/* ---------- ADMIN AUTHENTICATION ---------- */

async function adminLogin() {
    const email = document.getElementById("adminEmail").value;
    const password = document.getElementById("adminPassword").value;

    if (!email || !password) {
        alert("Please enter both email and password");
        return;
    }

    try {
        const res = await fetch(`${API}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password, role: "admin" })
        });

        const data = await res.json();

        if (data.token) {
            // Store admin data and token
            localStorage.setItem("admin_token", data.token);
            localStorage.setItem("admin_user", JSON.stringify(data.user));
            localStorage.setItem("admin_role", data.role);
            localStorage.setItem("admin_permissions", JSON.stringify(data.permissions));

            // Hide login screen and show dashboard
            document.getElementById("adminAuthScreen").style.display = "none";
            document.getElementById("adminDashScreen").style.display = "block";

            // Load admin data
            loadAdminDashboardStats();
            loadAdminOrders();
            updateAdminUI();

            // Update navbar buttons
            updateAuthStatus();

        } else {
            alert(data.message || "Invalid admin credentials");
        }
    } catch (error) {
        console.error("Admin login error:", error);
        alert("Login failed. Please try again.");
    }
}

function updateAdminUI() {
    const adminUser = JSON.parse(localStorage.getItem("admin_user"));
    if (adminUser) {
        document.getElementById("adminWelcome").textContent = `Welcome, ${adminUser.email}`;
    }
}

/* ---------- ADMIN DASHBOARD FUNCTIONS ---------- */

async function loadAdminOrders() {
    const token = localStorage.getItem("admin_token");

    if (!token) {
        alert("Please login again");
        showAdminAuth();
        return;
    }

    try {
        const dateFilter = document.getElementById("orderDateFilter")?.value || "";
        let url = `${API}/admin/orders`;
        if (dateFilter) url += `?date=${dateFilter}`;

        // Sync stats with date filter
        loadAdminDashboardStats(dateFilter);

        const res = await fetch(url, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (res.status === 401 || res.status === 403) {
            alert("Session expired. Please login again.");
            logout();
            return;
        }

        const orders = await res.json();

        const table = document.getElementById("adminOrders");
        table.innerHTML = "";

        if (orders.length === 0) {
            table.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #666;">No orders found</td></tr>';
            return;
        }

        orders.forEach(o => {
            const statusClass = getStatusClass(o.status);
            const orderDate = new Date(o.created_at).toLocaleString('en-GB', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });

            table.innerHTML += `
<tr>
<td>${o.user}</td>
<td>${orderDate}</td>
<td>${o.hotel}</td>
<td>${o.food_name}</td>
<td>${o.quantity}</td>
<td><span class="status-badge ${statusClass}">${o.status}</span></td>
<td>
    <select onchange="updateOrderStatus(${o.id}, this.value)" class="status-select">
        <option value="">Change Status</option>
        <option value="Placed">Placed</option>
        <option value="Paid">Paid</option>
        <option value="Preparing">Preparing</option>
        <option value="Ready">Ready</option>
        <option value="Picked Up">Picked Up</option>
        <option value="Delivered">Delivered</option>
        <option value="Cancelled">Cancelled</option>
    </select>
</td>
<td>
    <button onclick="deleteOrder(${o.id})" class="delete-btn">Delete</button>
</td>
</tr>
`;
        });

        // Update stats
        // updateAdminStats(orders); -> now handled by loadAdminDashboardStats
    } catch (error) {
        console.error("Error loading admin orders:", error);
        alert("Failed to load orders");
    }
}

let activeAdminTab = 'orders';

function showAdminTab(tab) {
    activeAdminTab = tab;

    // Update buttons
    const btns = document.querySelectorAll('.tab-btn');
    btns.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // Hide all sections
    document.getElementById('adminOrdersSection').style.display = 'none';
    document.getElementById('adminHotelsSection').style.display = 'none';
    document.getElementById('adminUsersSection').style.display = 'none';

    // Show selected section and load data
    if (tab === 'orders') {
        document.getElementById('adminOrdersSection').style.display = 'block';
        loadAdminOrders();
    } else if (tab === 'hotels') {
        document.getElementById('adminHotelsSection').style.display = 'block';
        loadAdminHotels();
    } else if (tab === 'users') {
        document.getElementById('adminUsersSection').style.display = 'block';
        loadAdminUsers();
    }
}

function refreshCurrentTab() {
    loadAdminDashboardStats();
    if (activeAdminTab === 'orders') loadAdminOrders();
    else if (activeAdminTab === 'hotels') loadAdminHotels();
    else if (activeAdminTab === 'users') loadAdminUsers();
}

async function loadAdminDashboardStats(date = "") {
    const token = localStorage.getItem("admin_token");
    try {
        let url = `${API}/admin/dashboard-stats`;
        if (date) url += `?date=${date}`;

        const res = await fetch(url, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const stats = await res.json();

        document.getElementById("statTotalOrders").textContent = stats.orderCount;
        document.getElementById("statFoodListings").textContent = stats.foodCount;
        document.getElementById("statTodayOrders").textContent = stats.todayCount;

        // Render History
        const historyTable = document.getElementById("adminStatsHistory");
        historyTable.innerHTML = "";
        stats.history.forEach(row => {
            const date = new Date(row.date).toLocaleDateString();
            historyTable.innerHTML += `
                <tr>
                    <td>${date}</td>
                    <td>${row.count}</td>
                </tr>
            `;
        });
    } catch (err) {
        console.error("Stats error", err);
    }
}

async function loadAdminHotels() {
    const token = localStorage.getItem("admin_token");
    try {
        const res = await fetch(`${API}/admin/hotels`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const hotels = await res.json();
        const table = document.getElementById("adminHotels");
        table.innerHTML = "";

        hotels.forEach(h => {
            const statusClass = h.status === 'approved' ? 'status-ready' : (h.status === 'pending' ? 'status-placed' : 'status-cancelled');
            table.innerHTML += `
                <tr>
                    <td>${h.hotel_name}</td>
                    <td>${h.owner_name}</td>
                    <td>${h.email}</td>
                    <td>${h.total_orders}</td>
                    <td>${parseFloat(h.rating || 0).toFixed(1)} ⭐</td>
                    <td><span class="status-badge ${statusClass}">${h.status}</span></td>
                    <td>
                        ${h.status !== 'approved' ? `<button onclick="updateHotelStatus(${h.id}, 'approved')" class="status-btn ready-btn">Approve</button>` : ""}
                        ${h.status !== 'rejected' ? `<button onclick="updateHotelStatus(${h.id}, 'rejected')" class="status-btn cancel-btn">Reject</button>` : ""}
                    </td>
                </tr>
            `;
        });
    } catch (err) {
        console.error("Hotels load error", err);
    }
}

async function updateHotelStatus(id, status) {
    const token = localStorage.getItem("admin_token");
    try {
        const res = await fetch(`${API}/admin/hotels/${id}/status`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            body: JSON.stringify({ status })
        });
        if (res.ok) loadAdminHotels();
    } catch (err) {
        console.error(err);
    }
}

async function loadAdminUsers() {
    const token = localStorage.getItem("admin_token");
    try {
        const res = await fetch(`${API}/admin/users`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const users = await res.json();
        const table = document.getElementById("adminUsers");
        table.innerHTML = "";

        users.forEach(u => {
            table.innerHTML += `
                <tr>
                    <td>${u.name}</td>
                    <td>${u.email}</td>
                    <td>${u.total_orders}</td>
                    <td>
                        <button onclick="deleteAdminUser(${u.id})" class="delete-btn">Delete</button>
                    </td>
                </tr>
            `;
        });
    } catch (err) {
        console.error("Users load error", err);
    }
}

async function deleteAdminUser(id) {
    if (!confirm("Are you sure you want to delete this user?")) return;
    const token = localStorage.getItem("admin_token");
    try {
        const res = await fetch(`${API}/admin/users/${id}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) loadAdminUsers();
    } catch (err) {
        console.error(err);
    }
}

// function updateAdminStats is removed to use loadAdminDashboardStats instead.

function getStatusClass(status) {
    const classes = {
        'Placed': 'status-placed',
        'Paid': 'status-ready',
        'Preparing': 'status-preparing',
        'Ready': 'status-ready',
        'Delivered': 'status-delivered',
        'Cancelled': 'status-cancelled',
        'Picked Up': 'status-pickedup',
        'Expired': 'status-expired'
    };
    return classes[status] || 'status-default';
}

async function updateOrderStatus(orderId, newStatus) {
    if (!newStatus) return;

    const token = localStorage.getItem("admin_token");

    try {
        const res = await fetch(`${API}/admin/orders/${orderId}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ status: newStatus })
        });

        if (res.ok) {
            alert("Order status updated successfully");
            loadAdminOrders(); // Refresh the orders
        } else {
            const error = await res.json();
            alert(error.message || "Failed to update order status");
        }
    } catch (error) {
        console.error("Error updating order status:", error);
        alert("Failed to update order status");
    }
}

async function deleteOrder(orderId) {
    if (!confirm("Are you sure you want to delete this order?")) {
        return;
    }

    const token = localStorage.getItem("admin_token");

    try {
        const res = await fetch(`${API}/admin/orders/${orderId}`, {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (res.ok) {
            alert("Order deleted successfully");
            loadAdminOrders(); // Refresh the orders
        } else {
            const error = await res.json();
            alert(error.message || "Failed to delete order");
        }
    } catch (error) {
        console.error("Error deleting order:", error);
        alert("Failed to delete order");
    }
}

async function clearCompletedOrders() {
    const dateFilter = document.getElementById("orderDateFilter")?.value || "";
    const confirmMsg = dateFilter
        ? `Are you sure you want to clear all completed orders for ${dateFilter}?`
        : "Are you sure you want to clear ALL completed orders (Delivered, Picked Up, Cancelled, Expired)?";

    if (!confirm(confirmMsg)) return;

    const token = localStorage.getItem("admin_token");
    try {
        let url = `${API}/admin/orders-bulk/completed`;
        if (dateFilter) url += `?date=${dateFilter}`;

        const res = await fetch(url, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
        });

        const data = await res.json();
        if (res.ok) {
            alert(data.message);
            loadAdminOrders(); // Refresh table
        } else {
            alert(data.message || "Failed to clear orders");
        }
    } catch (err) {
        console.error("Bulk delete error", err);
        alert("Error clearing orders");
    }
}

function exportOrders() {
    const token = localStorage.getItem("admin_token");

    if (!token) {
        alert("Please login again");
        return;
    }

    // Create a simple CSV export
    const table = document.getElementById("adminOrders");
    const rows = table.querySelectorAll("tr");

    if (rows.length <= 1) {
        alert("No orders to export");
        return;
    }

    let csv = "User,Hotel,Food Item,Quantity,Status\n";

    for (let i = 1; i < rows.length; i++) { // Skip header row
        const cells = rows[i].querySelectorAll("td");
        if (cells.length >= 5) {
            const user = cells[0].textContent;
            const hotel = cells[1].textContent;
            const food = cells[2].textContent;
            const quantity = cells[3].textContent;
            const status = cells[4].textContent;

            csv += `"${user}","${hotel}","${food}",${quantity},"${status}"\n`;
        }
    }

    // Download CSV
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    alert("Orders exported successfully!");
}
/* ---------- USER LOGIN ---------- */
async function userLogin() {

    const email = document.getElementById("uEmail").value;
    const password = document.getElementById("uPassword").value;

    if (!email || !password) {
        alert("Please enter both email and password");
        return;
    }

    try {
        const res = await fetch(`${API}/users/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (data.token) {
            // Store user data and token
            localStorage.setItem("user_token", data.token);
            localStorage.setItem("user_id", data.user.id);
            localStorage.setItem("user_data", JSON.stringify(data.user));
            localStorage.setItem("user_role", data.role);

            // Hide login screen
            document.getElementById("userAuthScreen").style.display = "none";

            // Hide hotel dashboard if open
            document.getElementById("hotelDashScreen").style.display = "none";

            // Show user dashboard
            document.getElementById("userDashScreen").style.display = "block";

            // Load hotels instead of all foods
            loadHotels();

            // Load user orders
            loadOrders();

            // Update navbar buttons
            updateAuthStatus();

        } else {
            alert(data.message || "Invalid login credentials");
        }
    } catch (error) {
        console.error("User login error:", error);
        alert("Login failed. Please try again.");
    }
}
async function userRegister() {

    const name = document.getElementById("uRegName").value;
    const email = document.getElementById("uRegEmail").value;
    const password = document.getElementById("uRegPassword").value;

    if (!name || !email || !password) {
        alert("Please fill in all fields");
        return;
    }

    try {
        const res = await fetch("http://localhost:5000/api/users/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password })
        });

        const data = await res.json();
        alert(data.message);

        if (res.ok) {
            // Clear fields and switch to login
            document.getElementById("uRegName").value = "";
            document.getElementById("uRegEmail").value = "";
            document.getElementById("uRegPassword").value = "";
            toggleUserAuthMode('login');
        }
    } catch (err) {
        console.error("User register error:", err);
        alert("Registration failed. Please try again.");
    }

}

/* ---------- HOTEL LOGIN ---------- */

async function hotelLogin() {

    const email = document.getElementById("hEmail").value;
    const password = document.getElementById("hPassword").value;

    if (!email || !password) {
        alert("Please enter both email and password");
        return;
    }

    try {
        const res = await fetch(`${API}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password, role: "hotel" })
        });

        const data = await res.json();

        if (data.token) {
            // Store hotel data and token
            localStorage.setItem("hotel_token", data.token);
            localStorage.setItem("hotel_id", data.user.id);
            localStorage.setItem("hotel_data", JSON.stringify(data.user));
            localStorage.setItem("hotel_role", data.role);

            // Update navbar buttons
            updateAuthStatus();

            // Show dashboard
            document.getElementById("hotelAuthScreen").style.display = "none";
            document.getElementById("userDashScreen").style.display = "none";
            document.getElementById("hotelDashScreen").style.display = "block";

            loadHotelFoods();
            loadHotelOrders();

        } else {
            alert(data.message || "Invalid hotel credentials");
        }
    } catch (error) {
        console.error("Hotel login error:", error);
        alert("Login failed. Please try again.");
    }
}

async function hotelRegister() {

    const hotel_name = document.getElementById("hRegHotelName").value;
    const owner_name = document.getElementById("hRegOwner").value;
    const address = document.getElementById("hRegLocation").value;
    const email = document.getElementById("hRegEmail").value;
    const password = document.getElementById("hRegPassword").value;

    const response = await fetch("http://localhost:5000/api/hotels/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            hotel_name,
            owner_name,
            address,
            email,
            password
        })
    });

    const data = await response.json();
    alert(data.message);

}
/* ---------- LOAD HOTELS ---------- */

async function loadHotels() {
    try {
        const res = await fetch(`${API}/hotels`);
        const hotels = await res.json();
        const grid = document.getElementById("foodGrid");
        if (!grid) return;

        // Update Header
        const header = document.querySelector("#userDashScreen h2");
        if (header) header.textContent = "Available Hotels";

        grid.innerHTML = "";
        // Filter only approved hotels
        const approvedHotels = hotels.filter(h => h.status === 'approved');

        if (approvedHotels.length === 0) {
            grid.innerHTML = "<p style='grid-column: 1/-1; text-align: center;'>No approved hotels available.</p>";
            return;
        }

        approvedHotels.forEach(h => {
            grid.innerHTML += `
                <div class="hotel-card" onclick="loadFoodsByHotel(${h.id}, '${h.hotel_name.replace(/'/g, "\\'")}')">
                    <div class="hotel-icon">🏨</div>
                    <h3>${h.hotel_name}</h3>
                    <p>📍 ${h.address || 'Location not available'}</p>
                    <p>⭐ ${parseFloat(h.rating || 0).toFixed(1)}</p>
                    <button>View Menu</button>
                </div>
            `;
        });
    } catch (err) {
        console.error("Hotels load error", err);
    }
}

async function loadFoodsByHotel(hotelId, hotelName) {
    await loadFoods(true, hotelId, hotelName);
}

/* ---------- LOAD FOODS ---------- */

async function loadFoods(isUser = false, hotelId = null, hotelName = "") {
    try {
        let url = `${API}/food`;
        if (hotelId) {
            url = `${API}/food/hotel/${hotelId}`;
        }

        const res = await fetch(url);
        const foods = await res.json();
        const grid = document.getElementById("foodGrid");
        if (!grid) return;

        // Update Header
        const header = document.querySelector("#userDashScreen h2");
        if (header) {
            header.innerHTML = hotelName ?
                `<span onclick="loadHotels()" style="cursor:pointer; color:var(--primary);">🏨 Hotels</span> > ${hotelName} Menu` :
                "Available Food";
        }

        grid.innerHTML = "";

        if (hotelId) {
            // Add a back button card
            grid.innerHTML += `
                <div class="food-card back-card" onclick="loadHotels()">
                    <div style="font-size: 2rem;">⬅️</div>
                    <h3>Back to Hotels</h3>
                    <p>View other restaurants</p>
                </div>
            `;
        }

        if (foods.length === 0) {
            grid.innerHTML += "<p style='grid-column: 1/-1; text-align: center;'>No food items available from this hotel.</p>";
            return;
        }

        foods.forEach(f => {
            const hName = f.hotel_name || hotelName;
            const hId = hotelId || f.hotel_id;
            const foodNameEsc = (f.food_name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
            const hNameEsc = (hName || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");

            grid.innerHTML += `
                <div class="food-card">
                    <h3>${f.food_name}</h3>
                    <p>${hName}</p>
                    <p>Original ₹${f.original_price}</p>
                    <p>Discount ₹${f.discounted_price}</p>
                    <p>Available: ${f.quantity}</p>
                    ${isUser ? `
                    <div class="qty-stepper">
                        <button type="button" class="qty-btn" onclick="changeFoodQty(${f.id}, -1, ${f.quantity})">−</button>
                        <span id="qty-${f.id}" class="qty-value">1</span>
                        <button type="button" class="qty-btn" onclick="changeFoodQty(${f.id}, 1, ${f.quantity})">+</button>
                    </div>
                    <button class="add-to-cart-btn" onclick="addToCart(${f.id}, ${hId}, '${hNameEsc}', '${foodNameEsc}', ${f.discounted_price}, ${f.quantity})">Add to Cart</button>
                    ` : ""}
                </div>
            `;
        });
    } catch (err) {
        console.error("Food load error", err);
    }
}


/* ---------- CART ---------- */

let cart = []; // { foodId, foodName, hotelId, hotelName, quantity, price }

function changeFoodQty(foodId, delta, maxAvailable) {
    const span = document.getElementById(`qty-${foodId}`);
    if (!span) return;
    let qty = parseInt(span.textContent, 10) || 1;
    qty = Math.max(1, Math.min(maxAvailable, qty + delta));
    span.textContent = qty;
}

function addToCart(foodId, hotelId, hotelName, foodName, price, maxAvailable) {
    const qtySpan = document.getElementById(`qty-${foodId}`);
    const qty = qtySpan ? Math.min(parseInt(qtySpan.textContent, 10) || 1, maxAvailable) : 1;

    const existing = cart.find(i => i.foodId === foodId);
    if (existing) {
        existing.quantity = Math.min(maxAvailable, existing.quantity + qty);
    } else {
        cart.push({
            foodId,
            foodName,
            hotelId,
            hotelName,
            quantity: qty,
            price: parseFloat(price)
        });
    }
    renderCart();
}

function removeFromCart(foodId) {
    cart = cart.filter(i => i.foodId !== foodId);
    renderCart();
}

function updateCartItemQty(foodId, delta) {
    const item = cart.find(i => i.foodId === foodId);
    if (!item) return;
    item.quantity = Math.max(1, item.quantity + delta);
    renderCart();
}

function renderCart() {
    const bar = document.getElementById("cartBar");
    const countEl = document.getElementById("cartCount");
    const itemsEl = document.getElementById("cartItems");
    const totalEl = document.getElementById("cartTotal");

    if (cart.length === 0) {
        if (bar) bar.style.display = "none";
        return;
    }

    if (bar) bar.style.display = "block";
    if (countEl) countEl.textContent = cart.reduce((s, i) => s + i.quantity, 0);

    if (itemsEl) {
        itemsEl.innerHTML = cart.map(item => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <strong>${item.foodName}</strong>
                    <small>${item.hotelName} × ${item.quantity}</small>
                </div>
                <div class="cart-item-controls">
                    <button type="button" class="qty-btn small" onclick="updateCartItemQty(${item.foodId}, -1)">−</button>
                    <span>${item.quantity}</span>
                    <button type="button" class="qty-btn small" onclick="updateCartItemQty(${item.foodId}, 1)">+</button>
                    <button type="button" class="remove-cart-btn" onclick="removeFromCart(${item.foodId})">✕</button>
                </div>
                <div class="cart-item-price">₹${(item.price * item.quantity).toFixed(0)}</div>
            </div>
        `).join("");
    }

    const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    if (totalEl) totalEl.textContent = total.toFixed(0);

    const content = document.getElementById("cartContent");
    const icon = document.getElementById("cartToggleIcon");
    if (content && icon) {
        content.style.display = "block";
        icon.textContent = "▲";
    }
}

function toggleCart() {
    const content = document.getElementById("cartContent");
    const icon = document.getElementById("cartToggleIcon");
    if (content && icon) {
        const isOpen = content.style.display !== "none";
        content.style.display = isOpen ? "none" : "block";
        icon.textContent = isOpen ? "▼" : "▲";
    }
}

function showPaymentModal() {
    if (cart.length === 0) {
        alert("Cart is empty");
        return;
    }
    const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const modalHtml = `
        <div class="payment-modal-overlay" id="paymentModal">
            <div class="payment-modal">
                <h3>Payment</h3>
                <p class="payment-total">Total: ₹${total.toFixed(0)}</p>
                <p class="payment-note">Confirm payment to place your order.</p>
                <div class="payment-options">
                    <label><input type="radio" name="payMethod" value="upi" checked> UPI</label>
                    <label><input type="radio" name="payMethod" value="card"> Card</label>
                </div>
                <div class="btn-group">
                    <button class="cancel-btn" onclick="closePaymentModal()">Cancel</button>
                    <button class="submit-btn" onclick="confirmPayment()">Pay &amp; Place Order</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML("beforeend", modalHtml);
}

function closePaymentModal() {
    const modal = document.getElementById("paymentModal");
    if (modal) modal.remove();
}

async function confirmPayment() {
    closePaymentModal();
    await checkoutCart(true);
}

async function checkoutCart(isPaid = false) {
    const userId = localStorage.getItem("user_id");
    const token = localStorage.getItem("user_token");

    if (!token) {
        alert("Please login again");
        showUserAuth();
        return;
    }
    if (cart.length === 0) {
        alert("Cart is empty");
        return;
    }

    const orderStatus = isPaid ? "Paid" : "Placed";
    const failed = [];
    for (const item of cart) {
        try {
            const res = await fetch(`${API}/orders/place`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    user_id: userId,
                    food_id: item.foodId,
                    quantity: item.quantity,
                    status: orderStatus
                })
            });
            if (!res.ok) {
                const err = await res.json();
                failed.push(`${item.foodName}: ${err.message || "Failed"}`);
            }
        } catch (e) {
            failed.push(`${item.foodName}: ${e.message || "Network error"}`);
        }
    }

    if (failed.length === 0) {
        cart = [];
        renderCart();
        alert("Payment successful! Order placed.");
        loadFoods(true);
        loadOrders();
    } else if (failed.length < cart.length) {
        cart = cart.filter(i => failed.some(f => f.startsWith(i.foodName)));
        renderCart();
        alert("Some orders failed:\n" + failed.join("\n"));
        loadOrders();
    } else {
        alert("Failed to place orders:\n" + failed.join("\n"));
    }
}

/* ---------- PLACE ORDER (legacy, kept for compatibility) ---------- */

async function placeOrder(foodId, hotelId, hotelName) {
    const qtySpan = document.getElementById(`qty-${foodId}`);
    const qty = qtySpan ? parseInt(qtySpan.textContent, 10) || 1 : 1;

    const userId = localStorage.getItem("user_id");
    const token = localStorage.getItem("user_token");

    if (!token) {
        alert("Please login again");
        showUserAuth();
        return;
    }

    try {
        const res = await fetch(`${API}/orders/place`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                user_id: userId,
                food_id: foodId,
                quantity: qty
            })
        });

        if (res.ok) {
            alert("Order Placed Successfully!");
            if (hotelId) loadFoods(true, hotelId, hotelName);
            else loadHotels();
            loadOrders();
        } else {
            const error = await res.json();
            alert(error.message || "Failed to place order");
        }
    } catch (error) {
        console.error("Error placing order:", error);
        alert("Failed to place order");
    }
}


/* ---------- LOAD USER ORDERS ---------- */



async function loadOrders() {

    const userId = localStorage.getItem("user_id");
    const token = localStorage.getItem("user_token");

    if (!token) {
        // silently return — user may not be on user dashboard
        return;
    }

    try {
        const res = await fetch(`${API}/orders/user/${userId}`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (res.status === 401 || res.status === 403) {
            alert("Session expired. Please login again.");
            logout();
            return;
        }

        const orders = await res.json();

        const table = document.getElementById("userOrders");

        table.innerHTML = "";

        if (orders.length === 0) {
            table.innerHTML = '<tr><td colspan="4" style="text-align: center; color: #666;">No orders found</td></tr>';
            return;
        }

        orders.forEach(o => {
            const showRate = ['Paid', 'Picked Up', 'Delivered'].includes(o.status);
            let statusDisplay = "";

            if (o.status === 'Paid') {
                statusDisplay = `<span class="status-badge ${getStatusClass(o.status)}">💳 Paid</span>`;
            } else if (o.status === 'Picked Up') {
                statusDisplay = `<span class="status-badge ${getStatusClass(o.status)}">💳 Paid</span> <span class="status-badge" style="background-color: #2196F3; color: #fff; margin-left: 5px;">✓ Picked Up</span>`;
            } else {
                statusDisplay = `<span class="status-badge ${getStatusClass(o.status)}">${o.status}</span>`;
            }

            table.innerHTML += `
<tr>
<td>${o.food_name}</td>
<td>${o.hotel_name}</td>
<td>${o.quantity}</td>
<td>
    ${statusDisplay}
    ${showRate ? `<button onclick="openRatingModal(${o.id}, '${o.hotel_name.replace(/'/g, "\\'")}')" class="delete-btn" style="margin-top:0; margin-left:5px;">Rate</button>` : ""}
</td>
</tr>
`;
        });
    } catch (error) {
        console.error("Error loading user orders:", error);
        alert("Failed to load orders");
    }
}

async function updateStatusUser(orderId, status) {
    if (!confirm(`Are you sure you want to ${status.toLowerCase()} this order?`)) return;

    const token = localStorage.getItem("user_token");

    try {
        const res = await fetch(`${API}/orders/status/${orderId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ status })
        });

        if (res.ok) {
            alert(`Order ${status.toLowerCase()}ed successfully`);
            loadOrders();
            loadFoods(true); // Refresh food counts for user
        } else {
            const error = await res.json();
            alert(error.message || "Action failed");
        }
    } catch (error) {
        console.error("Error updating status:", error);
        alert("Action failed");
    }
}

/* --- RATING LOGIC --- */
let currentRatingOrder = null;
let selectedRating = 0;

function openRatingModal(orderId, hotelName) {
    currentRatingOrder = orderId;
    selectedRating = 0;

    const modalHtml = `
        <div class="rating-modal-overlay" id="ratingModal">
            <div class="rating-modal">
                <h3>Rate ${hotelName}</h3>
                <p>How was your experience?</p>
                <div class="star-rating">
                    <span class="star" onclick="selectStar(1)">★</span>
                    <span class="star" onclick="selectStar(2)">★</span>
                    <span class="star" onclick="selectStar(3)">★</span>
                    <span class="star" onclick="selectStar(4)">★</span>
                    <span class="star" onclick="selectStar(5)">★</span>
                </div>
                <textarea id="ratingComment" placeholder="Write a comment (optional)..." rows="3"></textarea>
                <div class="btn-group">
                    <button class="cancel-btn" onclick="closeRatingModal()">Cancel</button>
                    <button class="submit-btn" onclick="submitRating()">Submit</button>
                </div>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
}

function selectStar(rating) {
    selectedRating = rating;
    const stars = document.querySelectorAll('.star');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.add('active');
        } else {
            star.classList.remove('active');
        }
    });
}

function closeRatingModal() {
    const modal = document.getElementById('ratingModal');
    if (modal) modal.remove();
    currentRatingOrder = null;
    selectedRating = 0;
}

async function submitRating() {
    if (selectedRating === 0) {
        alert("Please select a star rating");
        return;
    }

    const comment = document.getElementById('ratingComment').value;
    const token = localStorage.getItem("user_token");

    try {
        const res = await fetch(`${API}/orders/${currentRatingOrder}/rate`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ rating: selectedRating, comment })
        });

        const data = await res.json();

        if (res.ok) {
            alert("Thank you for your rating!");
            closeRatingModal();
            loadOrders(); // Refresh table
            loadHotels(); // Refresh hotel ratings in grid
        } else {
            alert(data.message || "Failed to submit rating");
        }
    } catch (error) {
        console.error("Error submitting rating:", error);
        alert("Error submitting rating");
    }
}
/* ---------- ADD FOOD (HOTEL ADMIN) ---------- */

async function addFood() {

    const hotel_id = localStorage.getItem("hotel_id");
    const token = localStorage.getItem("hotel_token");

    if (!token) {
        alert("Please login again");
        showHotelAuth();
        return;
    }

    const food_name = document.getElementById("fName").value;
    const original_price = document.getElementById("fOriginal").value;
    const discounted_price = document.getElementById("fDiscounted").value;
    const quantity = document.getElementById("fQty").value;

    if (!food_name || !original_price || !discounted_price || !quantity) {
        alert("Please fill all food details");
        return;
    }

    try {
        const res = await fetch(`${API}/food/add`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                hotel_id,
                food_name,
                original_price: parseFloat(original_price),
                discounted_price: parseFloat(discounted_price),
                quantity: parseInt(quantity)
            })
        });

        if (res.ok) {
            alert("Food added successfully!");
            // Clear form
            document.getElementById("fName").value = "";
            document.getElementById("fOriginal").value = "";
            document.getElementById("fDiscounted").value = "";
            document.getElementById("fQty").value = "";
            // Reload foods
            loadHotelFoods();
        } else {
            const error = await res.json();
            alert(error.message || "Failed to add food");
        }
    } catch (error) {
        console.error("Error adding food:", error);
        alert("Failed to add food");
    }
}

async function loadHotelFoods() {

    const hotelId = localStorage.getItem("hotel_id");

    const res = await fetch(`http://localhost:5000/api/food/hotel/${hotelId}`);

    const foods = await res.json();

    const container = document.getElementById("hotelFoods");

    container.innerHTML = "";

    foods.forEach(food => {

        container.innerHTML += `
<div style="
background:#2b2f3a;
padding:15px;
margin:10px 0;
border-radius:8px;
color:white;
">

<h3>${food.food_name}</h3>

<p>Original Price : ₹${food.original_price}</p>

<p>Discount Price : ₹${food.discounted_price}</p>

<p>Available : ${food.quantity}</p>

</div>
`;

    });

}

async function loadHotelOrders() {

    const hotelId = localStorage.getItem("hotel_id");
    const token = localStorage.getItem("hotel_token");

    if (!token) {
        alert("Please login again");
        showHotelAuth();
        return;
    }

    try {
        const res = await fetch(`${API}/orders/hotel/${hotelId}`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (res.status === 401 || res.status === 403) {
            alert("Session expired. Please login again.");
            logout();
            return;
        }

        const orders = await res.json();

        const table = document.getElementById("hotelOrders");

        table.innerHTML = "";

        if (orders.length === 0) {
            table.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #666;">No orders found</td></tr>';
            return;
        }

        orders.forEach(o => {
            let actionButtons = "";
            if (o.status === 'Placed') {
                actionButtons = `<button onclick="updateStatus(${o.id},'Paid')" class="delete-btn">Mark as Paid</button>`;
            } else if (o.status === 'Paid') {
                actionButtons = `
                    <button class="delete-btn" style="opacity: 0.6; cursor: default;" disabled>✓ Paid</button>
                    <button onclick="updateStatus(${o.id},'Picked Up')" class="delete-btn" style="margin-left:5px; cursor: pointer;">Picked Up</button>
                `;
            } else if (o.status === 'Picked Up') {
                actionButtons = `
                    <button class="delete-btn" style="opacity: 0.6; cursor: default;" disabled>✓ Paid</button>
                    <button class="delete-btn" style="margin-left:5px; opacity: 0.6; cursor: default; background-color: #2196F3; color: #F8F2E9; border-color: #2196F3;" disabled>✓ Picked Up</button>
                `;
            }

            table.innerHTML += `
<tr>
<td>${o.food_name}</td>
<td>${o.user}</td>
<td>${o.quantity}</td>
<td><span class="status-badge ${getStatusClass(o.status)}">${o.status}</span></td>
<td>
    ${actionButtons}
</td>
</tr>
`;
        });
    } catch (error) {
        console.error("Error loading hotel orders:", error);
        alert("Failed to load orders");
    }
}
async function updateStatus(orderId, status) {

    const token = localStorage.getItem("hotel_token");

    if (!token) {
        alert("Please login again");
        showHotelAuth();
        return;
    }

    try {
        const res = await fetch(`${API}/orders/status/${orderId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ status })
        });

        if (res.ok) {
            alert(`Order status updated to ${status}`);
            loadHotelOrders();
            loadHotelFoods(); // Refresh food counts for hotel
        } else {
            const error = await res.json();
            alert(error.message || "Failed to update status");
        }
    } catch (error) {
        console.error("Error updating status:", error);
        alert("Failed to update status");
    }
}
