
// ==========================================
// DOLLARTRACK - SESSION RECORDING
// ==========================================

const startingBalance = document.getElementById("startingBalance");
const endingBalance = document.getElementById("endingBalance");

const calculatedEarnings = document.getElementById("calculatedEarnings");
const calculatedDuration = document.getElementById("calculatedDuration");

const sessionForm = document.getElementById("sessionForm");
const recorderInput = document.getElementById("recorder");
const loggedInRecorder = document.getElementById("loggedInRecorder");
const formMessage = document.getElementById("formMessage");
const saveButton = document.getElementById("saveSessionBtn");

let currentUser = null;
let recorderName = null;
let durationMinutes = 0;


// ==========================================
// 1. CHECK LOGIN AND IDENTIFY RECORDER
// ==========================================

async function initializeSessionForm() {

    const { data, error } = await db.auth.getUser();

    if (error || !data.user) {
        window.location.href = "../login.html";
        return;
    }

    currentUser = data.user;

    const identifiedRecorder = getRecorderForUser(currentUser);

    // Diagnostic message: check the signed-in account.
    console.log("Logged in user ID:", currentUser.id);

    if (!identifiedRecorder) {
        loggedInRecorder.textContent = "Account not recognised";

        formMessage.textContent =
            "Your account is not recognised. Please contact the administrator.";

        formMessage.style.color = "red";
        saveButton.disabled = true;
        return;
    }

    recorderName = identifiedRecorder;
    recorderInput.value = recorderName;
    loggedInRecorder.textContent = recorderName;

}


// ==========================================
// 2. CALCULATE EARNINGS
// ==========================================

function calculateSession() {

    const start = Number(startingBalance.value);
    const end = Number(endingBalance.value);

    if (
        startingBalance.value === "" ||
        endingBalance.value === ""
    ) {
        calculatedEarnings.textContent = "$0.00";
        return;
    }

    const earnings = end - start;

    if (earnings < 0) {
        calculatedEarnings.textContent =
            "Invalid balance difference";
        return;
    }

    calculatedEarnings.textContent =
        `$${earnings.toFixed(2)}`;
}


// ==========================================
// 3. CALCULATE WORKING DURATION
// ==========================================

function calculateDuration() {

    const start = document.getElementById("startTime").value;
    const end = document.getElementById("endTime").value;

    if (!start || !end) {
        durationMinutes = 0;
        calculatedDuration.textContent = "Duration: 0 hours";
        return;
    }

    const [startHour, startMinute] = start.split(":").map(Number);
    const [endHour, endMinute] = end.split(":").map(Number);

    const startMinutes = startHour * 60 + startMinute;

    let endMinutes = endHour * 60 + endMinute;

    if (endMinutes < startMinutes) {
        endMinutes += 24 * 60;
    }

    durationMinutes = endMinutes - startMinutes;

    const hours = Math.floor(durationMinutes / 60);
    const minutes = durationMinutes % 60;

    calculatedDuration.textContent =
        `Duration: ${hours} hours ${minutes} minutes`;
}


// ==========================================
// 4. INPUT EVENT LISTENERS
// ==========================================

startingBalance.addEventListener("input", calculateSession);
endingBalance.addEventListener("input", calculateSession);

document.getElementById("startTime")
    .addEventListener("input", calculateDuration);

document.getElementById("endTime")
    .addEventListener("input", calculateDuration);


// ==========================================
// 5. SAVE SESSION TO SUPABASE
// ==========================================

sessionForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    if (!currentUser || !recorderName) {
        formMessage.textContent = "Please sign in again.";
        formMessage.style.color = "red";
        return;
    }

    const sessionDate =
        document.getElementById("sessionDate").value;

    const startTime =
        document.getElementById("startTime").value;

    const endTime =
        document.getElementById("endTime").value;

    const start = Number(startingBalance.value);
    const end = Number(endingBalance.value);

    if (
        startingBalance.value === "" ||
        endingBalance.value === "" ||
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        end < start
    ) {
        formMessage.textContent =
            "Please enter valid balances. Ending balance cannot be lower than starting balance.";

        formMessage.style.color = "red";
        return;
    }

    if (!sessionDate || !startTime || !endTime) {
        formMessage.textContent =
            "Please complete the date and time fields.";

        formMessage.style.color = "red";
        return;
    }

    if (durationMinutes <= 0) {
        formMessage.textContent =
            "Session duration must be greater than zero.";

        formMessage.style.color = "red";
        return;
    }

    const earnings = Number((end - start).toFixed(2));

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    formMessage.textContent = "Saving your session...";
    formMessage.style.color = "#2563eb";

    try {

        const { error } = await db
            .from("earning_sessions")
            .insert({
                recorder: recorderName,
                session_date: sessionDate,
                start_time: startTime,
                end_time: endTime,
                starting_balance: start,
                ending_balance: end,
                duration_minutes: durationMinutes,
                created_by: currentUser.id
            });

        if (error) {
            throw error;
        }

        formMessage.textContent =
            `Success! $${earnings.toFixed(2)} earned. Your session has been saved.`;

        formMessage.style.color = "green";

        sessionForm.reset();

        calculatedEarnings.textContent = "$0.00";
        calculatedDuration.textContent = "Duration: 0 hours";
        durationMinutes = 0;

        document.getElementById("sessionDate").value =
            new Date().toLocaleDateString("en-KE", {
                timeZone: "Africa/Nairobi"
            });

    } catch (error) {

        console.error("Session saving error:", error);

        formMessage.textContent =
            "Could not save session: " + error.message;

        formMessage.style.color = "red";

    } finally {

        saveButton.disabled = false;
        saveButton.innerHTML =
            '<i class="fas fa-save"></i> Save Session';

    }

});


// ==========================================
// 6. SET TODAY'S DATE
// ==========================================

document.getElementById("sessionDate").value =
    new Date().toLocaleDateString("en-CA", {
        timeZone: "Africa/Nairobi"
    });


// ==========================================
// 7. INITIALIZE FORM
// ==========================================

initializeSessionForm();
