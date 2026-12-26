const wordList = document.getElementById("wordList");
const searchInput = document.getElementById("searchInput");

const categoryFilter = document.getElementById("categoryFilter");
const tagFilters = document.getElementById("tagFilters");
const languageFilter = document.getElementById("languageFilter");

const totalCount = document.getElementById("totalCount");
const learnedCount = document.getElementById("learnedCount");
const remainingCount = document.getElementById("remainingCount");

let selectedTag = "";
let selectedLetter = "";
let selectedLanguage = "French";

const languages = ["French", "Spanish", "Italian", "German"];

function normalizeWord(entry) {
    if (!entry || typeof entry !== "object") return null;
    const { french, ...rest } = entry;
    const word = String(entry.word || french || "").trim();
    const english = String(entry.english || "").trim();
    if (!word || !english) return null;
    return {
        ...rest,
        word,
        english,
        language: languages.includes(entry.language) ? entry.language : "French",
        tags: Array.isArray(entry.tags) ? entry.tags : []
    };
}

let vocabulary = (JSON.parse(localStorage.getItem("vocabulary")) || [])
    .map(normalizeWord).filter(Boolean);
let editIndex = null;

const quizCategory = document.getElementById("quizCategory");
const quizTag = document.getElementById("quizTag");
const startQuizBtn = document.getElementById("startQuizBtn");

const quizBox = document.getElementById("quizBox");
const quizQuestion = document.getElementById("quizQuestion");
const quizAnswer = document.getElementById("quizAnswer");
const submitAnswerBtn = document.getElementById("submitAnswerBtn");
const quizFeedback = document.getElementById("quizFeedback");
const quizScore = document.getElementById("quizScore");
const concludeQuizBtn = document.getElementById("concludeQuizBtn");


let quizWords = [];
let currentQuestion = null;
let score = 0;
let totalQuestions = 0;

let currentIndex = 0;
let quizResults = [];
let nextQuestionTimer = null;


const confirmModal = document.getElementById("confirmModal");
const confirmMessage = document.getElementById("confirmMessage");
const confirmYes = document.getElementById("confirmYes");
const confirmNo = document.getElementById("confirmNo");

let confirmCallback = null;

const toast = document.getElementById("toast");

const quizProgress = document.getElementById("quizProgress");

const darkModeToggle = document.getElementById("darkModeToggle");

const correctSound = document.getElementById("correctSound");
const wrongSound = document.getElementById("wrongSound");
const completeSound = document.getElementById("complete");

const quizStreak = document.getElementById("quizStreak");

let streak = Number(localStorage.getItem("streak")) || 0;

const vocabSection = document.getElementById("vocabSection");
const quizSection = document.getElementById("quizSection");

const showVocabBtn = document.getElementById("showVocabBtn");
const showQuizBtn = document.getElementById("showQuizBtn");

const navButtons = [
    showVocabBtn,
    showQuizBtn
];

quizAnswer.style.display = "block";
submitAnswerBtn.style.display = "block";
concludeQuizBtn.style.display = "block";

const navIndicator = document.getElementById("navIndicator");


const wordModal = document.getElementById("wordModal");
const modalTitle = document.getElementById("modalTitle");
const modalLanguage = document.getElementById("modalLanguage");
const modalWord = document.getElementById("modalWord");
const modalEnglish = document.getElementById("modalEnglish");
const modalCategory = document.getElementById("modalCategory");
const modalTags = document.getElementById("modalTags");

const openAddModal = document.getElementById("openAddModal");
const closeModalBtn = document.getElementById("closeModalBtn");
const saveWordBtn = document.getElementById("saveWordBtn");

///////////////////////////////////////////////////////

function saveToStorage() {
    localStorage.setItem("vocabulary", JSON.stringify(vocabulary));
}

