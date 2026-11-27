const dashboardDate = document.getElementById("currentDate");
const sessions = [];
const knownRecorders = ["Caroline", "Kevin"];
const today = getNairobiDate();
let currentUser = null;
let recorderName = "Account";
const todayParts = today.split("-").map(Number);
let calendarMonth = new Date(Date.UTC(todayParts[0], todayParts[1] - 1, 1));
let selectedCalendarDate = today;

dashboardDate.textContent = new Date().toLocaleDateString("en-KE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Nairobi"
});

function getNairobiDate() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Nairobi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());
    const part = name => parts.find(item => item.type === name).value;
    return `${part("year")}-${part("month")}-${part("day")}`;
}

function getRecorderName(user) {
    return getRecorderForUser(user) || "Account";
}

function getEarnings(session) {
    return getEarningsCents(session) / 100;
}

function getEarningsCents(session) {
    return Math.round(
        (Number(session.endingBalance) - Number(session.startingBalance)) * 100
    );
}

function sumEarnings(records) {
    return records.reduce((sum, session) => sum + getEarningsCents(session), 0) / 100;
}

function formatMoney(value) {
    return `$${Number(value).toFixed(2)}`;
}

function formatDate(date) {
    if (!date) return "";
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getRecorders() {
    return Array.from(new Set([
        ...knownRecorders,
        ...sessions.map(session => session.recorder).filter(Boolean)
    ])).sort((a, b) => a.localeCompare(b));
}

function createTableRow(session, includeDate, allowDelete) {
    const row = document.createElement("tr");
    const values = [
        session.recorder,
        ...(includeDate ? [formatDate(session.date)] : []),
        formatMoney(session.startingBalance),
        formatMoney(session.endingBalance),
        formatMoney(getEarnings(session)),
        `${(Number(session.durationMinutes) / 60).toFixed(2)} hours`
    ];

    values.forEach((value, index) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        if (index === (includeDate ? 4 : 3)) {
            cell.className = "earnings-cell";
        }
        row.appendChild(cell);
    });

    if (allowDelete && session.createdBy === currentUser.id) {
        const actionCell = document.createElement("td");
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-session-btn";
        deleteButton.textContent = "Delete";
        deleteButton.setAttribute(
            "aria-label",
            `Delete ${session.recorder}'s session from ${formatDate(session.date)}`
        );
        deleteButton.addEventListener("click", () => deleteSession(session, deleteButton));
        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);
    }

    return row;
}

function renderTable(table, rows, includeDate, emptyMessage, allowDelete = false) {
    table.replaceChildren();
    if (rows.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = (includeDate ? 6 : 5) + (allowDelete ? 1 : 0);
        cell.textContent = emptyMessage;
        row.appendChild(cell);
        table.appendChild(row);
        return;
    }

    rows.forEach(session => {
        table.appendChild(createTableRow(session, includeDate, allowDelete));
    });
}

function getWeekStart(date) {
    const value = new Date(`${date}T00:00:00Z`);
    value.setUTCDate(value.getUTCDate() - ((value.getUTCDay() + 6) % 7));
    return value.toISOString().slice(0, 10);
}

function isInPeriod(session, period) {
    if (period === "all") return true;
    const sessionDate = new Date(`${session.date}T00:00:00Z`);
    const currentDate = new Date(`${today}T00:00:00Z`);
    if (period === "month") {
        return sessionDate.getUTCFullYear() === currentDate.getUTCFullYear() &&
            sessionDate.getUTCMonth() === currentDate.getUTCMonth();
    }
    return session.date >= getWeekStart(today) && session.date <= today;
}

