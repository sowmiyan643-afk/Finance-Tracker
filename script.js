
let transactions = JSON.parse(
    localStorage.getItem("transactions") || "[]"
);

let budget = Number(localStorage.getItem("budget")) || 15000;
let goal = Number(localStorage.getItem("goal")) || 30000;

const categories = {
    income: ["Salary", "Freelance", "Business", "Gift", "Other"],
    expense: ["Food", "Transport", "Shopping", "Bills", "Health", "Education", "Entertainment", "Other"]
};

const $ = id => document.getElementById(id);

function money(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

function saveData() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
}

function getTotals() {
    let income = 0;
    let expense = 0;

    transactions.forEach(t => {
        if (t.type === "income") income += t.amount;
        else expense += t.amount;
    });

    return { income, expense };
}

function updateSummary() {
    const totals = getTotals();

    $("income").textContent = money(totals.income);
    $("expense").textContent = money(totals.expense);
    $("balance").textContent = money(totals.income - totals.expense);

    let rate = totals.income
        ? ((totals.income - totals.expense) / totals.income) * 100
        : 0;

    $("savingRate").textContent = rate.toFixed(1) + "%";
}

function updateCategories() {
    const type = $("type").value;

    $("category").innerHTML = categories[type]
        .map(c => `<option value="${c}">${c}</option>`)
        .join("");
}

function openModal() {
    $("transactionModal").style.display = "flex";
    $("date").value = new Date().toISOString().slice(0, 10);
    updateCategories();
}

function closeModal() {
    $("transactionModal").style.display = "none";
}

$("transactionForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const amount = Number($("amount").value);

    if (amount <= 0) {
        alert("Enter a valid amount!");
        return;
    }

    const transaction = {
        id: Date.now(),
        description: $("description").value.trim(),
        amount: amount,
        type: $("type").value,
        category: $("category").value,
        date: $("date").value
    };

    if (!transaction.description) {
        alert("Enter a description!");
        return;
    }

    transactions.push(transaction);

    saveData();
    closeModal();
    this.reset();

    updateCategories();
    refresh();

    alert("Transaction added successfully! 🌸");
});