function renderWords() {

    const search = searchInput.value.toLowerCase();
    const category = categoryFilter.value;

    wordList.innerHTML = "";

    const sortedWords = vocabulary.filter(word => word.language === selectedLanguage).sort((a, b) =>
        a.word.localeCompare(b.word, undefined, { sensitivity: "base" }) * (sortToggle.checked ? 1 : -1)
    );

    const filtered = sortedWords.filter(word => {
            const matchesSearch =
                word.word.toLowerCase().includes(search) ||
                word.english.toLowerCase().includes(search) ||
                word.language.toLowerCase().includes(search) ||
                word.tags?.join(",").toLowerCase().includes(search);

            const matchesCategory = !category || word.category === category;

            const matchesTag = !selectedTag || word.tags?.includes(selectedTag);
            const matchesLetter = !selectedLetter ||
                word.word.charAt(0).toUpperCase() === selectedLetter;

            return matchesSearch && matchesCategory && matchesTag && matchesLetter;
    });

    filtered.forEach(word => {
        const index = vocabulary.indexOf(word);
        const li = document.createElement("li");

        const span = document.createElement("div");
        span.className = "word-info";
        const text = document.createElement("div");
        text.className = "word-text";
        const term = document.createElement("strong");
        term.textContent = word.word;
        const details = document.createElement("em");
        details.className = "category";
        details.textContent = `(${word.language} · ${word.category || "Uncategorized"})`;
        const meaning = document.createElement("span");
        meaning.className = "word-meaning";
        meaning.textContent = word.english;
        text.append(term, meaning);
        span.append(text, details);
        if (word.learned) {
            span.classList.add("learned");
            li.classList.add("learned");
        }

        if (word.tags) {
            word.tags.forEach(tag => {
                const tagEl = document.createElement("span");
                tagEl.classList.add("tag");
                tagEl.textContent = tag;
                span.appendChild(tagEl);
            });
        }

        const actions = document.createElement("div");
        actions.classList.add("actions");

        const learnBtn = document.createElement("button");
        learnBtn.textContent = word.learned ? "Unlearn" : "Learned";
        learnBtn.onclick = () => {
            word.learned = !word.learned;
            saveToStorage();
            renderWords();
            renderTagFilters();
            populateQuizTags();
            updateStats();
        };

        const editBtn = document.createElement("button");
        editBtn.textContent = "Edit";
        editBtn.onclick = () => loadForEdit(index);

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-button";
        deleteBtn.onclick = () => {
            showConfirm(
                `Are you sure you want to delete word '${word.word}'?`,
                () => {
                    vocabulary.splice(index, 1);
                    saveToStorage();
                    renderWords();
                    renderTagFilters();
                    populateQuizTags();
                    updateStats();
                }
            );
        };

        actions.append(learnBtn, editBtn, deleteBtn);
        li.append(span, actions);

        wordList.appendChild(li);

    });

    document.getElementById("wordListLabel").textContent =
        `${filtered.length} ${filtered.length === 1 ? "word" : "words"}`;
    const emptyState = document.getElementById("emptyState");
    emptyState.classList.toggle("hidden", filtered.length > 0);
    const hasWords = languageWords().length > 0;
    document.getElementById("emptyTitle").textContent = hasWords ? "No matching words" : "Your word library is empty";
    document.getElementById("emptyDescription").textContent = hasWords
        ? "Try changing your search or filters."
        : `Add your first ${selectedLanguage} word to start building your vocabulary.`;
    document.getElementById("emptyAddBtn").classList.toggle("hidden", hasWords);

    updateStats();

}

searchInput.oninput = (e) => {
    renderWords();
};
categoryFilter.onchange = renderWords;

function setLanguage(language) {
    if (!languages.includes(language)) return;
    selectedLanguage = language;
    languageFilter.value = language;
    selectedTag = "";
    selectedLetter = "";
    searchInput.value = "";
    categoryFilter.value = "";
    document.querySelectorAll("#alphabetList button").forEach(link => {
        link.className = "alphabet-chip-inactive";
    });
    clearTimeout(nextQuestionTimer);
    resetQuiz(true);
    renderWords();
    renderTagFilters();
    populateQuizTags();
}

