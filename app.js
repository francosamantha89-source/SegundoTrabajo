"use strict";

const VALID_COUPON = "DESC50";
const DISCOUNT_RATE = 0.5;

const products = [];
let editingProductId = null;
let pendingAction = null;
let lastFocusedElement = null;

const productForm = document.querySelector("#product-form");
const imageUrlInput = document.querySelector("#image-url");
const titleInput = document.querySelector("#product-title");
const descriptionInput = document.querySelector("#product-description");
const priceInput = document.querySelector("#product-price");
const couponInput = document.querySelector("#coupon-code");
const submitButton = document.querySelector("#submit-button");
const cancelEditButton = document.querySelector("#cancel-edit-button");
const formMessage = document.querySelector("#form-message");

const productsGrid = document.querySelector("#products-grid");
const emptyState = document.querySelector("#empty-state");
const productCount = document.querySelector("#product-count");

const confirmModal = document.querySelector("#confirm-modal");
const modalTitle = document.querySelector("#modal-title");
const modalDescription = document.querySelector("#modal-description");
const modalCancelButton = document.querySelector("#modal-cancel-button");
const modalConfirmButton = document.querySelector("#modal-confirm-button");

const toastContainer = document.querySelector("#toast-container");

initializeApp();

function initializeApp() {
  productForm.addEventListener("submit", handleFormSubmit);
  cancelEditButton.addEventListener("click", cancelEditMode);
  productsGrid.addEventListener("click", handleCardAction);

  modalCancelButton.addEventListener("click", closeModal);
  modalConfirmButton.addEventListener("click", executePendingAction);
  confirmModal.addEventListener("click", handleModalClick);
  document.addEventListener("keydown", handleGlobalKeydown);

  renderProducts();
}

function handleFormSubmit(event) {
  event.preventDefault();

  const formData = {
    imageUrl: imageUrlInput.value.trim(),
    title: titleInput.value.trim(),
    description: descriptionInput.value.trim(),
    priceText: priceInput.value.trim(),
    couponCode: couponInput.value.trim().toUpperCase(),
  };

  const validationResult = validateFormData(formData);
  if (!validationResult.valid) {
    renderFormMessage(validationResult.message, validationResult.type);
    showToast(validationResult.message, validationResult.type);
    return;
  }

  if (editingProductId) {
    openConfirmationModal({
      title: "Confirmar actualización",
      description: "Se actualizarán los datos del producto seleccionado.",
      confirmLabel: "Actualizar",
      confirmVariant: "secondary",
      onConfirm: () => updateProduct(validationResult.cleanedData),
    });
    return;
  }

  openConfirmationModal({
    title: "Confirmar creación",
    description: "Se creará una nueva tarjeta de producto con la información ingresada.",
    confirmLabel: "Guardar",
    confirmVariant: "primary",
    onConfirm: () => createProduct(validationResult.cleanedData),
  });
}

function validateFormData(data) {
  if (!data.imageUrl || !data.title || !data.description || !data.priceText) {
    return {
      valid: false,
      message: "Completa todos los campos obligatorios antes de guardar.",
      type: "warning",
    };
  }

  if (!isValidImageUrl(data.imageUrl)) {
    return {
      valid: false,
      message: "La URL de la imagen no es válida. Usa una dirección http:// o https://.",
      type: "error",
    };
  }

  const normalizedPrice = Number(data.priceText.replace(",", "."));
  if (Number.isNaN(normalizedPrice) || normalizedPrice <= 0) {
    return {
      valid: false,
      message: "El valor debe ser un número mayor que 0.",
      type: "error",
    };
  }

  return {
    valid: true,
    cleanedData: {
      imageUrl: data.imageUrl,
      title: data.title,
      description: data.description,
      originalPrice: roundToCurrency(normalizedPrice),
      couponCode: data.couponCode,
    },
  };
}

function isValidImageUrl(value) {
  try {
    const parsedUrl = new URL(value);
    return parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:";
  } catch (error) {
    return false;
  }
}

function createProduct(cleanedData) {
  const priceData = calculateFinalPrice(cleanedData.originalPrice, cleanedData.couponCode);

  const product = {
    id: createId(),
    imageUrl: cleanedData.imageUrl,
    title: cleanedData.title,
    description: cleanedData.description,
    originalPrice: cleanedData.originalPrice,
    couponCode: cleanedData.couponCode,
    finalPrice: priceData.finalPrice,
    hasDiscount: priceData.hasDiscount,
    createdAt: new Date().toISOString(),
  };

  products.unshift(product);
  renderProducts();
  resetForm();

  renderFormMessage(
    priceData.hasDiscount
      ? `Producto creado con descuento aplicado por cupón ${VALID_COUPON}.`
      : "Producto creado correctamente.",
    "success"
  );

  showToast("Producto creado correctamente.", "success");
}