function displayTransactions() {
    let list = [...transactions];

    const search = $("search").value.toLowerCase();
    const filter = $("filterType").value;

    list = list.filter(t =>
        t.description.toLowerCase().includes(search) &&
        (filter === "all" || t.type === filter)
    );

    list.sort((a, b) => b.date.localeCompare(a.date));

    $("transactionList").innerHTML = list.map(t => `
        <tr>
            <td>${escapeHtml(t.description)}</td>
            <td>${escapeHtml(t.category)}</td>
            <td>${t.date}</td>
            <td>${t.type}</td>
            <td class="${t.type === "income" ? "income-text" : "expense-text"}">
                ${t.type === "income" ? "+" : "-"}${money(t.amount)}
            </td>
            <td>
                <button class="delete-btn" onclick="deleteTransaction(${t.id})">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");

    $("emptyMessage").style.display = list.length ? "none" : "block";
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function deleteTransaction(id) {
    if (confirm("Delete this transaction?")) {
        transactions = transactions.filter(t => t.id !== id);

        saveData();
        refresh();
    }
}

function updateBudget() {
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);

    const monthlyExpenses = transactions
        .filter(t => t.type === "expense" && t.date.slice(0, 7) === currentMonth)
        .reduce((sum, t) => sum + t.amount, 0);

    $("budgetSpent").textContent = money(monthlyExpenses);
    $("budgetInfo").textContent = "Budget: " + money(budget);

    $("budgetBar").style.width =
        Math.min((monthlyExpenses / budget) * 100, 100) + "%";

    const totals = getTotals();
    const saved = totals.income - totals.expense;

    $("goalSaved").textContent = money(saved);
    $("goalInfo").textContent = "Target: " + money(goal);

    $("goalBar").style.width =
        Math.min(Math.max(saved / goal, 0) * 100, 100) + "%";
}

function editBudget() {
    let value = prompt("Enter your monthly budget:", budget);

    if (value !== null && Number(value) > 0) {
        budget = Number(value);
        localStorage.setItem("budget", budget);
        updateBudget();
    }
}

function editGoal() {
    let value = prompt("Enter your savings goal:", goal);

    if (value !== null && Number(value) > 0) {
        goal = Number(value);
        localStorage.setItem("goal", goal);
        updateBudget();
    }
}

function updateInsights() {
    const expenses = transactions.filter(t => t.type === "expense");

    let categoryTotals = {};

    expenses.forEach(t => {
        categoryTotals[t.category] =
            (categoryTotals[t.category] || 0) + t.amount;
    });

    let top = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1])[0];

    $("topCategory").textContent = top
        ? "Top Category: " + top[0]
        : "Top Category: None";

    const today = new Date().getDate();

    const daily = expenses.reduce((sum, t) => sum + t.amount, 0) /
        Math.max(today, 1);

    $("dailySpend").textContent = "Daily Expense: " + money(daily);

    $("moneyTip").textContent =
        "💡 Plan your expenses and save money regularly!";
}

function drawChart() {
    const canvas = $("expenseChart");
    const ctx = canvas.getContext("2d");

    const width = canvas.clientWidth || 400;
    const height = 280;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.scale(dpr, dpr);

    const totals = {};

    transactions
        .filter(t => t.type === "expense")
        .forEach(t => {
            totals[t.category] = (totals[t.category] || 0) + t.amount;
        });

    const entries = Object.entries(totals);

    const total = entries.reduce((sum, e) => sum + e[1], 0);

    const colors = [
        "#e85d96",
        "#f7a6c9",
        "#ec6b83",
        "#ffc1dc",
        "#d94f88",
        "#f3c5d9",
        "#f49bc0",
        "#ffb4d4"
    ];

    ctx.clearRect(0, 0, width, height);

    if (!total) {
        ctx.fillStyle = "#a17d8d";
        ctx.font = "15px Poppins";
        ctx.textAlign = "center";
        ctx.fillText("No expenses yet 🌸", width / 2, height / 2);
        return;
    }

    let start = -Math.PI / 2;

    const radius = Math.min(width * 0.32, 95);
    const centerX = width / 2;
    const centerY = height / 2;

    entries.forEach((entry, index) => {
        const slice = (entry[1] / total) * Math.PI * 2;

        ctx.beginPath();

        ctx.arc(
            centerX,
            centerY,
            radius,
            start,
            start + slice
        );

        ctx.strokeStyle = colors[index % colors.length];
        ctx.lineWidth = 28;
        ctx.stroke();

        start += slice;
    });

    ctx.fillStyle = "#e85d96";
    ctx.font = "bold 14px Poppins";
    ctx.textAlign = "center";

    ctx.fillText("Expenses", centerX, centerY - 5);

    ctx.fillStyle = "#a17d8d";
    ctx.font = "12px Poppins";

    ctx.fillText(money(total), centerX, centerY + 17);
}

function exportCSV() {
    if (!transactions.length) {
        alert("No transactions to export!");
        return;
    }

    let csv = "Description,Amount,Type,Category,Date\n";

    transactions.forEach(t => {
        csv += [
            t.description,
            t.amount,
            t.type,
            t.category,
            t.date
        ].map(value => `"${String(value).replace(/"/g, '""')}"`)
         .join(",") + "\n";
    });

    const blob = new Blob(["\ufeff" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "pink-finance-report.csv";
    link.click();

    URL.revokeObjectURL(url);
}

function clearAll() {
    if (confirm("Delete all transactions?")) {
        transactions = [];

        saveData();
        refresh();
    }
}

$("search").addEventListener("input", displayTransactions);
$("filterType").addEventListener("change", displayTransactions);

$("themeBtn").addEventListener("click", function() {
    document.body.classList.toggle("dark");

    this.textContent = document.body.classList.contains("dark")
        ? "☀ Light Mode"
        : "🌙 Dark Mode";
});

function refresh() {
    updateSummary();
    displayTransactions();
    updateBudget();
    updateInsights();
    drawChart();
}

updateCategories();
refresh();

window.addEventListener("resize", drawChart);
