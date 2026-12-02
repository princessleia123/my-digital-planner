const planner = PlannerStorage.load();
const assignmentList = document.querySelector("#assignment-list");
const assignmentForm = document.querySelector("#assignment-form");
const assignmentSubmit = document.querySelector("#assignment-submit");
const cancelEditButton = document.querySelector("#cancel-edit");
const availabilityInput = document.querySelector("#availability");
const plannerDateInput = document.querySelector("#planner-date");
const plannerTimeInput = document.querySelector("#planner-time");
const questionInput = document.querySelector("#question");
const breakProjectButton = document.querySelector("#break-project-button");
const planButton = document.querySelector("#plan-button");
const aiStatus = document.querySelector("#ai-status");
const aiOutput = document.querySelector("#ai-output");
const scheduleList = document.querySelector("#schedule-list");
let editingAssignmentId = null;

availabilityInput.value = planner.availability;
plannerDateInput.value = planner.plannerDate;
plannerTimeInput.value = planner.plannerTime;
document.querySelector("#due-date").value = planner.plannerDate;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function dateLabel(value) {
  if (!value) return "No date yet";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(value + "T12:00:00"));
}

function save() {
  planner.availability = availabilityInput.value;
  planner.plannerDate = plannerDateInput.value;
  planner.plannerTime = plannerTimeInput.value;
  PlannerStorage.save(planner);
}

function renderAssignments() {
  if (!planner.assignments.length) {
    assignmentList.innerHTML = '<div class="empty-state">No assignments yet. Add one below.</div>';
    return;
  }

  const assignmentsByDueDate = [...planner.assignments].sort((first, second) => {
    const firstDate = String(first.dueDate || "");
    const secondDate = String(second.dueDate || "");
    if (!firstDate && secondDate) return 1;
    if (firstDate && !secondDate) return -1;
    return firstDate.localeCompare(secondDate);
  });

  assignmentList.innerHTML = assignmentsByDueDate.map((assignment) => {
    const missed = assignment.status === "missed";
    const done = assignment.status === "done";
    return `
      <article class="assignment ${missed ? "missed" : ""} ${done ? "done" : ""}">
        <div class="assignment-main">
          <div class="subject-dot">${escapeHtml((assignment.subject || "?").slice(0, 1).toUpperCase())}</div>
          <div>
            <h3>${escapeHtml(assignment.title)}</h3>
            <p>${escapeHtml(assignment.subject)} · due ${escapeHtml(dateLabel(assignment.dueDate))} · ${escapeHtml(assignment.minutes)} min</p>
            <label class="duration-control">How long? <input data-action="minutes" data-id="${escapeHtml(assignment.id)}" type="number" min="5" max="240" value="${escapeHtml(assignment.minutes)}" aria-label="Minutes needed for ${escapeHtml(assignment.title)}"> <span>minutes</span></label>
            ${missed ? '<span class="missed-note">Missed — AI will move it to another time.</span>' : ""}
          </div>
        </div>
        <div class="assignment-actions">
          <label class="complete-control"><input data-action="complete" data-id="${escapeHtml(assignment.id)}" type="checkbox" aria-label="Mark ${escapeHtml(assignment.title)} complete"> Completed</label>
          <button class="small-button" data-action="edit" data-id="${escapeHtml(assignment.id)}" type="button">Edit</button>
          <button class="small-button delete-button" data-action="delete" data-id="${escapeHtml(assignment.id)}" type="button">Delete</button>
          <button class="small-button" data-action="toggle" data-id="${escapeHtml(assignment.id)}" type="button">${missed ? "Unmark missed" : done ? "Mark open" : "Mark missed"}</button>
        </div>
      </article>`;
  }).join("");
}

function splitStudyTime(value) {
  const separator = value.indexOf(":");
  if (separator === -1) return { day: "Study time", time: value };
  return {
    day: value.slice(0, separator).trim(),
    time: value.slice(separator + 1).trim()
  };
}

function renderSchedule() {
  const slots = planner.availability.split("\n").map((line) => line.trim()).filter(Boolean);
  const tasks = planner.assignments
    .filter((assignment) => assignment.status !== "done")
    .sort((a, b) => {
      if (a.status === "missed" && b.status !== "missed") return -1;
      if (b.status === "missed" && a.status !== "missed") return 1;
      return String(a.dueDate).localeCompare(String(b.dueDate));
    });

  if (!tasks.length) {
    scheduleList.innerHTML = '<div class="schedule-empty">You are all caught up. Add another assignment when you have one.</div>';
    return;
  }
  if (!slots.length) {
    scheduleList.innerHTML = '<div class="schedule-empty">Add available times above to see what to do and when.</div>';
    return;
  }

  scheduleList.innerHTML = tasks.map((assignment, index) => {
    const slot = slots[index];
    const studyTime = slot ? splitStudyTime(slot) : { day: "No time entered", time: "Add a study time above" };
    const missed = assignment.status === "missed";
    return `
      <article class="schedule-item ${missed ? "schedule-missed" : ""}">
        <div class="schedule-time"><strong>${escapeHtml(studyTime.day)}</strong><span>${escapeHtml(studyTime.time)}</span></div>
        <div class="schedule-task"><strong>${escapeHtml(assignment.title)}</strong><span>${escapeHtml(assignment.subject)} · ${escapeHtml(assignment.minutes)} min · due ${escapeHtml(dateLabel(assignment.dueDate))}</span></div>
        ${missed ? '<span class="reschedule-badge">Reschedule</span>' : ""}
      </article>`;
  }).join("");
}