function updateDashboard() {
    const total = sumEarnings(sessions);
    const todayTotal = sumEarnings(sessions.filter(session => session.date === today));

    document.getElementById("totalEarnings").textContent = formatMoney(total);
    document.getElementById("todayEarnings").textContent = formatMoney(todayTotal);

    const recorderContainer = document.getElementById("recorderEarnings");
    recorderContainer.replaceChildren();
    getRecorders().forEach(recorder => {
        const recorderTotal = sumEarnings(
            sessions.filter(session => session.recorder === recorder)
        );
        const card = document.createElement("div");
        card.className = "summary-card";
        const top = document.createElement("div");
        top.className = "card-top";
        const label = document.createElement("span");
        label.textContent = `${recorder}'s Earnings`;
        const icon = document.createElement("i");
        icon.className = "fa-solid fa-user";
        top.append(label, icon);
        const amount = document.createElement("h2");
        amount.textContent = formatMoney(recorderTotal);
        const detail = document.createElement("small");
        detail.textContent = "Individual earnings";
        card.append(top, amount, detail);
        recorderContainer.appendChild(card);
    });

    const latest = sessions[sessions.length - 1];
    document.getElementById("accountBalance").textContent =
        latest ? formatMoney(latest.endingBalance) : "$0.00";
    document.getElementById("lastSession").textContent =
        latest ? formatDate(latest.date) : "No records";

    renderTable(
        document.getElementById("sessionTable"),
        sessions.slice().reverse().slice(0, 5),
        true,
        "No sessions recorded yet.",
        true
    );
    renderEarningsChart();
}

function renderEarningsChart() {
    const chart = document.getElementById("earningsChart");
    const period = document.getElementById("periodFilter").value;
    const filtered = sessions.filter(session => isInPeriod(session, period));
    const dailyTotals = new Map();
    filtered.forEach(session => {
        dailyTotals.set(
            session.date,
            (dailyTotals.get(session.date) || 0) + getEarningsCents(session)
        );
    });

    chart.replaceChildren();
    const entries = Array.from(dailyTotals.entries()).sort(([a], [b]) => a.localeCompare(b));
    if (entries.length === 0) {
        const empty = document.createElement("p");
        empty.className = "chart-empty";
        empty.textContent = "No earnings recorded in this period.";
        chart.appendChild(empty);
        return;
    }

    const maximum = Math.max(...entries.map(([, amount]) => amount), 1);
    entries.forEach(([date, amount]) => {
        const column = document.createElement("div");
        column.className = "chart-column";
        column.title = `${formatDate(date)}: ${formatMoney(amount / 100)}`;
        const bar = document.createElement("div");
        bar.className = "chart-bar";
        bar.style.height = `${Math.max((amount / maximum) * 100, 4)}%`;
        const label = document.createElement("span");
        label.textContent = new Date(`${date}T00:00:00`).toLocaleDateString("en-KE", {
            day: "numeric",
            month: "short"
        });
        column.append(bar, label);
        chart.appendChild(column);
    });
}

function updateHistory() {
    const filter = document.getElementById("historyRecorderFilter").value;
    const filtered = sessions
        .filter(session => filter === "all" || session.recorder === filter)
        .slice()
        .reverse();
    document.getElementById("historySummary").textContent =
        `${filtered.length} session${filtered.length === 1 ? "" : "s"}`;
    renderTable(
        document.getElementById("historyTable"),
        filtered,
        true,
        "No sessions match this recorder."
    );
}

function updateReports() {
    const period = document.getElementById("reportPeriodFilter").value;
    const filtered = sessions.filter(session => isInPeriod(session, period));
    const total = sumEarnings(filtered);
    document.getElementById("reportTotal").textContent = formatMoney(total);
    document.getElementById("reportSessionCount").textContent = String(filtered.length);
    document.getElementById("reportPeriodLabel").textContent =
        period === "all" ? "All time" : period === "month" ? "This month" : "This week";

    const container = document.getElementById("reportRecorderTotals");
    container.replaceChildren();
    const totals = getRecorders().map(recorder => ({
        recorder,
        total: sumEarnings(filtered.filter(session => session.recorder === recorder))
    }));
    const maxTotal = Math.max(...totals.map(item => item.total), 0);
    totals.forEach(item => {
        const row = document.createElement("div");
        row.className = "recorder-report";
        const name = document.createElement("strong");
        name.textContent = item.recorder;
        const track = document.createElement("div");
        track.className = "report-bar-track";
        const bar = document.createElement("div");
        bar.className = "report-bar";
        bar.style.width = `${maxTotal ? (item.total / maxTotal) * 100 : 0}%`;
        track.appendChild(bar);
        const amount = document.createElement("span");
        amount.textContent = formatMoney(item.total);
        row.append(name, track, amount);
        container.appendChild(row);
    });
}