languageFilter.value = selectedLanguage;
languageFilter.onchange = () => setLanguage(languageFilter.value);

function languageWords() {
    return vocabulary.filter(word => word.language === selectedLanguage);
}

function renderTagFilters() {
    tagFilters.innerHTML = "";

    const allTags = [...new Set(languageWords().flatMap(w => w.tags))];

    allTags.forEach(tag => {
        if (!tag) return;
        const chip = document.createElement("button");
        chip.type = "button";
        chip.textContent = tag;
        chip.classList.add("filter-chip");
        chip.setAttribute("aria-pressed", String(tag === selectedTag));

        if (tag === selectedTag) chip.classList.add("active");

        chip.onclick = () => {
            selectedTag = selectedTag === tag ? "" : tag;
            renderTagFilters();
            renderWords();
        };

        tagFilters.appendChild(chip);
    });
}

function updateStats() {
    const total = languageWords().length;
    const learned = languageWords().filter(w => w.learned).length;

    totalCount.textContent = total;
    learnedCount.textContent = learned;
    remainingCount.textContent = total - learned;
    const percent = total ? Math.round(learned / total * 100) : 0;
    document.getElementById("progressPercent").textContent = `${percent}%`;
    document.getElementById("learningProgress").style.width = `${percent}%`;
}

function populateQuizTags() {
    quizTag.innerHTML = `<option value="">All Tags</option>`;
    quizTag.value = "";

    const allTags = [...new Set(languageWords().flatMap(w => w.tags))];

    allTags.forEach(tag => {
        const option = document.createElement("option");
        option.value = tag;
        option.textContent = tag;
        quizTag.appendChild(option);
    });
}

function startQuiz() {
    clearTimeout(nextQuestionTimer);

    const selectedCategory = quizCategory.value;
    const selectedTag = quizTag.value;

    quizWords = languageWords().filter(word => {
        const matchCategory = !selectedCategory || word.category === selectedCategory;
        const matchTag = !selectedTag || word.tags.includes(selectedTag);
        return matchCategory && matchTag;
    });

    if (quizWords.length === 0) {
        alert("No words match selected filters");
        return;
    }

    shuffle(quizWords);

    currentIndex = 0;
    score = 0;
    quizResults = [];

    quizBox.classList.remove("hidden");
    quizAnswer.style.display = "block";
    submitAnswerBtn.style.display = "block";
    concludeQuizBtn.style.display = "block";

    showQuestion();
};

startQuizBtn.onclick = startQuiz;

function nextQuestion() {
    quizFeedback.textContent = "";
    quizAnswer.value = "";

    const randomIndex = Math.floor(Math.random() * quizWords.length);
    currentQuestion = quizWords[randomIndex];

    quizQuestion.textContent = `Translate from ${currentQuestion.language}: ${currentQuestion.word}`;
    quizScore.textContent = `Score: ${score} / ${totalQuestions}`;
}

submitAnswerBtn.onclick = () => {
    const word = quizWords[currentIndex];
    const userAnswer = quizAnswer.value.trim();
    const correctAnswer = word.english;

    const isCorrect =
        userAnswer.toLowerCase() === correctAnswer.toLowerCase();

    if (isCorrect) {
        streak++;
        score++;
        quizFeedback.textContent = "✅ Correct!";
        quizFeedback.className = "correct";
        showToast("Correct answer!", "success");
        playSound(true);
    } else {
        streak = 0;
        quizFeedback.textContent = `❌ Wrong! → ${correctAnswer}`;
        quizFeedback.className = "wrong";
        showToast("Wrong answer!", "error");
        playSound(false);
    }

    saveStreak();
    updateStreakUI();

    quizResults.push({
        word: word.word,
        language: word.language,
        correctAnswer,
        userAnswer,
        isCorrect
    });

    currentIndex++;

    nextQuestionTimer = setTimeout(showQuestion, 800);
};

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function showQuestion() {
    quizFeedback.textContent = "";
    quizAnswer.value = "";

    if (currentIndex >= quizWords.length) {
        finishQuiz();
        return;
    }

    const word = quizWords[currentIndex];

    quizQuestion.textContent =
        `(${currentIndex + 1}/${quizWords.length}) Translate from ${word.language}: ${word.word}`;

    quizScore.textContent = `Score: ${score}`;

    updateProgress();
}

