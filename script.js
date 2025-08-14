
// CONSTANTS & DOM ELEMENTS

// Keys for storing data in the browser's localStorage.
const STORAGE_KEY = "expenseTracker.transactions";
const PRESETS_KEY = "expenseTracker.presets";

// A helper function to format a number as Indian Rupees (₹).
const currency = (n) => `₹${Number(n).toFixed(2)}`;

// An array holding the default preset button names.
const defaultPresets = ["Lunch", "Dinner", "Travel"];

//  Selecting all the necessary HTML elements from the page

// Summary section elements
const balanceEl = document.getElementById("balance");
const incomeEl = document.getElementById("income");
const expenseEl = document.getElementById("expense");

// Transaction list elements
const txListEl = document.getElementById("transaction-list");
const emptyMsg = document.getElementById("empty-msg");

// Form elements for adding/editing transactions
const form = document.getElementById("transaction-form");
const descInput = document.getElementById("t-desc");
const amountInput = document.getElementById("t-amount");
const typeInput = document.getElementById("t-type");
const categoryInput = document.getElementById("t-category");
const dateInput = document.getElementById("t-date");
const idInput = document.getElementById("t-id"); // Hidden input for editing
const formTitle = document.getElementById("form-title");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit");

// New buttons for Reset and Custom Presets
const resetBtn = document.getElementById("reset-btn");
const presetsContainer = document.querySelector(".preset-buttons");
const addPresetBtn = document.getElementById("add-preset-btn");
const editPresetsBtn = document.getElementById("edit-presets-btn");

// --- ADDED FOR MODAL ---
// Selecting all the elements that make up our custom modal.
const modal = document.getElementById("custom-modal");
const modalTitle = document.getElementById("modal-title");
const modalLabel = document.getElementById("modal-label");
const modalInput = document.getElementById("modal-input");
const modalCancelBtn = document.getElementById("modal-cancel-btn");
const modalConfirmBtn = document.getElementById("modal-confirm-btn");

// IN-MEMORY DATA & PERSISTENCE

// Load transactions and user-created presets from localStorage when the app starts.
let transactions = loadTransactions();
let userPresets = loadPresets();

/**
 * Loads the list of transactions from localStorage.
 */
function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return []; // Return empty array if nothing is stored
    return JSON.parse(raw); // Parse the stored JSON string into an array
  } catch (e) {
    console.error("Failed to load transactions:", e);
    return [];
  }
}

/**
 * Saves the current list of transactions to localStorage.
 */
function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

/**
 * Loads the list of preset buttons from localStorage.
 */
function loadPresets() {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    return raw ? JSON.parse(raw) : [...defaultPresets];
  } catch (e) {
    console.error("Failed to load presets:", e);
    return [...defaultPresets];
  }
}

/**
 * Saves the current list of preset buttons to localStorage.
 */
function savePresets() {
  localStorage.setItem(PRESETS_KEY, JSON.stringify(userPresets));
}


// MODAL HELPER FUNCTIONS

/**
 * A generic function to show and configure the modal.
 * @param {object} options - Configuration for the modal.
 * @param {string} options.title - The title to display.
 * @param {string} options.label - The text for the input's label.
 * @param {string} options.inputType - The type of input ('text', 'number').
 * @param {function} options.onConfirm - A callback function to run with the input value.
 */