function selectCalendarDate(date) {
    selectedCalendarDate = date;
    document.getElementById("selectedDayHeading").textContent = formatDate(date);
    const daySessions = sessions.filter(session => session.date === date).slice().reverse();
    renderTable(
        document.getElementById("calendarDayTable"),
        daySessions,
        false,
        "No sessions recorded on this day."
    );
    renderCalendar();
}

function renderCalendar() {
    const year = calendarMonth.getUTCFullYear();
    const month = calendarMonth.getUTCMonth();
    document.getElementById("calendarMonth").textContent =
        calendarMonth.toLocaleDateString("en-KE", {
            month: "long",
            year: "numeric",
            timeZone: "UTC"
        });

    const grid = document.getElementById("calendarGrid");
    grid.replaceChildren();
    const firstWeekday = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
    const numberOfDays = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    for (let blank = 0; blank < firstWeekday; blank += 1) {
        const spacer = document.createElement("div");
        spacer.className = "calendar-spacer";
        grid.appendChild(spacer);
    }

    for (let day = 1; day <= numberOfDays; day += 1) {
        const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const daySessions = sessions.filter(session => session.date === date);
        const total = sumEarnings(daySessions);
        const button = document.createElement("button");
        button.type = "button";
        button.className = `calendar-day${date === selectedCalendarDate ? " selected" : ""}`;
        button.setAttribute("aria-label", `${formatDate(date)}, ${daySessions.length} sessions, ${formatMoney(total)}`);
        const dayNumber = document.createElement("span");
        dayNumber.className = "calendar-day-number";
        dayNumber.textContent = String(day);
        button.appendChild(dayNumber);
        if (daySessions.length) {
            const earnings = document.createElement("span");
            earnings.className = "calendar-day-earnings";
            earnings.textContent = formatMoney(total);
            button.appendChild(earnings);
            const count = document.createElement("span");
            count.className = "calendar-day-count";
            count.textContent = `${daySessions.length} session${daySessions.length === 1 ? "" : "s"}`;
            button.appendChild(count);
        }
        button.addEventListener("click", () => selectCalendarDate(date));
        grid.appendChild(button);
    }
}

function updateRecorderProfile() {
    document.getElementById("sidebarRecorder").textContent = recorderName;
    document.getElementById("userAvatar").textContent = recorderName.slice(0, 1).toUpperCase();
    document.getElementById("settingsRecorder").textContent = recorderName;
    document.getElementById("settingsEmail").textContent = currentUser.email || "Not available";
}

function showDataError(error) {
    const message = `Could not load sessions: ${error.message || "Unknown error"}`;
    document.querySelectorAll(".data-message").forEach(element => {
        element.textContent = message;
        element.classList.add("error");
    });
    document.getElementById("historySummary").textContent = message;
}

async function loadSessions() {
    const { data, error } = await db
        .from("earning_sessions")
        .select("id, recorder, session_date, start_time, end_time, starting_balance, ending_balance, duration_minutes, created_by")
        .order("session_date", { ascending: true })
        .order("end_time", { ascending: true });

    if (error) throw error;

    sessions.splice(0, sessions.length, ...data.map(row => ({
        id: row.id,
        createdBy: row.created_by,
        recorder: row.recorder,
        date: row.session_date,
        startTime: row.start_time,
        endTime: row.end_time,
        startingBalance: Number(row.starting_balance),
        endingBalance: Number(row.ending_balance),
        durationMinutes: Number(row.duration_minutes)
    })));

    document.getElementById("dashboardMessage").textContent = "";
    document.getElementById("historyMessage").textContent = "";
    document.getElementById("reportsMessage").textContent = "";
    document.getElementById("calendarMessage").textContent = "";
    document.getElementById("settingsMessage").textContent = "";

    const recorderFilter = document.getElementById("historyRecorderFilter");
    getRecorders().forEach(recorder => {
        const option = document.createElement("option");
        option.value = recorder;
        option.textContent = recorder;
        recorderFilter.appendChild(option);
    });

    updateDashboard();
    updateHistory();
    updateReports();
    renderCalendar();
    selectCalendarDate(selectedCalendarDate);
}