function updateProduct(cleanedData) {
  const productIndex = products.findIndex((product) => product.id === editingProductId);
  if (productIndex === -1) {
    renderFormMessage("No fue posible actualizar: el producto ya no existe.", "error");
    showToast("No se pudo actualizar el producto.", "error");
    cancelEditMode({ silent: true });
    return;
  }

  const priceData = calculateFinalPrice(cleanedData.originalPrice, cleanedData.couponCode);
  const existingProduct = products[productIndex];
  const updatedProduct = {
    ...existingProduct,
    imageUrl: cleanedData.imageUrl,
    title: cleanedData.title,
    description: cleanedData.description,
    originalPrice: cleanedData.originalPrice,
    couponCode: cleanedData.couponCode,
    finalPrice: priceData.finalPrice,
    hasDiscount: priceData.hasDiscount,
  };

  products[productIndex] = updatedProduct;
  cancelEditMode({ silent: true });
  renderProducts();

  renderFormMessage(`Producto "${updatedProduct.title}" actualizado correctamente.`, "success");
  showToast("Producto actualizado.", "success");
}

function deleteProduct(productId) {
  const productIndex = products.findIndex((product) => product.id === productId);
  if (productIndex === -1) {
    renderFormMessage("No se encontró el producto que intentas eliminar.", "error");
    showToast("No fue posible eliminar el producto.", "error");
    return;
  }

  const deletedProduct = products[productIndex];
  products.splice(productIndex, 1);

  if (editingProductId === productId) {
    cancelEditMode({ silent: true });
  }

  renderProducts();
  renderFormMessage(`Producto "${deletedProduct.title}" eliminado correctamente.`, "success");
  showToast("Producto eliminado.", "success");
}

function calculateFinalPrice(originalPrice, couponCode) {
  const hasDiscount = couponCode === VALID_COUPON;
  const finalPrice = hasDiscount ? originalPrice * (1 - DISCOUNT_RATE) : originalPrice;

  return {
    hasDiscount,
    finalPrice: roundToCurrency(finalPrice),
  };
}

function handleCardAction(event) {
  const actionButton = event.target.closest("button[data-action]");
  if (!actionButton) {
    return;
  }

  const action = actionButton.dataset.action;
  const productId = actionButton.dataset.id;

  if (action === "edit") {
    startEditMode(productId);
    return;
  }

  if (action === "delete") {
    const product = products.find((item) => item.id === productId);
    if (!product) {
      renderFormMessage("No se encontró el producto a eliminar.", "error");
      showToast("No fue posible eliminar el producto.", "error");
      return;
    }

    openConfirmationModal({
      title: "Confirmar eliminación",
      description: `¿Eliminar "${product.title}"? Esta acción no se puede deshacer.`,
      confirmLabel: "Eliminar",
      confirmVariant: "danger",
      onConfirm: () => deleteProduct(productId),
    });
  }
}

function startEditMode(productId) {
  const product = products.find((item) => item.id === productId);
  if (!product) {
    renderFormMessage("No se encontró el producto seleccionado.", "error");
    showToast("No se puede iniciar la edición.", "error");
    return;
  }

  editingProductId = productId;
  imageUrlInput.value = product.imageUrl;
  titleInput.value = product.title;
  descriptionInput.value = product.description;
  priceInput.value = String(product.originalPrice);
  couponInput.value = product.couponCode;

  submitButton.textContent = "Actualizar producto";
  cancelEditButton.classList.remove("hidden");

  renderFormMessage(
    `Editando "${product.title}". Modifica los datos y confirma la actualización.`,
    "info"
  );
  showToast("Modo edición activado.", "info");

  productForm.scrollIntoView({ behavior: "smooth", block: "start" });
  titleInput.focus();
}

function cancelEditMode(options = {}) {
  const { silent = false } = options;

  editingProductId = null;
  submitButton.textContent = "Guardar producto";
  cancelEditButton.classList.add("hidden");
  productForm.reset();

  if (!silent) {
    renderFormMessage("Edición cancelada. Puedes registrar un nuevo producto.", "info");
    showToast("Edición cancelada.", "info");
  }
}

