const state = {
  orders: [],
  filtered: [],
  pageSize: 20,
  currentPage: 1,
  dateRange: 7,
};

const dateRangeSelect = document.getElementById("dateRangeSelect");
const pageSizeSelect = document.getElementById("pageSizeSelect");
const ordersContainer = document.getElementById("ordersContainer");
const pagination = document.getElementById("pagination");
const summary = document.getElementById("summary");
const template = document.getElementById("orderTemplate");

init();

dateRangeSelect.addEventListener("change", (event) => {
  state.dateRange = event.target.value === "all" ? "all" : Number(event.target.value);
  state.currentPage = 1;
  applyFilters();
});

pageSizeSelect.addEventListener("change", (event) => {
  state.pageSize = Number(event.target.value);
  state.currentPage = 1;
  renderOrders();
});

async function init() {
  try {
    const orders = await fetchOrders();
    state.orders = normalizeOrders(orders);
    applyFilters();
  } catch (error) {
    console.error("Unable to load orders", error);
    ordersContainer.innerHTML = `<p class="error">Could not load orders. Check the console for details.</p>`;
  }
}

async function fetchOrders() {
  const cacheBust = `?t=${Date.now()}`;
  try {
    const response = await fetch(`orders.json${cacheBust}`);
    if (!response.ok) {
      throw new Error("orders.json missing");
    }
    return response.json();
  } catch (error) {
    const fallback = await fetch(`data/orders.sample.json${cacheBust}`);
    if (!fallback.ok) {
      throw new Error("No orders data found");
    }
    return fallback.json();
  }
}

function normalizeOrders(data) {
  if (!Array.isArray(data)) {
    return Array.isArray(data.orders) ? data.orders : [];
  }
  return data;
}

function applyFilters() {
  const sorted = [...state.orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  if (state.dateRange === "all") {
    state.filtered = sorted;
  } else {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - state.dateRange);
    state.filtered = sorted.filter((order) => new Date(order.created_at) >= cutoff);
  }

  renderSummary();
  renderOrders();
}

function renderSummary() {
  const total = state.filtered.length;
  const fulfilled = state.filtered.filter((order) => (order.fulfillment_status || "unfulfilled") === "fulfilled").length;
  const pending = state.filtered.filter((order) => (order.fulfillment_status || "unfulfilled") === "partial").length;
  const unfulfilled = state.filtered.filter((order) => !order.fulfillment_status || order.fulfillment_status === "unfulfilled").length;

  const cards = [
    { label: "Orders", value: total },
    { label: "Fulfilled", value: fulfilled },
    { label: "Partial", value: pending },
    { label: "Unfulfilled", value: unfulfilled },
  ];

  summary.innerHTML = cards
    .map(
      (card) => `
      <article class="summary-card">
        <h3>${card.label}</h3>
        <p>${card.value}</p>
      </article>
    `,
    )
    .join("");
}

function renderOrders() {
  const { currentPage, pageSize, filtered } = state;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const start = (currentPage - 1) * pageSize;
  const pageSlice = filtered.slice(start, start + pageSize);

  ordersContainer.innerHTML = pageSlice.map(renderOrder).join("");

  pagination.innerHTML = `
    <button ${currentPage === 1 ? "disabled" : ""} data-action="prev">Previous</button>
    <span class="page-indicator">Page ${currentPage} / ${totalPages}</span>
    <button ${currentPage === totalPages ? "disabled" : ""} data-action="next">Next</button>
  `;

  pagination.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "prev" && state.currentPage > 1) {
        state.currentPage -= 1;
      }
      if (action === "next" && state.currentPage < totalPages) {
        state.currentPage += 1;
      }
      renderOrders();
    });
  });
}

function renderOrder(order) {
  const clone = template.content.cloneNode(true);
  const nameEl = clone.querySelector('[data-field="name"]');
  const dateEl = clone.querySelector('[data-field="date"]');
  const fulfillmentEl = clone.querySelector('[data-field="fulfillment"]');
  const customerEl = clone.querySelector('[data-field="customer"]');
  const shippingEl = clone.querySelector('[data-field="shipping"]');
  const itemsEl = clone.querySelector('[data-field="items"]');

  nameEl.textContent = order.name || order.order_number || order.id;
  dateEl.textContent = formatDate(order.created_at);

  const status = (order.fulfillment_status || "unfulfilled").toLowerCase();
  fulfillmentEl.textContent = status;
  fulfillmentEl.classList.add("badge", statusClass(status));

  customerEl.textContent = formatCustomer(order);
  shippingEl.textContent = formatShipping(order);

  const items = order.line_items || [];
  itemsEl.innerHTML = items
    .map((item) => `<li>${item.quantity} × ${item.name}${item.variant_title ? ` (${item.variant_title})` : ""}</li>`)
    .join("");

  const wrapper = document.createElement("div");
  wrapper.appendChild(clone);
  return wrapper.innerHTML;
}

function statusClass(status) {
  if (status.includes("fulfilled")) return "fulfilled";
  if (status.includes("partial")) return "pending";
  return "unfulfilled";
}

function formatCustomer(order) {
  if (order.customer) {
    const { first_name, last_name, email } = order.customer;
    return `${[first_name, last_name].filter(Boolean).join(" ")} ${email ? `\n${email}` : ""}`.trim();
  }
  return order.shipping_address?.name || "Unknown";
}

function formatShipping(order) {
  const address = order.shipping_address;
  if (!address) return "No shipping info";
  const lines = [address.address1, address.city, address.province_code, address.country_code].filter(Boolean);
  return lines.join(", ");
}

function formatDate(input) {
  const date = new Date(input);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