async function deleteSession(session, button) {
    const confirmed = window.confirm(
        `Delete ${session.recorder}'s session from ${formatDate(session.date)}? This cannot be undone.`
    );
    if (!confirmed) return;

    button.disabled = true;
    button.textContent = "Deleting...";

    try {
        const { data, error } = await db
            .from("earning_sessions")
            .delete()
            .eq("id", session.id)
            .eq("created_by", currentUser.id)
            .select("id");

        if (error) throw error;
        if (!data || data.length === 0) {
            throw new Error(
                "No session was deleted. Check that you own this session and the owner-only DELETE policy is applied in Supabase."
            );
        }

        const sessionIndex = sessions.findIndex(item => item.id === session.id);
        if (sessionIndex !== -1) sessions.splice(sessionIndex, 1);

        updateDashboard();
        updateHistory();
        updateReports();
        selectCalendarDate(selectedCalendarDate);

        const message = document.getElementById("dashboardMessage");
        message.textContent = "Session deleted.";
        message.classList.remove("error");
    } catch (error) {
        console.error("Session deletion error:", error);
        const message = document.getElementById("dashboardMessage");
        message.textContent = `Could not delete session: ${error.message || "Unknown error"}`;
        message.classList.add("error");
        button.disabled = false;
        button.textContent = "Delete";
    }
}

function setActiveView(view) {
    const supportedViews = ["dashboard", "history", "reports", "calendar", "settings"];
    const activeView = supportedViews.includes(view) ? view : "dashboard";
    document.querySelectorAll("[data-view-panel]").forEach(panel => {
        panel.hidden = panel.dataset.viewPanel !== activeView;
    });
    document.querySelectorAll(".sidebar [data-view]").forEach(link => {
        const active = link.dataset.view === activeView;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    });
}

document.querySelectorAll("[data-view]").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        const view = link.dataset.view;
        if (window.location.hash !== `#${view}`) {
            window.location.hash = view;
        }
        setActiveView(view);
    });
});

window.addEventListener("hashchange", () => {
    setActiveView(window.location.hash.slice(1));
});

document.getElementById("newSessionBtn").addEventListener("click", () => {
    window.location.href = "pages/record-session.html";
});
document.querySelectorAll("[data-new-session]").forEach(button => {
    button.addEventListener("click", () => {
        window.location.href = "pages/record-session.html";
    });
});
document.getElementById("periodFilter").addEventListener("change", renderEarningsChart);
document.getElementById("historyRecorderFilter").addEventListener("change", updateHistory);
document.getElementById("reportPeriodFilter").addEventListener("change", updateReports);
document.getElementById("previousMonth").addEventListener("click", () => {
    calendarMonth = new Date(Date.UTC(
        calendarMonth.getUTCFullYear(),
        calendarMonth.getUTCMonth() - 1,
        1
    ));
    selectedCalendarDate = `${calendarMonth.getUTCFullYear()}-${String(calendarMonth.getUTCMonth() + 1).padStart(2, "0")}-01`;
    selectCalendarDate(selectedCalendarDate);
});
document.getElementById("nextMonth").addEventListener("click", () => {
    calendarMonth = new Date(Date.UTC(
        calendarMonth.getUTCFullYear(),
        calendarMonth.getUTCMonth() + 1,
        1
    ));
    selectedCalendarDate = `${calendarMonth.getUTCFullYear()}-${String(calendarMonth.getUTCMonth() + 1).padStart(2, "0")}-01`;
    selectCalendarDate(selectedCalendarDate);
});

async function logout() {
    const { error } = await db.auth.signOut();
    if (error) {
        document.getElementById("settingsMessage").textContent =
            `Could not log out: ${error.message}`;
        document.getElementById("settingsMessage").classList.add("error");
        return;
    }
    window.location.href = "login.html";
}

document.getElementById("logoutBtn").addEventListener("click", logout);
document.getElementById("settingsLogoutBtn").addEventListener("click", logout);

async function initializeDashboard() {
    const { data, error } = await db.auth.getSession();
    if (error || !data.session) {
        window.location.href = "login.html";
        return;
    }

    currentUser = data.session.user;
    recorderName = getRecorderName(currentUser);
    updateRecorderProfile();
    setActiveView(window.location.hash.slice(1));

    try {
        await loadSessions();
    } catch (loadError) {
        console.error("Session loading error:", loadError);
        showDataError(loadError);
    }
}

initializeDashboard();
