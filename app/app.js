const STORAGE_KEY = "registro-interazioni";

const DEFAULT_STATE = {
  contacts: [
    { id: "c1", name: "Contatto 1", phone: "3331547454" },
    { id: "c2", name: "Contatto 2", phone: "3462276642" },
  ],
  interactions: [],
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.contacts) || !Array.isArray(parsed.interactions)) {
      return structuredClone(DEFAULT_STATE);
    }
    return parsed;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let state = loadState();

const contactForm = document.getElementById("contact-form");
const contactName = document.getElementById("contact-name");
const contactPhone = document.getElementById("contact-phone");
const contactList = document.getElementById("contact-list");

const interactionForm = document.getElementById("interaction-form");
const fromSelect = document.getElementById("from-contact");
const toSelect = document.getElementById("to-contact");
const typeSelect = document.getElementById("interaction-type");
const dateInput = document.getElementById("interaction-date");
const notesInput = document.getElementById("interaction-notes");

const filterSelect = document.getElementById("filter-contact");
const interactionList = document.getElementById("interaction-list");
const emptyState = document.getElementById("empty-state");
const exportBtn = document.getElementById("export-btn");
const clearBtn = document.getElementById("clear-btn");

const TYPE_LABELS = {
  chat: "Chat",
  chiamata: "Chiamata",
  incontro: "Incontro",
  altro: "Attività varia",
};

function contactLabel(contact) {
  return contact.name ? `${contact.name} (${contact.phone})` : contact.phone;
}

function findContact(id) {
  return state.contacts.find((c) => c.id === id);
}

function renderContacts() {
  contactList.innerHTML = "";
  for (const contact of state.contacts) {
    const li = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = contact.name || "(senza nome)";
    const phone = document.createElement("span");
    phone.className = "phone";
    phone.textContent = contact.phone;
    li.append(label, phone);
    contactList.appendChild(li);
  }

  for (const select of [fromSelect, toSelect, filterSelect]) {
    const previous = select.value;
    const keepAll = select === filterSelect;
    select.innerHTML = keepAll ? '<option value="">Tutti</option>' : "";
    for (const contact of state.contacts) {
      const option = document.createElement("option");
      option.value = contact.id;
      option.textContent = contactLabel(contact);
      select.appendChild(option);
    }
    if ([...select.options].some((o) => o.value === previous)) {
      select.value = previous;
    }
  }
  if (state.contacts.length >= 2 && fromSelect.value === toSelect.value) {
    toSelect.value = state.contacts.find((c) => c.id !== fromSelect.value).id;
  }
}

function renderInteractions() {
  const filter = filterSelect.value;
  const items = state.interactions
    .filter((i) => !filter || i.from === filter || i.to === filter)
    .sort((a, b) => b.date.localeCompare(a.date));

  interactionList.innerHTML = "";
  emptyState.style.display = items.length ? "none" : "block";

  for (const item of items) {
    const li = document.createElement("li");
    const from = findContact(item.from);
    const to = findContact(item.to);

    const meta = document.createElement("div");
    meta.className = "meta";

    const badge = document.createElement("span");
    badge.className = `badge ${item.type}`;
    badge.textContent = TYPE_LABELS[item.type] || item.type;

    const who = document.createElement("span");
    who.textContent = `${from ? contactLabel(from) : "?"} → ${to ? contactLabel(to) : "?"}`;

    const when = document.createElement("span");
    when.className = "when";
    when.textContent = new Date(item.date).toLocaleString("it-IT", {
      dateStyle: "short",
      timeStyle: "short",
    });

    const del = document.createElement("button");
    del.className = "delete-btn";
    del.type = "button";
    del.textContent = "Elimina";
    del.addEventListener("click", () => {
      state.interactions = state.interactions.filter((i) => i.id !== item.id);
      saveState();
      renderInteractions();
    });

    meta.append(badge, who, when, del);
    li.appendChild(meta);

    if (item.notes) {
      const notes = document.createElement("p");
      notes.className = "notes";
      notes.textContent = item.notes;
      li.appendChild(notes);
    }

    interactionList.appendChild(li);
  }
}

contactForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const phone = contactPhone.value.trim();
  if (state.contacts.some((c) => c.phone === phone)) {
    alert("Questo numero è già presente.");
    return;
  }
  state.contacts.push({
    id: `c${Date.now()}`,
    name: contactName.value.trim(),
    phone,
  });
  saveState();
  contactForm.reset();
  renderContacts();
});

interactionForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (fromSelect.value === toSelect.value) {
    alert("Seleziona due contatti diversi.");
    return;
  }
  state.interactions.push({
    id: `i${Date.now()}`,
    from: fromSelect.value,
    to: toSelect.value,
    type: typeSelect.value,
    date: dateInput.value,
    notes: notesInput.value.trim(),
  });
  saveState();
  notesInput.value = "";
  renderInteractions();
});

filterSelect.addEventListener("change", renderInteractions);

exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "interazioni.json";
  a.click();
  URL.revokeObjectURL(url);
});

clearBtn.addEventListener("click", () => {
  if (!confirm("Cancellare tutti i contatti e le interazioni?")) return;
  state = structuredClone(DEFAULT_STATE);
  saveState();
  renderContacts();
  renderInteractions();
});

function init() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  dateInput.value = now.toISOString().slice(0, 16);
  renderContacts();
  renderInteractions();
}

init();
