const container = document.getElementById('container');
const loginCard = document.getElementById('login-card');
const quizzCard = document.getElementById('quiz-card');
const resultCard = document.getElementById('results-card');
const startBtn = document.getElementById('start-btn');
const nextBtn = document.getElementById('next-btn');
const exitBtn = document.getElementById('exit-btn');
const homeBtn = document.getElementById('home-btn');

let currentQuestionIndex = 0;
let score = 0;
let questions = [];
let counterInterval = null;
let timeLeft = 30;
let hasAnswered = false;


if (quizzCard) quizzCard.style.display = 'none';
if (resultCard) resultCard.style.display = 'none';

async function loadQuestions() {
    try {
        const res = await fetch('../questions.json');

        if (!res.ok) {
            throw new Error('Échec du chargement des questions');
        }

        questions = await res.json();
        return questions;
    } catch (error) {
        console.error(error);
        questions = [];
        return [];
    }
}

function updateCounterDisplay() {
    const counterElement = document.getElementById('counter');
    if (!counterElement) return;
    counterElement.textContent = timeLeft < 10 ? `0${timeLeft}` : timeLeft;
}

function stopCounter() {
    if (counterInterval) {
        clearInterval(counterInterval);
        counterInterval = null;
    }
}

function startCounter() {
    stopCounter();
    timeLeft = 30;
    updateCounterDisplay();

    counterInterval = setInterval(() => {
        timeLeft--;
        updateCounterDisplay();

        if (timeLeft <= 0) {
            stopCounter();
            handleTimeOut();
        }
    }, 1000);
}

function handleTimeOut() {
    if (hasAnswered) return;

    hasAnswered = true;    
    setTimeout(() => {
        goToNextQuestion();
    }, 1000);
}

function displayQuestion(question) {
    const title = document.getElementById('question');
    if (!title || !question) return;

    title.textContent = question.question;
    displayAnswer(question);
    hasAnswered = false;
    startCounter();
    updateQuestionProgress();
}

async function initQuiz() {
    if (!questions.length) {
        await loadQuestions();
    }

    if (!questions.length) return;

    displayQuestion(questions[currentQuestionIndex]);
    
}


function updateQuestionProgress() {
    const currentQuestionElement = document.getElementById('current-question');
    const totalQuestionsElement = document.getElementById('total-questions');

    if (currentQuestionElement) {
        currentQuestionElement.textContent = currentQuestionIndex + 1;
    }

    if (totalQuestionsElement) {
        totalQuestionsElement.textContent = questions.length;
    }
}

function displayAnswer(question) {
    const answerSection = document.getElementById('answers-section');
    if (!answerSection || !question || !Array.isArray(question.options)) return;

    answerSection.innerHTML = '';

    question.options.forEach((option, index) => {
        const label = document.createElement('label');
        label.className =
            'w-full min-h-10 border border-gray-300 flex items-center px-4 py-2 gap-2 cursor-pointer rounded transition';

        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'answer';
        input.value = option;
        input.id = `answer-${index}`;
        input.className = 'cursor-pointer';

        input.addEventListener('change', () => {
            handleAnswerSelection(option, label);
        });

        const text = document.createElement('span');
        text.textContent = option;

        label.appendChild(input);
        label.appendChild(text);

        answerSection.appendChild(label);
    });
}

function handleAnswerSelection(selectedOption) {
    if (hasAnswered) return;

    hasAnswered = true;
    stopCounter();

    const currentQuestion = questions[currentQuestionIndex];
    const labels = document.querySelectorAll('#answers-section label');

    labels.forEach(label => {
        const input = label.querySelector('input');
        input.disabled = true;

        
        if (input.value === currentQuestion.answer) {
            
            label.classList.add('bg-green-500', 'border-green-500');
        }

        
        if (input.value === selectedOption && selectedOption !== currentQuestion.answer) {
            label.classList.remove('border-gray-300');
            label.classList.add('bg-red-700', 'border-red-500');
        }
    });

    if (selectedOption === currentQuestion.answer) {
        score++;
    }
}

function goToNextQuestion() {
    currentQuestionIndex++;

    if (currentQuestionIndex < questions.length) {
        displayQuestion(questions[currentQuestionIndex]);
    } else {
        showResults();
    }
}

function showResults() {
    stopCounter();

    const finalScore = document.getElementById('final-score');
    const resultName = document.getElementById('result-name');
    const resultEmail = document.getElementById('result-email');
    const successImage = document.getElementById('success-image');
    const failImage = document.getElementById('fail-image');

    const user = JSON.parse(localStorage.getItem('user')) || {};
    const total = questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

    // règle de réussite
    const hasPassed = percentage >= 80;

    if (resultName) {
        resultName.textContent = user.nom || 'Participant';
    }

    if (resultEmail) {
        resultEmail.textContent = user.email || '';
    }

    if (finalScore) {
        finalScore.textContent = `${score}/${total}`;
    }

    if (hasPassed) {
        successImage?.classList.remove('hidden');
        failImage?.classList.add('hidden');
    } else {
        successImage?.classList.add('hidden');
        failImage?.classList.remove('hidden');
    }

    if (quizzCard) quizzCard.style.display = 'none';
    if (resultCard) resultCard.style.display = 'flex';
}

function clearFormErrors() {
    const nom = document.getElementById('name');
    const email = document.getElementById('email');
    const nameError = document.getElementById('name-error');
    const emailError = document.getElementById('email-error');

    nom?.classList.remove('border-red-500');
    email?.classList.remove('border-red-500');
    nameError?.classList.add('hidden');
    emailError?.classList.add('hidden');
}

initQuiz();

if (startBtn) {
    startBtn.addEventListener('click', async (e) => {
        if (e?.preventDefault) e.preventDefault();

        const nom = document.getElementById('name');
        const email = document.getElementById('email');
        const nameError = document.getElementById('name-error');
        const emailError = document.getElementById('email-error');

        clearFormErrors();

        const user = {
            nom: nom ? nom.value.trim() : '',
            email: email ? email.value.trim() : ''
        };

        let hasError = false;

        if (!user.nom) {
            nom?.classList.add('border-red-500');
            nameError?.classList.remove('hidden');
            hasError = true;
        }

        if (!user.email) {
            email?.classList.add('border-red-500');
            emailError?.classList.remove('hidden');
            hasError = true;
        }

        if (hasError) return;

        localStorage.setItem('user', JSON.stringify(user));

        score = 0;
        currentQuestionIndex = 0;
        hasAnswered = false;

        await initQuiz();

        if (loginCard) loginCard.style.display = 'none';
        if (quizzCard) quizzCard.style.display = 'flex';
        if (resultCard) resultCard.style.display = 'none';
    });
}

if (nextBtn) {
    nextBtn.addEventListener('click', () => {
        if (!hasAnswered) {
            alert('Veuillez sélectionner une réponse');
            return;
        }

        goToNextQuestion();
    });
}

if (homeBtn) {
    homeBtn.addEventListener('click', () => {
        if (resultCard) resultCard.style.display = 'none';
        if (quizzCard) quizzCard.style.display = 'none';
        if (loginCard) loginCard.style.display = 'flex';

        stopCounter();
    });
}

if (exitBtn) {
    exitBtn.addEventListener('click', () => {
        if (quizzCard) quizzCard.style.display = 'none';
        if (resultCard) resultCard.style.display = 'none';
        if (loginCard) loginCard.style.display = 'flex';

        stopCounter();
    });
}