function showModal({ title, label, inputType, onConfirm }) {
  modalTitle.textContent = title;
  modalLabel.textContent = label;
  modalInput.type = inputType;
  modalInput.value = ''; // Clear previous input
  
  if (inputType === 'number') {
    modalInput.step = "0.01";
    modalInput.placeholder = "0.00";
  } else {
    modalInput.placeholder = "Enter text...";
  }

  modal.classList.remove("hidden");
  modalInput.focus();

  // Define what happens when the confirm button is clicked
  const handleConfirm = () => {
    onConfirm(modalInput.value);
    cleanup();
  };

  // Define what happens on cancel or escape
  const handleCancel = () => {
    cleanup();
  };

  // Function to remove listeners and hide modal
  const cleanup = () => {
    modal.classList.add("hidden");
    modalConfirmBtn.removeEventListener("click", handleConfirm);
    modalCancelBtn.removeEventListener("click", handleCancel);
    document.removeEventListener("keydown", handleKeydown);
  };
  
  // Handle Escape key
  const handleKeydown = (e) => {
    if (e.key === "Escape") {
      handleCancel();
    }
  };

  // Add fresh event listeners
  modalConfirmBtn.addEventListener("click", handleConfirm);
  modalCancelBtn.addEventListener("click", handleCancel);
  document.addEventListener("keydown", handleKeydown);
}

// RENDERING & UI UPDATES

/**
 * Renders the list of transactions to the page.
 */
function render() {
  // Sort transactions by date (newest first).
  const sorted = [...transactions].sort((a, b) => {
    if (a.date === b.date) return b.id.localeCompare(a.id);
    return b.date < a.date ? 1 : -1;
  });

  txListEl.innerHTML = "";
  emptyMsg.style.display = sorted.length === 0 ? "block" : "none";

  sorted.forEach(tx => {
    const li = document.createElement("li");
    li.className = `tx ${tx.type}`;
    li.dataset.id = tx.id;
    const sanitizedDesc = escapeHtml(tx.desc);
    li.innerHTML = `
      <div class="left">
        <div>
          <strong>${sanitizedDesc}</strong>
          <div class="meta">${tx.category} • ${tx.date}</div>
        </div>
      </div>
      <div class="right">
        <div class="amt">${tx.type === "income" ? "+ " : "- "}${currency(tx.amount)}</div>
        <button data-action="edit" data-id="${tx.id}" title="Edit">✏️</button>
        <button data-action="delete" data-id="${tx.id}" title="Delete">🗑️</button>
      </div>
    `;
    txListEl.appendChild(li);
  });

  updateSummary();
}

/**
 * Renders the "Quick Add" preset buttons to the page.
 */
function renderPresets() {
  presetsContainer.innerHTML = '';
  userPresets.forEach(p => {
    const btn = document.createElement("button");
    btn.className = "preset";
    btn.dataset.desc = p;
    btn.textContent = p;
    presetsContainer.appendChild(btn);
  });
  presetsContainer.appendChild(addPresetBtn);
  presetsContainer.appendChild(editPresetsBtn);
}

/**
 * Calculates and updates the balance, income, and expense totals.
 */
function updateSummary() {
  const income = transactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const expense = transactions
    .filter(t => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  balanceEl.textContent = currency(income - expense);
  incomeEl.textContent = currency(income);
  expenseEl.textContent = currency(expense);
}

/**
 * A utility function to generate a unique ID.
 */
function generateId() {
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
}

/**
 * A simple security function to prevent HTML injection.
 */
function escapeHtml(str){
  return String(str)
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;");
}

// CRUD OPERATIONS

/**
 * Adds a new transaction to our array.
 */
function addTransaction(tx) {
  transactions.push(tx);
  saveTransactions();
  render();
}

/**
 * Updates an existing transaction.
 */
function updateTransaction(id, patch) {
  const index = transactions.findIndex(t => t.id === id);
  if (index === -1) return;
  transactions[index] = { ...transactions[index], ...patch };
  saveTransactions();
  render();
}

/**
 * Deletes a transaction from the list.
 */
function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveTransactions();
  render();
}

// EVENT LISTENERS

/**
 * Handles the submission of the main form.
 */
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const desc = descInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value;
  const date = dateInput.value || new Date().toISOString().slice(0, 10);
  const editId = idInput.value;

  if (!desc || isNaN(amount) || amount <= 0) {
    alert("Please provide a valid description and an amount greater than 0.");
    return;
  }

  if (editId) {
    updateTransaction(editId, { desc, amount, type, category, date });
    clearEditMode();
  } else {
    const newTx = { id: generateId(), desc, amount, type, category, date };
    addTransaction(newTx);
    form.reset();
    dateInput.value = new Date().toISOString().slice(0, 10);
  }
});

