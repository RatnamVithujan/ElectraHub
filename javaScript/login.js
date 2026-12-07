/* JavaScript for Login / Register */

const tabs = document.querySelectorAll(".auth-tab");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

function nextPage(user) {
  const next = new URLSearchParams(window.location.search).get("next");
  // only allow plain local page names like "reservation.html" or "product-details.html?id=3"
  if (next && /^[a-zA-Z0-9_-]+\.html(\?[a-zA-Z0-9_=&-]*)?$/.test(next)) return next;
  return user.role === "admin" ? "admin.html" : "home.html";
}

function showTab(name) {
  tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  loginForm.hidden = name !== "login";
  registerForm.hidden = name !== "register";
}
tabs.forEach((t) => t.addEventListener("click", () => showTab(t.dataset.tab)));
if (window.location.hash === "#register") showTab("register");

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

async function submit(form, action) {
  const msg = form.querySelector(".msg");
  const btn = form.querySelector("button[type=submit]");
  const data = formData(form);

  if (action === "register" && data.password !== data.confirm) {
    msg.className = "msg error";
    msg.textContent = "Passwords do not match.";
    return;
  }

  btn.disabled = true;
  msg.className = "msg";
  msg.textContent = "Please wait...";

  try {
    const res = await EH.sendJSON("auth.php?action=" + action, data);
    window.location.href = nextPage(res.user);
  } catch (err) {
    msg.className = "msg error";
    msg.textContent = err.message;
    btn.disabled = false;
  }
}

loginForm.addEventListener("submit", (e) => { e.preventDefault(); submit(loginForm, "login"); });
registerForm.addEventListener("submit", (e) => { e.preventDefault(); submit(registerForm, "register"); });

// already signed in? skip the form
EH.ready.then((user) => { if (user) window.location.href = nextPage(user); });