function finishQuiz(concludedEarly = false) {

    playCompleteSound();

    const attempted = quizResults.length;
    const wrongAnswers = quizResults.filter(r => !r.isCorrect);

    quizQuestion.textContent =
        concludedEarly ? "🛑 Quiz Concluded" : "🎉 Quiz Completed!";

    quizAnswer.style.display = "none";
    submitAnswerBtn.style.display = "none";
    concludeQuizBtn.style.display = "none";

    quizFeedback.className = "";
    quizFeedback.innerHTML = `
        <strong>Results</strong><br/><br/>
        Total Questions: ${quizWords.length} <br/>
        Attempted: ${attempted} <br/>
        Correct: ${score} <br/>
        Accuracy: ${attempted ? Math.round((score / attempted) * 100) : 0}% 
        <br/><br/>

        ${wrongAnswers.length ?
            `<button id="reviewWrongBtn">Review Wrong Answers</button>` :
            `<em>Perfect Score! 🎉</em>`}
        
        <br/><br/>
        <button id="restartQuizBtn">Restart Quiz</button>`;

    document
        .getElementById("restartQuizBtn")
        .onclick = () => resetQuiz();

    if (wrongAnswers.length) {
        document
            .getElementById("reviewWrongBtn")
            .onclick = reviewWrongAnswers;
    }
}

function reviewWrongAnswers() {
    const wrongAnswers = quizResults.filter(r => !r.isCorrect);

    quizQuestion.textContent = "📉 Wrong Answers Review";
    quizFeedback.className = "";

    quizFeedback.innerHTML = wrongAnswers
        .map(r => `
            <div class="review-item">
                <strong>${r.word}</strong> (${r.language})<br/>
                Your Answer: <span class="wrong">${r.userAnswer || "(blank)"}</span><br/>
                Correct Answer: <span class="correct">${r.correctAnswer}</span>
            </div>
            <hr/>`)
        .join("");

    quizScore.textContent = "";
}

function resetQuiz(preserveStreak = false) {
    clearTimeout(nextQuestionTimer);

    quizBox.classList.add("hidden");

    quizAnswer.style.display = "block";
    submitAnswerBtn.style.display = "block";
    concludeQuizBtn.style.display = "block";

    quizAnswer.value = "";
    quizFeedback.textContent = "";
    quizScore.textContent = "";

    if (!preserveStreak) {
        streak = 0;
        saveStreak();
    }
    updateStreakUI();

}

concludeQuizBtn.onclick = () => {
    showConfirm(
        "Are you sure you want to conclude the quiz?",
        () => finishQuiz(true)
    );
};

function showConfirm(message, onYes) {
    confirmMessage.textContent = message;
    confirmModal.classList.remove("hidden");

    confirmCallback = onYes;
}

confirmNo.onclick = () => {
    confirmModal.classList.add("hidden");
    confirmCallback = null;
};

confirmYes.onclick = () => {
    confirmModal.classList.add("hidden");

    if (confirmCallback) {
        confirmCallback();
    }

    confirmCallback = null;
};

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        confirmModal.classList.add("hidden");
    }
});

function showToast(message, type = "info") {
    toast.textContent = message;
    toast.className = `toast show ${type}`;

    setTimeout(() => {
        toast.className = "toast hidden";
    }, 2000);
}

function updateProgress() {
    const percent = ((currentIndex) / quizWords.length) * 100;
    quizProgress.style.width = `${percent}%`;
}

const darkToggle = document.getElementById("darkModeToggle");
const sortToggle = document.getElementById("sortToggle");
const sortToggleLabel = document.getElementById("sortToggleLabel");

darkToggle.checked = localStorage.getItem("darkMode") === "true";

