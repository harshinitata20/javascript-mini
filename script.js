let habits = [];
const STORAGE_KEY = 'habitTrackerStreaks';

const habitInput = document.getElementById('habit-input');
const addHabitBtn = document.getElementById('add-habit-btn');
const habitsList = document.getElementById('habits-list');
const emptyState = document.getElementById('empty-state');
const currentDateEl = document.getElementById('current-date');
const themeToggleBtn = document.getElementById('theme-toggle');
const progressBar = document.getElementById('progress-bar');
const scorePercentage = document.getElementById('score-percentage');
const completedCountEl = document.getElementById('completed-count');
const totalCountEl = document.getElementById('total-count');

function init() {
    loadHabits();
    updateDateDisplay();
    checkStreaksAndUpdate();
    renderHabits();
    updateProductivity();
    initTheme();

    addHabitBtn.addEventListener('click', handleAddHabit);
    habitInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleAddHabit();
    });
    themeToggleBtn.addEventListener('click', toggleTheme);
}

function loadHabits() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
        habits = JSON.parse(data);
    } else {
        habits = [];
    }
}

function saveHabits() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

function getTodayString() {
    const date = new Date();
    const tzOffset = date.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(date - tzOffset)).toISOString().slice(0, -1);
    return localISOTime.split('T')[0];
}

function getYesterdayString() {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    const tzOffset = date.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(date - tzOffset)).toISOString().slice(0, -1);
    return localISOTime.split('T')[0];
}

function updateDateDisplay() {
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    currentDateEl.textContent = new Date().toLocaleDateString('en-US', options);
}

function checkStreaksAndUpdate() {
    const today = getTodayString();
    const yesterday = getYesterdayString();
    let updated = false;

    habits.forEach(habit => {
        if (habit.lastCompletedDate && habit.lastCompletedDate !== today && habit.lastCompletedDate !== yesterday) {
            if (!habit.isFrozen) {
                habit.currentStreak = 0;
                updated = true;
            }
        }
    });

    if (updated) saveHabits();
}

function handleAddHabit() {
    const name = habitInput.value.trim();
    if (!name) return;

    const newHabit = {
        id: Date.now().toString(),
        name: name,
        currentStreak: 0,
        lastCompletedDate: null,
        creationDate: getTodayString()
    };

    habits.unshift(newHabit);
    saveHabits();
    
    habitInput.value = '';
    renderHabits();
    updateProductivity();
}

function deleteHabit(id) {
    habits = habits.filter(h => h.id !== id);
    saveHabits();
    renderHabits();
    updateProductivity();
}

function markCompleted(id) {
    const today = getTodayString();
    const yesterday = getYesterdayString();
    
    const habitIndex = habits.findIndex(h => h.id === id);
    if (habitIndex === -1) return;
    
    const habit = habits[habitIndex];
    
    if (habit.lastCompletedDate === today) {
        return;
    }
    
    if (habit.lastCompletedDate === yesterday) {
        habit.currentStreak += 1;
    } else {
        habit.currentStreak = 1;
    }
    
    habit.lastCompletedDate = today;
    saveHabits();
    
    renderHabits();
    updateProductivity();
    triggerConfetti();
}

function updateProductivity() {
    const today = getTodayString();
    const total = habits.length;
    let completed = 0;

    habits.forEach(habit => {
        if (habit.lastCompletedDate === today) {
            completed++;
        }
    });

    const score = total === 0 ? 0 : Math.round((completed / total) * 100);

    progressBar.style.width = `${score}%`;
    scorePercentage.textContent = `${score}%`;
    completedCountEl.textContent = completed;
    totalCountEl.textContent = total;
}

function renderHabits() {
    habitsList.innerHTML = '';
    const today = getTodayString();

    if (habits.length === 0) {
        emptyState.classList.add('visible');
    } else {
        emptyState.classList.remove('visible');
        
        habits.forEach(habit => {
            const isCompletedToday = habit.lastCompletedDate === today;
            
            const card = document.createElement('div');
            card.className = `habit-card ${isCompletedToday ? 'completed' : ''}`;
            
            const checkIcon = `
                <svg viewBox="0 0 24 24">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            `;
            const trashIcon = `
                <svg viewBox="0 0 24 24">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    <line x1="10" y1="11" x2="10" y2="17"></line>
                    <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
            `;

            card.innerHTML = `
                <div class="habit-info">
                    <span class="habit-name">${escapeHTML(habit.name)}</span>
                    <div class="streak-badge" id="streak-${habit.id}">
                        🔥 ${habit.currentStreak} Day Streak
                    </div>
                </div>
                <div class="habit-actions">
                    <button class="done-btn ${isCompletedToday ? 'completed-mark' : ''}" 
                            title="${isCompletedToday ? 'Completed Today' : 'Mark as Done'}"
                            ${isCompletedToday ? 'disabled' : ''}
                            onclick="markCompleted('${habit.id}')">
                        ${checkIcon}
                    </button>
                    <button class="delete-btn" onclick="deleteHabit('${habit.id}')" title="Delete Habit">
                        ${trashIcon}
                    </button>
                </div>
            `;
            
            habitsList.appendChild(card);
        });
    }
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

function initTheme() {
    const savedTheme = localStorage.getItem('habitTrackerTheme');
    if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        themeToggleBtn.textContent = '☀️';
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
        themeToggleBtn.textContent = '🌙';
    }
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    if (currentTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'light');
        localStorage.setItem('habitTrackerTheme', 'light');
        themeToggleBtn.textContent = '🌙';
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('habitTrackerTheme', 'dark');
        themeToggleBtn.textContent = '☀️';
    }
}

function triggerConfetti() {
    if (typeof confetti === 'function') {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#4318FF', '#05CD99', '#f59e0b', '#ef4444']
        });
    }
}

window.deleteHabit = deleteHabit;
window.markCompleted = markCompleted;

document.addEventListener('DOMContentLoaded', init);
