// script.js

document.addEventListener("DOMContentLoaded", () => {
    const screen = document.getElementById("screen");
    const resultPreview = document.getElementById("result-preview");
    const buttons = document.querySelectorAll(".btn");
    const themeToggle = document.getElementById("theme-toggle");
    const historyList = document.getElementById("history-list");
    const clearHistoryBtn = document.getElementById("clear-history");
    const degBtn = document.getElementById("deg-btn");
    const radBtn = document.getElementById("rad-btn");
    const memButtons = document.querySelectorAll(".mem-btn");

    let history = JSON.parse(localStorage.getItem("calcHistory")) || [];
    let isDegreeMode = true;
    let memoryValue = 0;
    let chartInstance = null;

    const plotBtn = document.getElementById("plot-btn");
    const navButtons = document.querySelectorAll(".menu-btn");

    updateHistoryUI();
    
    // Initialize Lucide Icons
    lucide.createIcons();

    // History Logic
    clearHistoryBtn.addEventListener("click", () => {
        history = [];
        localStorage.removeItem("calcHistory");
        updateHistoryUI();
    });

    // Angle mode toggle
    const updateAngleMode = (degree) => {
        isDegreeMode = degree;
        degBtn.classList.toggle("active", degree);
        radBtn.classList.toggle("active", !degree);
    };

    degBtn.addEventListener("click", () => updateAngleMode(true));
    radBtn.addEventListener("click", () => updateAngleMode(false));

    // Theme Toggle
    themeToggle.addEventListener("click", () => {
        document.body.classList.toggle("light-theme");
        const isLight = document.body.classList.contains("light-theme");
        
        // Update icon dynamically
        themeToggle.innerHTML = isLight ? '<i data-lucide="sun"></i>' : '<i data-lucide="moon"></i>';
        lucide.createIcons();
    });

    // Navigation button state
    navButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            navButtons.forEach(item => item.classList.remove("active"));
            btn.classList.add("active");
        });
    });

    // Memory Functions Logic
    memButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const action = btn.getAttribute("data-value");
            const currentVal = parseFloat(screen.value) || 0;
            
            switch(action) {
                case "MC": memoryValue = 0; break;
                case "MR": screen.value += memoryValue; break;
                case "M+": memoryValue += currentVal; break;
                case "M-": memoryValue -= currentVal; break;
                case "MS": memoryValue = currentVal; break;
            }
            btn.classList.add("shake");
            setTimeout(() => btn.classList.remove("shake"), 300);
        });
    });

    if (plotBtn) {
        plotBtn.addEventListener("click", plotGraph);
    }

    // Handle Button Clicks
    buttons.forEach(button => {
        button.addEventListener("click", () => {
            const value = button.getAttribute("data-value");
            handleInput(value);
        });
    });

    // Handle Keyboard Input
    document.addEventListener("keydown", (event) => {
        const key = event.key;
        
        // Direct Mappings
        const directKeys = ["+", "-", "*", "/", ".", "%", "^", "(", ")", "!", "x"];
        
        // Creative Scientific Mappings
        const scientificMap = {
            's': 'sin(',
            'c': 'cos(',
            't': 'tan(',
            'l': 'log(',
            'n': 'ln(',
            'r': '√(',
            'p': 'π',
            'e': 'e',
            'q': '∛('
        };

        if ((key >= "0" && key <= "9") || directKeys.includes(key)) {
            handleInput(key);
            triggerButtonPulse(key);
        } else if (scientificMap[key.toLowerCase()]) {
            const val = scientificMap[key.toLowerCase()];
            handleInput(val);
            triggerButtonPulse(val);
        } else if (key === "Enter" || key === "=") {
            handleInput("=");
            triggerButtonPulse("=");
        } else if (key === "Backspace") {
            handleInput("DEL");
            triggerButtonPulse("DEL");
        } else if (key === "Escape" || key === "Delete") {
            handleInput("AC");
            triggerButtonPulse("AC");
        }
    });

    function triggerButtonPulse(value) {
        const btn = Array.from(buttons).find(b => b.getAttribute('data-value') === value);
        if (btn) {
            btn.classList.add('btn-active-pulse');
            setTimeout(() => btn.classList.remove('btn-active-pulse'), 150);
        }
    }

    function handleInput(value) {
        switch (value) {
            case "AC":
                clearScreen();
                break;
            case "DEL":
                deleteLast();
                break;
            case "=":
                calculate();
                break;
            default:
                appendValue(value);
                break;
        }
    }

    function isValidAppend(char) {
        const lastChar = screen.value.slice(-1);
        const operators = "+-*/%^!x";

        // Prevent starting with most operators
        if (screen.value === "" && "+*/%^)!x".includes(char)) {
            // Allow x and - at start
            if (char !== 'x' && char !== '-') return false;
        }

        // Prevent consecutive operators (except for negative sign)
        if (operators.includes(lastChar) && operators.includes(char) && char !== '-' && char !== '(') return false;

        // Decimal validation: check current number block
        if (char === ".") {
            const parts = screen.value.split(/[+\-*/%^()]/);
            const lastPart = parts[parts.length - 1];
            if (lastPart.includes(".")) return false;
        }

        return true;
    }

    function appendValue(value) {
        if (screen.value === "Error" || screen.value === "Infinity") screen.value = "";
        
        if (!isValidAppend(value)) {
            // Trigger shake animation
            screen.classList.add("shake");
            setTimeout(() => screen.classList.remove("shake"), 300);
            return;
        }
        
        // Auto-fix: replace initial 0 with number unless it's a decimal
        if (screen.value === "0" && !isNaN(value)) {
            screen.value = value;
            return;
        }

        screen.value += value;
        updateRealTimePreview();
    }

    function updateRealTimePreview() {
        const expression = screen.value.trim();
        if (expression === "") {
            resultPreview.textContent = "";
            return;
        }
        try {
            const result = safeEvaluate(expression);
            if (result !== "Error") {
                resultPreview.textContent = result;
            }
        } catch (e) {
            // Silently wait for valid syntax
        }
    }

    function clearScreen() {
        screen.value = "";
        resultPreview.textContent = "";
    }

    function deleteLast() {
        screen.value = screen.value.slice(0, -1);
    }

    function calculate() {
        try {
            const expression = screen.value;
            const result = resultPreview.textContent;
            
            if (result !== "" && result !== "Error") {
                addToHistory(`${expression} = ${result}`);
                screen.value = result;
                resultPreview.textContent = "";
            }
        } catch (error) {
            screen.value = "Error";
        }
    }

    function addToHistory(entry) {
        history.unshift(entry);
        if (history.length > 5) history.pop();
        localStorage.setItem("calcHistory", JSON.stringify(history));
        updateHistoryUI();
    }

    function updateHistoryUI() {
        historyList.innerHTML = history.length === 0 
            ? '<li class="empty-msg">No history yet</li>' 
            : history.map(item => `<li class="history-item" title="Click to copy result">${item}</li>`).join("");

        // Add Click to Copy functionality
        document.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => {
                const result = item.textContent.split('=')[1]?.trim();
                if (result) screen.value = result;
            });
        });
    }

    function plotGraph() {
        const expression = screen.value.trim();
        if (!expression.includes('x')) {
            alert("Function must contain 'x' to plot.");
            return;
        }

        const labels = [];
        const points = [];

        // Calculate values for range -10 to 10
        for (let x = -10; x <= 10; x += 0.5) {
            labels.push(x);
            // Replace 'x' with current value in parentheses to handle negatives
            const substituted = expression.replace(/x/g, `(${x})`);
            const result = safeEvaluate(substituted);
            points.push(result === "Error" ? null : result);
        }

        renderChart(labels, points, expression);
    }

    function renderChart(labels, data, title) {
        const ctx = document.getElementById('graphCanvas').getContext('2d');
        if (chartInstance) chartInstance.destroy();

        chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: `f(x) = ${title}`,
                    data: data,
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    borderWidth: 2,
                    pointRadius: 2,
                    tension: 0.3,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                scales: {
                    x: { grid: { color: 'rgba(0,0,0,0.05)' }, title: { display: true, text: 'x' } },
                    y: { grid: { color: 'rgba(0,0,0,0.05)' }, title: { display: true, text: 'f(x)' } }
                },
                plugins: {
                    legend: {
                        display: true,
                        labels: { font: { family: 'Inter' } }
                    }
                }
            }
        });
    }

    function factorial(n) {
        if (n < 0) return NaN;
        if (n === 0 || n === 1) return 1;
        let res = 1;
        for (let i = 2; i <= n; i++) res *= i;
        return res;
    }

    function safeEvaluate(str) {
        // Professional Parser: Handle Implicit Multiplication
        // 1. Transform 2π to 2*π, 3(4) to 3*(4)
        let expression = str.replace(/(\d|π|e)(?=(?:x|π|e|\(|√|∛|sin|cos|tan|log|ln))/g, '$1*')
                            .replace(/\)(?=(?:\d|x|π|e|sin|cos|tan|log|ln|√|∛))/g, ')*');

        expression = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/π/g, Math.PI).replace(/e/g, Math.E);

        // Handle Scientific Functions: sin, cos, tan, log, ln
        const functions = ['sin', 'cos', 'tan', 'log', 'ln', '√', '∛'];
        functions.forEach(fn => {
            while (expression.includes(fn + '(')) {
                expression = expression.replace(new RegExp(`${fn === '√' || fn === '∛' ? '\\' + fn : fn}\\(([^()]+)\\)`, 'g'), (match, inner) => {
                    const val = runFlatEvaluation(inner);
                    if (fn === 'sin') return Math.sin(isDegreeMode ? val * (Math.PI / 180) : val);
                    if (fn === 'cos') return Math.cos(isDegreeMode ? val * (Math.PI / 180) : val);
                    if (fn === 'tan') return Math.tan(isDegreeMode ? val * (Math.PI / 180) : val);
                    if (fn === 'log') return Math.log10(val);
                    if (fn === 'ln') return Math.log(val);
                    if (fn === '√') return Math.sqrt(val);
                    if (fn === '∛') return Math.cbrt(val);
                    return val;
                });
            }
        });

        while (expression.includes('(')) {
            expression = expression.replace(/\(([^()]+)\)/g, (match, innerExpr) => {
                const res = runFlatEvaluation(innerExpr);
                return res < 0 ? `(${res})` : res; // Wrap negative results in marker
            });
            if (expression.includes("Error")) return "Error";
        }

        return runFlatEvaluation(expression);
    }

    function runFlatEvaluation(str) {
        // Professional Tokenizer: Handles decimals, operators, and unary minus
        const tokens = [];
        let numberBuffer = "";
        for (let i = 0; i < str.length; i++) {
            const char = str[i];
            // Identify unary minus: at start or after an operator
            if (char === '-' && (i === 0 || "+*/%^√(".includes(str[i-1]))) {
                numberBuffer += char;
            } else if (/\d|\./.test(char)) {
                numberBuffer += char;
            } else {
                if (numberBuffer) tokens.push(numberBuffer);
                tokens.push(char);
                numberBuffer = "";
            }
        }
        if (numberBuffer) tokens.push(numberBuffer);

        // Pass 0: Handle Factorials (!)
        let p0 = [];
        for (let i = 0; i < tokens.length; i++) {
            if (tokens[i] === '!') {
                let prev = parseFloat(p0.pop());
                p0.push(factorial(prev));
            } else {
                p0.push(tokens[i]);
            }
        }

        const tokensFinal = p0;

        // Pass 2: Handle Exponents (^)
        let p2 = [];
        for (let i = 0; i < tokensFinal.length; i++) {
            if (tokensFinal[i] === '^') {
                let prev = parseFloat(p2.pop());
                let next = parseFloat(tokensFinal[++i]);
                p2.push(Math.pow(prev, next));
            } else {
                p2.push(tokensFinal[i]);
            }
        }

        // Pass 3: Multiplication, Division, and Percentage
        let queue = [];
        for (let i = 0; i < p2.length; i++) {
            let token = p2[i];
            if (token === '*' || token === '/' || token === '%') {
                let prev = parseFloat(queue.pop());
                let next = parseFloat(p2[++i]);
                if (token === '*') queue.push(prev * next);
                if (token === '/') queue.push(prev / next);
                if (token === '%') queue.push(prev % next);
            } else {
                queue.push(token);
            }
        }

        // Pass 4: Addition and Subtraction
        let result = parseFloat(queue[0]);
        for (let i = 1; i < queue.length; i += 2) {
            let operator = queue[i];
            let nextVal = parseFloat(queue[i + 1]);
            if (operator === '+') result += nextVal;
            if (operator === '-') result -= nextVal;
        }
        return isNaN(result) ? "Error" : result;
    }
});