/**
 * Handles clicks on the transaction list for "Edit" and "Delete".
 */
txListEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const { action, id } = btn.dataset;

  if (action === "edit") {
    startEdit(id);
  } else if (action === "delete") {
    if (confirm("Are you sure you want to delete this transaction?")) {
      deleteTransaction(id);
    }
  }
});

/**
 * Handles clicks on the "Reset All Data" button.
 */
resetBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to delete ALL transactions? This cannot be undone.")) {
        transactions = [];
        saveTransactions();
        render();
        alert("All transaction data has been reset.");
    }
});

/**
 * Handles clicks on the "Edit Presets" button to toggle edit mode.
 */
editPresetsBtn.addEventListener("click", () => {
  presetsContainer.classList.toggle("edit-mode");
  editPresetsBtn.textContent = presetsContainer.classList.contains("edit-mode") ? "Done" : "Edit";
});

/**
 * --- REFACTORED TO USE MODAL ---
 * Handles all clicks within the presets container.
 */
presetsContainer.addEventListener("click", (e) => {
  const target = e.target;
  const isEditMode = presetsContainer.classList.contains("edit-mode");

  if (isEditMode) {
    // Logic for deleting a preset in edit mode
    if (target.classList.contains("preset")) {
      const desc = target.dataset.desc;
      if (confirm(`Are you sure you want to delete the "${desc}" preset?`)) {
        userPresets = userPresets.filter(p => p !== desc);
        savePresets();
        renderPresets();
      }
    }
  } else {
    // Logic for adding transactions or new presets in normal mode
    if (target.classList.contains("preset")) {
      const desc = target.dataset.desc;
      showModal({
        title: `Enter Amount`,
        label: `Amount for ${desc}:`,
        inputType: 'number',
        onConfirm: (value) => {
          const amount = parseFloat(value);
          if (isNaN(amount) || amount <= 0) {
            alert("Please enter a valid amount greater than 0.");
            return;
          }
          const newTx = {
            id: generateId(), desc, amount, type: "expense",
            category: desc === "Travel" ? "Travel" : "Food",
            date: new Date().toISOString().slice(0, 10),
          };
          addTransaction(newTx);
        }
      });
    } else if (target.id === "add-preset-btn") {
      showModal({
        title: 'Add New Preset',
        label: 'New preset name:',
        inputType: 'text',
        onConfirm: (value) => {
          const newPresetName = value.trim();
          if (!newPresetName) return;
          if (userPresets.includes(newPresetName)) {
            alert("This preset already exists!");
            return;
          }
          userPresets.push(newPresetName);
          savePresets();
          renderPresets();
        }
      });
    }
  }
});

/**
 * Handles the click on the "Cancel" button while in edit mode.
 */
cancelEditBtn.addEventListener("click", () => {
  clearEditMode();
});

//  EDIT MODE HELPERS

/**
 * Populates the form with a transaction's data to begin editing.
 */
function startEdit(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;

  idInput.value = tx.id;
  descInput.value = tx.desc;
  amountInput.value = tx.amount;
  typeInput.value = tx.type;
  categoryInput.value = tx.category;
  dateInput.value = tx.date;

  formTitle.textContent = "Edit Transaction";
  submitBtn.textContent = "Update";
  cancelEditBtn.classList.remove("hidden");
  descInput.focus();
}

/**
 * Resets the form and clears the "edit mode" state.
 */
function clearEditMode() {
  idInput.value = "";
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  formTitle.textContent = "Add Transaction";
  submitBtn.textContent = "Add Transaction";
  cancelEditBtn.classList.add("hidden");
}

// INITIALIZATION

/**
 * This function runs once when the script first loads.
 */
(function init() {
  dateInput.value = new Date().toISOString().slice(0, 10);
  render();
  renderPresets();
})();