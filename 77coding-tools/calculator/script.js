
/* ========================================
   77cod_ing Smart Calculator
   JavaScript Engine
======================================== */

const expressionDisplay = document.getElementById("expression");
const resultDisplay = document.getElementById("result");

const scientificKeys = document.getElementById("scientificKeys");
const historyPanel = document.getElementById("historyPanel");
const historyList = document.getElementById("historyList");

const themeToggle = document.getElementById("themeToggle");
const historyToggle = document.getElementById("historyToggle");

let expression = "";
let justCalculated = false;
let currentMode = "basic";
let history = [];

const operators = ["+", "-", "*", "/", "^"];

// ========================================
// DISPLAY
// ========================================

function updateDisplay() {
    expressionDisplay.textContent = expression
        .replace(/\*/g, "×")
        .replace(/\//g, "÷")
        .replace(/-/g, "−")
        .replace(/\^/g, "^");

    resultDisplay.textContent = expression || "0";
}

function showResult(value) {
    if (!Number.isFinite(value)) {
        resultDisplay.textContent = "Error";
        return;
    }

    resultDisplay.textContent = formatNumber(value);
}

function formatNumber(value) {
    if (Object.is(value, -0)) value = 0;

    if (Math.abs(value) >= 1e12 || (Math.abs(value) > 0 && Math.abs(value) < 1e-9)) {
        return value.toExponential(6);
    }

    return Number(value.toPrecision(12)).toString();
}

// ========================================
// INPUT
// ========================================

function appendValue(value) {
    if (justCalculated) {
        if (/[0-9.]/.test(value)) {
            expression = "";
        }

        justCalculated = false;
    }

    if (value === ".") {
        const currentNumber = expression.split(/[+\-*/^()]/).pop();

        if (currentNumber.includes(".")) return;

        if (!currentNumber) {
            expression += "0";
        }
    }

    if (operators.includes(value)) {
        if (!expression && value !== "-") return;

        const last = expression.slice(-1);

        if (operators.includes(last)) {
            if (value === "-" && last !== "-") {
                expression += value;
            } else {
                expression = expression.slice(0, -1) + value;
            }
        } else {
            expression += value;
        }
    } else {
        expression += value;
    }

    updateDisplay();
}

function clearCalculator() {
    expression = "";
    justCalculated = false;

    expressionDisplay.textContent = "";
    resultDisplay.textContent = "0";
}

function backspace() {
    expression = expression.slice(0, -1);
    justCalculated = false;
    updateDisplay();
}

function toggleSign() {
    if (!expression) return;

    if (/^-?\d*\.?\d+$/.test(expression)) {
        expression = String(-Number(expression));
    } else {
        expression = `(-1)*(${expression})`;
    }

    justCalculated = false;
    updateDisplay();
}

// ========================================
// SAFE MATHEMATICAL PARSER
// ========================================

function tokenize(input) {
    const tokens = [];
    let i = 0;

    while (i < input.length) {
        const char = input[i];

        if (/\s/.test(char)) {
            i++;
            continue;
        }

        if (/[0-9.]/.test(char)) {
            let number = "";
            let dots = 0;

            while (i < input.length && /[0-9.]/.test(input[i])) {
                if (input[i] === ".") dots++;
                if (dots > 1) throw new Error("Invalid number");

                number += input[i++];
            }

            if (number === ".") throw new Error("Invalid number");

            tokens.push({
                type: "number",
                value: Number(number)
            });

            continue;
        }

        if (/[a-z]/i.test(char)) {
            let name = "";

            while (i < input.length && /[a-z]/i.test(input[i])) {
                name += input[i++];
            }

            tokens.push({
                type: "name",
                value: name.toLowerCase()
            });

            continue;
        }

        if ("+-*/^()".includes(char)) {
            tokens.push({
                type: "symbol",
                value: char
            });

            i++;
            continue;
        }

        throw new Error("Invalid character");
    }

    return tokens;
}

// ========================================
// PARSER
// ========================================

function calculateExpression(input) {
    const tokens = tokenize(input);
    let position = 0;

    function peek() {
        return tokens[position];
    }

    function consume(value) {
        if (!peek() || peek().value !== value) {
            throw new Error("Unexpected expression");
        }

        return tokens[position++];
    }

    function parsePrimary() {
        const token = peek();

        if (!token) throw new Error("Incomplete expression");

        if (token.type === "number") {
            position++;
            return token.value;
        }

        if (token.value === "(") {
            position++;

            const value = parseAdditive();

            consume(")");

            return value;
        }

        if (token.type === "name") {
            const name = token.value;
            position++;

            if (name === "pi") return Math.PI;
            if (name === "e") return Math.E;

            consume("(");

            const value = parseAdditive();

            consume(")");

            return applyFunction(name, value);
        }

        throw new Error("Invalid expression");
    }

    function parsePower() {
        let value = parsePrimary();

        if (peek()?.value === "^") {
            position++;

            const exponent = parseUnary();

            value = Math.pow(value, exponent);
        }

        return value;
    }

    function parseUnary() {
        if (peek()?.value === "-") {
            position++;
            return -parseUnary();
        }

        if (peek()?.value === "+") {
            position++;
            return parseUnary();
        }

        return parsePower();
    }

    function parseMultiplicative() {
        let value = parseUnary();

        while (peek()?.value === "*" || peek()?.value === "/") {
            const operator = tokens[position++].value;
            const right = parseUnary();

            if (operator === "*") {
                value *= right;
            } else {
                if (right === 0) throw new Error("Division by zero");
                value /= right;
            }
        }

        return value;
    }

    function parseAdditive() {
        let value = parseMultiplicative();

        while (peek()?.value === "+" || peek()?.value === "-") {
            const operator = tokens[position++].value;
            const right = parseMultiplicative();

            if (operator === "+") {
                value += right;
            } else {
                value -= right;
            }
        }

        return value;
    }

    const result = parseAdditive();

    if (position !== tokens.length) {
        throw new Error("Invalid expression");
    }

    if (!Number.isFinite(result)) {
        throw new Error("Math error");
    }

    return result;
}

// ========================================
// SCIENTIFIC FUNCTIONS
// ========================================

function applyFunction(name, value) {
    switch (name) {
        case "sin":
            return Math.sin(value * Math.PI / 180);

        case "cos":
            return Math.cos(value * Math.PI / 180);

        case "tan":
            if (Math.abs(Math.cos(value * Math.PI / 180)) < 1e-12) {
                throw new Error("Undefined tangent");
            }

            return Math.tan(value * Math.PI / 180);

        case "sqrt":
            if (value < 0) throw new Error("Invalid square root");
            return Math.sqrt(value);

        case "square":
            return value ** 2;

        case "log":
            if (value <= 0) throw new Error("Invalid logarithm");
            return Math.log10(value);

        case "ln":
            if (value <= 0) throw new Error("Invalid logarithm");
            return Math.log(value);

        default:
            throw new Error("Unknown function");
    }
}

// ========================================
// PERCENTAGE
// ========================================

function calculatePercentage() {
    if (!expression) return;

    try {
        const value = calculateExpression(expression);

        expression = String(value / 100);

        justCalculated = false;
        updateDisplay();
    } catch {
        resultDisplay.textContent = "Error";
    }
}

// ========================================
// SCIENTIFIC MODE
// ========================================

function scientificAction(action) {
    const functions = ["sin", "cos", "tan", "sqrt", "log", "ln"];

    if (action === "pi") {
        appendValue("pi");
        return;
    }

    if (action === "e") {
        appendValue("e");
        return;
    }

    if (action === "power") {
        appendValue("^");
        return;
    }

    if (action === "square") {
        if (!expression) return;

        expression = `square(${expression})`;
        justCalculated = false;
        updateDisplay();

        return;
    }

    if (functions.includes(action)) {
        expression += `${action}(`;
        justCalculated = false;
        updateDisplay();
    }
}

function switchMode(mode) {
    currentMode = mode;

    scientificKeys.classList.toggle(
        "hidden",
        mode !== "scientific"
    );

    document.querySelectorAll(".mode-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.mode === mode
        );
    });
}