darkToggle.onchange = () => {
    document.body.classList.toggle("dark", darkToggle.checked);
    localStorage.setItem("darkMode", darkToggle.checked);
};

sortToggle.onchange = () => {
    document.body.classList.toggle("sort", sortToggle.checked);
    sortToggleLabel.textContent = sortToggle.checked ? "Sort A→Z" : "Sort Z→A";
    renderWords();
};

if (darkToggle.checked) {
    document.body.classList.add("dark");
}

function playSound(isCorrect) {
    if (isCorrect) {
        correctSound.currentTime = 0;
        correctSound.play();
    } else {
        wrongSound.currentTime = 0;
        wrongSound.play();
    }
}

function playCompleteSound() {
    completeSound.currentTime = 0;
    completeSound.play();
}

function saveStreak() {
    localStorage.setItem("streak", streak);
}

function updateStreakUI() {
    quizStreak.textContent = `🔥 Streak: ${streak}`;
}

function showSection(section, button) {
    [vocabSection, quizSection]
        .forEach(sec => sec.classList.add("hidden"));

    setTimeout(() => {
        section.classList.remove("hidden");
    }, 50); // tiny delay = smoother animation

    setActiveButton(button);
}

showVocabBtn.onclick = () => location.hash = "#vocab";
showQuizBtn.onclick = () => location.hash = "#quiz";

setActiveButton(showVocabBtn);

function moveIndicator(index) {
    navIndicator.style.transform = `translateX(${index * 100}%)`;
}

function setActiveButton(activeBtn) {
    navButtons.forEach(btn => {
        btn.classList.remove("active");
        btn.removeAttribute("aria-current");
    });
    activeBtn.classList.add("active");
    activeBtn.setAttribute("aria-current", "page");

    const index = navButtons.indexOf(activeBtn);
    moveIndicator(index);
}

function router() {
    const hash = window.location.hash || "#vocab";

    if (hash === "#quiz") showSection(quizSection, showQuizBtn);
    else showSection(vocabSection, showVocabBtn);
}

window.addEventListener("hashchange", router);
window.addEventListener("load", router);

// Swipe
let touchStartX = 0;
let touchEndX = 0;

document.addEventListener("touchstart", e => {
    touchStartX = e.changedTouches[0].screenX;
});

document.addEventListener("touchend", e => {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
});

function handleSwipe() {
    const diff = touchEndX - touchStartX;

    if (Math.abs(diff) < 50) return;

    const currentIndex = navButtons.findIndex(btn =>
        btn.classList.contains("active")
    );

    if (diff < 0 && currentIndex < navButtons.length - 1) {
        navButtons[currentIndex + 1].click();
    }

    if (diff > 0 && currentIndex > 0) {
        navButtons[currentIndex - 1].click();
    }
}

document.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", function (e) {
        const ripple = document.createElement("span");
        ripple.className = "ripple";

        ripple.style.left = `${e.offsetX}px`;
        ripple.style.top = `${e.offsetY}px`;

        this.appendChild(ripple);

        setTimeout(() => ripple.remove(), 500);
    });
});

openAddModal.onclick = () => {
    editIndex = null;
    modalTitle.textContent = "Add Word";

    modalLanguage.value = selectedLanguage;
    modalWord.value = "";
    modalWord.placeholder = `${selectedLanguage} word`;
    modalEnglish.value = "";
    modalCategory.value = "";
    modalTags.value = "";

    wordModal.classList.remove("hidden");
};

document.getElementById("emptyAddBtn").onclick = () => openAddModal.click();

modalLanguage.onchange = () => {
    modalWord.placeholder = `${modalLanguage.value} word`;
};

closeModalBtn.onclick = () => {
    editIndex = null;
    wordModal.classList.add("hidden");
};

