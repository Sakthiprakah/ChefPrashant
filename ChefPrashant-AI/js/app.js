const state = {
  ingredients: [],
  foods: [],
  selected: null
};

const $ = (id) => document.getElementById(id);

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3000);
}

function renderIngredients() {
  $("ingredientChips").innerHTML = state.ingredients.map((item, i) =>
    `<span class="chip">${escapeHtml(item)} <button onclick="removeIngredient(${i})">×</button></span>`
  ).join("");
}

window.removeIngredient = (i) => {
  state.ingredients.splice(i, 1);
  renderIngredients();
};

function addIngredient() {
  const input = $("ingredientInput");
  const values = input.value.split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  for (const value of values) {
    if (!state.ingredients.includes(value)) state.ingredients.push(value);
  }
  input.value = "";
  renderIngredients();
}

$("addIngredient").addEventListener("click", addIngredient);
$("ingredientInput").addEventListener("keydown", e => {
  if (e.key === "Enter") addIngredient();
});

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  }[c]));
}

function emojiFor(name) {
  const n = name.toLowerCase();
  if (n.includes("chicken")) return "🍗";
  if (n.includes("rice")) return "🍚";
  if (n.includes("pasta")) return "🍝";
  if (n.includes("egg")) return "🍳";
  if (n.includes("curry")) return "🍛";
  if (n.includes("salad")) return "🥗";
  if (n.includes("soup")) return "🍲";
  if (n.includes("sandwich")) return "🥪";
  if (n.includes("pizza")) return "🍕";
  if (n.includes("noodle")) return "🍜";
  return "🍽️";
}

function renderFoods() {
  const grid = $("foodGrid");
  grid.innerHTML = state.foods.map((food, i) => `
    <article class="food-card">
      <div class="food-visual">
        <span>${emojiFor(food.name)}</span>
        <span class="match">${food.match_score}% Match</span>
      </div>
      <div class="card-body">
        <h3>${escapeHtml(food.name)}</h3>
        <div class="meta-row">
          <span>⏱ ${escapeHtml(food.time_minutes)} min</span>
          <span>👨‍🍳 ${escapeHtml(food.difficulty)}</span>
          <span>🥕 ${escapeHtml(food.ingredient_match)}</span>
        </div>
        <p>${escapeHtml(food.description)}</p>
        <button class="view-btn" onclick="openFood(${i})">View Recipe →</button>
      </div>
    </article>
  `).join("");
}

window.openFood = (i) => {
  state.selected = state.foods[i];
  const f = state.selected;
  $("details").classList.remove("hidden");
  $("discover").classList.add("hidden");
  $("detailName").textContent = f.name;
  $("detailMeta").innerHTML = `
    <span>⏱ ${escapeHtml(f.time_minutes)} min</span>
    <span>👨‍🍳 ${escapeHtml(f.difficulty)}</span>
    <span>⭐ ${escapeHtml(f.match_score)}% match</span>
  `;
  $("detailDescription").textContent = f.description;
  $("detailIngredients").innerHTML = (f.ingredients || []).map(x => `<li>${escapeHtml(x)}</li>`).join("");
  $("detailGood").innerHTML = (f.good_about_it || []).map(x => `<li>${escapeHtml(x)}</li>`).join("");
  $("detailConsider").innerHTML = (f.things_to_consider || []).map(x => `<li>${escapeHtml(x)}</li>`).join("");
  $("detailSteps").innerHTML = (f.steps || []).map(x => `<li>${escapeHtml(x)}</li>`).join("");
  $("foodImage").innerHTML = emojiFor(f.name);
  $("imageBtn").disabled = false;
  $("details").scrollIntoView({ behavior: "smooth" });
};

$("closeDetails").addEventListener("click", () => {
  $("details").classList.add("hidden");
  $("discover").classList.remove("hidden");
  $("discover").scrollIntoView({ behavior: "smooth" });
});

async function callAI(action, payload) {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "AI request failed");
  return data;
}

async function discover() {
  if (!state.ingredients.length) {
    toast("Add at least 2 ingredients first.");
    return;
  }

  $("loading").classList.remove("hidden");
  $("foodGrid").innerHTML = "";
  $("resultNote").textContent = "Analyzing your ingredients, taste and time...";
  try {
    const data = await callAI("recommend", {
      ingredients: state.ingredients,
      mood: $("mood").value,
      time: Number($("time").value),
      taste: $("taste").value
    });
    state.foods = Array.isArray(data.foods) ? data.foods : [];
    renderFoods();
    $("resultNote").textContent = `${state.foods.length} personalized ideas generated from your kitchen.`;
  } catch (err) {
    toast(err.message);
  } finally {
    $("loading").classList.add("hidden");
  }
}

$("discoverBtn").addEventListener("click", discover);

$("surpriseBtn").addEventListener("click", () => {
  if (!state.ingredients.length) {
    state.ingredients = ["rice", "onion", "tomato", "egg"];
    renderIngredients();
  }
  $("mood").value = ["comfort","spicy","quick","healthy"][Math.floor(Math.random()*4)];
  $("taste").value = ["balanced","spicy","tangy","crispy"][Math.floor(Math.random()*4)];
  discover();
});

async function generateImage() {
  if (!state.selected) return;
  $("imageBtn").disabled = true;
  $("imageBtn").textContent = "Generating...";
  try {
    const data = await callAI("image", {
      dish: state.selected.name,
      description: state.selected.description
    });
    if (!data.image) throw new Error("No image was returned.");
    $("foodImage").innerHTML = `<img src="${data.image}" alt="AI generated ${escapeHtml(state.selected.name)}">`;
  } catch (err) {
    toast(err.message);
  } finally {
    $("imageBtn").disabled = false;
    $("imageBtn").textContent = "📸 Generate AI Food Photo";
  }
}
$("imageBtn").addEventListener("click", generateImage);

async function challenge() {
  const ingredients = state.ingredients.length ? state.ingredients : ["potato", "onion", "egg"];
  const btn = $("startChallenge");
  btn.disabled = true;
  btn.textContent = "Creating...";
  try {
    const data = await callAI("challenge", {
      ingredients,
      time: Number($("time").value),
      taste: $("taste").value
    });
    $("challengeResult").innerHTML = `
      <span>🏆</span>
      <h3>${escapeHtml(data.title)}</h3>
      <p>${escapeHtml(data.challenge)}</p>
      <p><strong>Time:</strong> ${escapeHtml(data.time_limit)} minutes</p>
      <p><strong>Bonus:</strong> ${escapeHtml(data.bonus)}</p>
    `;
    $("challengeResult").scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    toast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Start Challenge";
  }
}
$("startChallenge").addEventListener("click", challenge);
$("challengeBtn").addEventListener("click", challenge);

$("themeBtn").addEventListener("click", () => {
  document.body.classList.toggle("light");
  toast("Theme switched.");
});

renderIngredients();