// ========================================
// CALCULATE
// ========================================

function calculate() {
    if (!expression) return;

    try {
        const originalExpression = expression;
        const result = calculateExpression(expression);

        addToHistory(originalExpression, result);

        expressionDisplay.textContent = originalExpression
            .replace(/\*/g, "×")
            .replace(/\//g, "÷");

        expression = formatNumber(result);

        showResult(result);

        justCalculated = true;

    } catch (error) {
        resultDisplay.textContent = "Error";
    }
}

// ========================================
// HISTORY
// ========================================

function addToHistory(oldExpression, result) {
    history.unshift({
        expression: oldExpression,
        result: formatNumber(result)
    });

    history = history.slice(0, 30);

    renderHistory();
}

function renderHistory() {
    if (!history.length) {
        historyList.innerHTML =
            '<p class="empty-history">No calculations yet.</p>';

        return;
    }

    historyList.replaceChildren();

    history.forEach(item => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "history-item";

        const exp = document.createElement("span");
        exp.className = "history-expression";
        exp.textContent = item.expression;

        const res = document.createElement("span");
        res.className = "history-result";
        res.textContent = "= " + item.result;

        card.append(exp, res);

        card.addEventListener("click", () => {
            expression = item.result;
            justCalculated = false;
            updateDisplay();
        });

        historyList.appendChild(card);
    });
}