saveWordBtn.onclick = () => {

    const word = modalWord.value.trim();
    const language = modalLanguage.value;
    const english = modalEnglish.value.trim();
    const category = modalCategory.value;
    const tags = modalTags.value.split(",").map(t => t.trim()).filter(Boolean);

    if (!word || !english) {
        alert("Enter a word in the selected language and its English meaning.");
        return;
    }

    const wordData = {
        word,
        language,
        english,
        learned: false,
        category,
        tags
    };

    if (editIndex !== null) {
        vocabulary[editIndex] = {
            ...vocabulary[editIndex],
            word,
            language,
            english,
            category,
            tags
        };
        editIndex = null;
        showToast("Word Updated", "success");
    } else {
        vocabulary.push(wordData);
        showToast("Word Added", "success");
    }

    modalWord.value = "";
    modalEnglish.value = "";
    modalCategory.value = "";
    modalTags.value = "";

    saveToStorage();
    if (language !== selectedLanguage) setLanguage(language);
    renderTagFilters();
    populateQuizTags();
    updateStats();
    renderWords();

    wordModal.classList.add("hidden");

};

function loadForEdit(index) {

    modalTitle.textContent = "Edit Word";

    const word = vocabulary[index];
    modalLanguage.value = word.language;
    modalWord.placeholder = `${word.language} word`;
    modalWord.value = word.word;
    modalEnglish.value = word.english;
    modalCategory.value = word.category || "";
    modalTags.value = (word.tags || []).join(", ");

    wordModal.classList.remove("hidden");

    editIndex = index;
}

function triggerExport() {
    const dataStr = JSON.stringify(vocabulary, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vocabulary.json";
    a.click();

    URL.revokeObjectURL(url);
}

function triggerImport() {
    document.getElementById("importFile").click();
}

document.getElementById("importFile").addEventListener("change", handleImport);

function handleImport(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = function (e) {
        try {
            const importedWords = JSON.parse(e.target.result);

            if (!Array.isArray(importedWords)) {
                alert("Invalid vocabulary format.");
                return;
            }

            mergeVocabulary(importedWords);
        } catch (err) {
            alert("Failed to read file. Invalid JSON.");
        }
    };

    reader.readAsText(file);
}

function mergeVocabulary(importedWords) {
    const normalized = importedWords.map(normalizeWord);
    if (normalized.some(word => !word)) {
        alert("Invalid vocabulary format. Each word needs a word and an English meaning.");
        return;
    }
    normalized.forEach(word => {
        const exists = vocabulary.some(w =>
            w.language === word.language &&
            w.word.toLowerCase() === word.word.toLowerCase() &&
            w.english.toLowerCase() === word.english.toLowerCase()
        );
        if (!exists) vocabulary.push(word);
    });

    saveToStorage();
    renderWords();
    renderTagFilters();
    populateQuizTags();
    alert("Vocabulary imported successfully!");
}

function renderAlphabetList() {

    const alphabetList = document.getElementById("alphabetList");

    const alphabets = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

    alphabets.forEach(alphabet => {
        const alphaLink = document.createElement("button");
        alphaLink.type = "button";
        alphaLink.onclick = () => filterByAlphabet(alphaLink, alphabet);
        alphaLink.textContent = alphabet;
        alphaLink.className = "alphabet-chip-inactive";
        alphabetList.appendChild(alphaLink);
    });
}

function filterByAlphabet(alphaLink, letter) {


    if (alphaLink.classList.contains("alphabet-chip-active")) {
        alphaLink.classList.remove("alphabet-chip-active");
        alphaLink.classList.add("alphabet-chip-inactive");
        selectedLetter = "";
    }
    else {

        document.querySelectorAll("#alphabetList button").forEach(link => {
            link.classList.remove("alphabet-chip-active");
            link.classList.add("alphabet-chip-inactive");
        });

        alphaLink.classList.remove("alphabet-chip-inactive");
        alphaLink.classList.add("alphabet-chip-active");
        selectedLetter = letter;
    }

    renderWords();
}
////////////////////////////////////////////////////

//searchInput.oninput = renderWords;
//categoryFilter.onchange = renderWords;

// Initial render
renderWords();
renderTagFilters();
populateQuizTags();
updateStats();
renderAlphabetList();