assignmentList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const assignment = planner.assignments.find((item) => item.id === button.dataset.id);
  if (!assignment) return;
  if (button.dataset.action === "edit") {
    editingAssignmentId = assignment.id;
    document.querySelector("#title").value = assignment.title;
    document.querySelector("#subject").value = assignment.subject;
    document.querySelector("#due-date").value = assignment.dueDate;
    document.querySelector("#minutes").value = assignment.minutes;
    assignmentSubmit.textContent = "Save changes";
    cancelEditButton.hidden = false;
    assignmentForm.closest("details").open = true;
    document.querySelector("#title").focus();
    return;
  }
  if (button.dataset.action === "delete") {
    if (!window.confirm(`Delete “${assignment.title}”?`)) return;
    planner.assignments = planner.assignments.filter((item) => item.id !== assignment.id);
    if (editingAssignmentId === assignment.id) resetAssignmentForm();
    save();
    renderAssignments();
    renderSchedule();
    return;
  }
  if (assignment.status === "missed") assignment.status = "open";
  else if (assignment.status === "open") assignment.status = "missed";
  else assignment.status = "open";
  save();
  renderAssignments();
  renderSchedule();
});

assignmentList.addEventListener("change", (event) => {
  const input = event.target.closest("input[data-action=\"minutes\"]");
  if (!input) {
    const completed = event.target.closest("input[data-action=\"complete\"]");
    if (!completed || !completed.checked) return;
    planner.assignments = planner.assignments.filter((item) => item.id !== completed.dataset.id);
    save();
    renderAssignments();
    renderSchedule();
    return;
  }
  const assignment = planner.assignments.find((item) => item.id === input.dataset.id);
  const minutes = Number(input.value);
  if (!assignment || !Number.isFinite(minutes) || minutes < 5 || minutes > 240) {
    input.value = assignment?.minutes || 30;
    return;
  }
  assignment.minutes = minutes;
  save();
  renderAssignments();
  renderSchedule();
});

assignmentForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = document.querySelector("#title").value.trim();
  const subject = document.querySelector("#subject").value.trim();
  const dueDate = document.querySelector("#due-date").value;
  const minutes = Number(document.querySelector("#minutes").value);
  if (!title || !subject || !dueDate || !minutes) return;

  if (editingAssignmentId) {
    const assignment = planner.assignments.find((item) => item.id === editingAssignmentId);
    if (assignment) Object.assign(assignment, { title, subject, dueDate, minutes });
  } else {
    planner.assignments.unshift({
      id: "assignment-" + Date.now(),
      title,
      subject,
      dueDate,
      minutes,
      status: "open"
    });
  }
  save();
  renderAssignments();
  renderSchedule();
  resetAssignmentForm();
});

function resetAssignmentForm() {
  editingAssignmentId = null;
  assignmentForm.reset();
  document.querySelector("#due-date").value = planner.plannerDate;
  document.querySelector("#minutes").value = 30;
  assignmentSubmit.textContent = "Save assignment";
  cancelEditButton.hidden = true;
}

cancelEditButton.addEventListener("click", resetAssignmentForm);

availabilityInput.addEventListener("input", () => {
  save();
  renderSchedule();
});

plannerDateInput.addEventListener("change", save);
plannerTimeInput.addEventListener("change", save);

breakProjectButton.addEventListener("click", () => {
  questionInput.value = "Break my biggest project into smaller steps. Use the due dates, available study times, and minutes I entered. Do not guess missing dates.";
  questionInput.focus();
});

planButton.addEventListener("click", async () => {
  save();
  planButton.disabled = true;
  planButton.innerHTML = "Thinking… <span>⏳</span>";
  aiStatus.textContent = "The planner is checking your assignments and available times.";
  aiOutput.classList.add("waiting");
  aiOutput.textContent = "Thinking…";

  try {
    const response = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: questionInput.value,
        assignments: planner.assignments,
        availability: planner.availability,
        plannerDate: planner.plannerDate,
        plannerTime: planner.plannerTime
      })
    });
    const result = await response.json();
    if (!response.ok) {
      const message = typeof result.error === "string" ? result.error : result.error?.message;
      throw new Error(message || "Planner unavailable");
    }
    aiOutput.classList.remove("waiting");
    aiOutput.textContent = result.answer;
    aiStatus.textContent = "Plan ready.";
  } catch (error) {
    aiOutput.classList.remove("waiting");
    aiOutput.textContent = error.message || "I couldn't reach the AI. Please try again.";
    aiStatus.textContent = "The plan was not created.";
  } finally {
    planButton.disabled = false;
    planButton.innerHTML = "Plan my next steps <span>→</span>";
  }
});

renderAssignments();
renderSchedule();