function clearHistory() {
    history = [];
    renderHistory();
}

// ========================================
// THEME
// ========================================

function toggleTheme() {
    document.body.classList.toggle("light-theme");

    const isLight = document.body.classList.contains("light-theme");

    themeToggle.textContent = isLight ? "☾" : "☀";
}

// ========================================
// BUTTON EVENTS
// ========================================

document.querySelectorAll(".key").forEach(button => {
    button.addEventListener("click", () => {
        const action = button.dataset.action;
        const value = button.dataset.value;

        if (value !== undefined) {
            appendValue(value);
            return;
        }

        switch (action) {
            case "clear":
                clearCalculator();
                break;

            case "backspace":
                backspace();
                break;

            case "sign":
                toggleSign();
                break;

            case "percent":
                calculatePercentage();
                break;

            case "calculate":
                calculate();
                break;

            default:
                break;
        }
    });
});

// Scientific buttons

document.querySelectorAll(".scientific-key").forEach(button => {
    button.addEventListener("click", () => {
        scientificAction(button.dataset.action);
    });
});

// Mode buttons

document.querySelectorAll(".mode-btn").forEach(button => {
    button.addEventListener("click", () => {
        switchMode(button.dataset.mode);
    });
});

// Theme

themeToggle.addEventListener("click", toggleTheme);

// History

historyToggle.addEventListener("click", () => {
    historyPanel.classList.toggle("hidden");
});

document.getElementById("clearHistory").addEventListener(
    "click",
    clearHistory
);

// ========================================
// KEYBOARD SUPPORT
// ========================================

document.addEventListener("keydown", event => {
    const key = event.key;

    if (/^[0-9.]$/.test(key)) {
        appendValue(key);
        return;
    }

    if (["+", "-", "*", "/", "^"].includes(key)) {
        appendValue(key);
        return;
    }

    if (key === "Enter" || key === "=") {
        event.preventDefault();
        calculate();
        return;
    }

    if (key === "Backspace") {
        backspace();
        return;
    }

    if (key === "Escape") {
        clearCalculator();
        return;
    }

    if (key === "%") {
        calculatePercentage();
    }

    if (key === "(" || key === ")") {
        appendValue(key);
    }
});

// ========================================
// INITIALIZATION
// ========================================

updateDisplay();
renderHistory();