function renderProducts() {
  productsGrid.innerHTML = "";
  updateProductCounter();

  if (products.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  products.forEach((product) => {
    const card = createProductCard(product);
    productsGrid.appendChild(card);
  });
}

function updateProductCounter() {
  const totalProducts = products.length;
  productCount.textContent = `${totalProducts} producto${totalProducts === 1 ? "" : "s"}`;
}

function createProductCard(product) {
  const card = document.createElement("article");
  card.className = "product-card";
  card.dataset.productId = product.id;

  const originalPriceMarkup = product.hasDiscount
    ? `<p class="price-original">${formatCurrency(product.originalPrice)}</p>`
    : "";

  const couponMessage = product.hasDiscount
    ? `Cupón aplicado: ${VALID_COUPON}`
    : "Sin cupón aplicado";

  card.innerHTML = `
    <img
      src="${escapeHtml(product.imageUrl)}"
      alt="Imagen de ${escapeHtml(product.title)}"
      class="product-image"
      loading="lazy"
    >
    <div class="product-content">
      <h3 class="product-title">${escapeHtml(product.title)}</h3>
      <p class="product-description">${escapeHtml(product.description)}</p>
      <div class="price-block">
        ${originalPriceMarkup}
        <p class="price-final">${formatCurrency(product.finalPrice)}</p>
      </div>
      <p class="coupon-status ${product.hasDiscount ? "discount" : ""}">
        ${escapeHtml(couponMessage)}
      </p>
      <p class="product-date">Creado: ${formatDate(product.createdAt)}</p>
    </div>
    <div class="card-actions">
      <button type="button" class="btn secondary" data-action="edit" data-id="${product.id}">
        Editar
      </button>
      <button type="button" class="btn danger" data-action="delete" data-id="${product.id}">
        Eliminar
      </button>
    </div>
  `;

  return card;
}

function openConfirmationModal(config) {
  pendingAction = config.onConfirm;
  lastFocusedElement = document.activeElement;

  modalTitle.textContent = config.title;
  modalDescription.textContent = config.description;
  modalConfirmButton.textContent = config.confirmLabel;
  setConfirmButtonStyle(config.confirmVariant);

  confirmModal.classList.remove("hidden");
  confirmModal.setAttribute("aria-hidden", "false");
  document.body.classList.add("no-scroll");

  window.setTimeout(() => {
    modalConfirmButton.focus();
  }, 0);
}

function setConfirmButtonStyle(variant) {
  modalConfirmButton.classList.remove("primary", "secondary", "danger");

  if (variant === "danger") {
    modalConfirmButton.classList.add("danger");
    return;
  }

  if (variant === "secondary") {
    modalConfirmButton.classList.add("secondary");
    return;
  }

  modalConfirmButton.classList.add("primary");
}

function executePendingAction() {
  const actionToExecute = pendingAction;
  closeModal();

  if (typeof actionToExecute === "function") {
    actionToExecute();
  }
}

function closeModal() {
  pendingAction = null;

  confirmModal.classList.add("hidden");
  confirmModal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("no-scroll");
  setConfirmButtonStyle("primary");

  if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
    lastFocusedElement.focus();
  }

  lastFocusedElement = null;
}

function handleModalClick(event) {
  if (event.target instanceof HTMLElement && event.target.dataset.closeModal === "true") {
    closeModal();
  }
}

function handleGlobalKeydown(event) {
  if (event.key === "Escape" && !confirmModal.classList.contains("hidden")) {
    closeModal();
  }
}

function resetForm() {
  productForm.reset();
  editingProductId = null;
  submitButton.textContent = "Guardar producto";
  cancelEditButton.classList.add("hidden");
}

function renderFormMessage(message, type) {
  formMessage.classList.remove("info", "success", "error", "warning");
  formMessage.classList.add(type);
  formMessage.textContent = message;
}

function showToast(message, type) {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  window.setTimeout(() => {
    toast.classList.add("visible");
  }, 10);

  window.setTimeout(() => {
    toast.classList.remove("visible");
    toast.style.opacity = "0";
    toast.style.transform = "translateX(18px)";
  }, 3000);

  window.setTimeout(() => {
    toast.remove();
  }, 3400);
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `product-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(dateIso) {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(dateIso));
}

function roundToCurrency(value) {
  return Math.round(value * 100) / 100;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
