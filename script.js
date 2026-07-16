// ============================================================
// 0nlineChat — Client script
// ============================================================

// Connexion Socket.IO.
// Le site continue de s’ouvrir même si Socket.IO n’est pas disponible.
const socket = typeof io !== "undefined" ? io() : null;

// ============================================================
// ÉLÉMENTS DE LA PAGE
// ============================================================

const canvas = document.getElementById("drawingCanvas");
const context = canvas.getContext("2d");

const canvasContainer = document.getElementById("canvasContainer");
const canvasPlaceholder = document.getElementById("canvasPlaceholder");

const penButton = document.getElementById("penButton");
const eraserButton = document.getElementById("eraserButton");
const clearCanvasButton = document.getElementById("clearCanvasButton");
const undoButton = document.getElementById("undoButton");

const colorPicker = document.getElementById("colorPicker");
const colorPreview = document.getElementById("colorPreview");

const brushSize = document.getElementById("brushSize");
const brushSizeValue = document.getElementById("brushSizeValue");

const modeButtons = document.querySelectorAll(".mode-button");
const drawingTools = document.getElementById("drawingTools");

const textMode = document.getElementById("textMode");
const textMessage = document.getElementById("textMessage");
const characterCount = document.getElementById("characterCount");

const captionInput = document.getElementById("captionInput");
const sendButton = document.getElementById("sendButton");
const messages = document.getElementById("messages");

const usernameModal = document.getElementById("usernameModal");
const usernameInput = document.getElementById("usernameInput");
const usernameError = document.getElementById("usernameError");

const saveUsernameButton = document.getElementById("saveUsernameButton");
const cancelUsernameButton = document.getElementById("cancelUsernameButton");
const editUsernameButton = document.getElementById("editUsernameButton");

const displayUsername = document.getElementById("displayUsername");
const userAvatar = document.getElementById("userAvatar");

const memberCount = document.querySelector(".member-count strong");
const connectionStatus = document.querySelector(".connection-status");

// ============================================================
// VARIABLES
// ============================================================

let username =
    localStorage.getItem("0nlineChatUsername") || "Guest";

let currentMode = "draw";
let currentTool = "pen";

let currentColor = colorPicker.value;
let currentBrushSize = Number(brushSize.value);

let isDrawing = false;
let hasDrawing = false;

let drawingHistory = [];

// ============================================================
// CANVAS
// ============================================================

function configureContext() {
    context.lineCap = "round";
    context.lineJoin = "round";
}

function resizeCanvas() {
    const width = canvasContainer.clientWidth;
    const height = canvasContainer.clientHeight;

    if (width <= 0 || height <= 0) {
        return;
    }

    let savedDrawing = null;

    if (canvas.width > 0 && canvas.height > 0) {
        savedDrawing = canvas.toDataURL("image/png");
    }

    canvas.width = width;
    canvas.height = height;

    configureContext();

    if (savedDrawing) {
        const image = new Image();

        image.onload = () => {
            context.drawImage(
                image,
                0,
                0,
                canvas.width,
                canvas.height
            );
        };

        image.src = savedDrawing;
    }
}

function getPointerPosition(event) {
    const rectangle = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rectangle.width;
    const scaleY = canvas.height / rectangle.height;

    return {
        x: (event.clientX - rectangle.left) * scaleX,
        y: (event.clientY - rectangle.top) * scaleY
    };
}

function saveCanvasState() {
    if (drawingHistory.length >= 20) {
        drawingHistory.shift();
    }

    drawingHistory.push(canvas.toDataURL("image/png"));
}

function startDrawing(event) {
    if (currentMode !== "draw") {
        return;
    }

    if (event.pointerType === "mouse" && event.button !== 0) {
        return;
    }

    event.preventDefault();

    saveCanvasState();

    isDrawing = true;
    hasDrawing = true;

    canvas.setPointerCapture(event.pointerId);

    const position = getPointerPosition(event);

    context.beginPath();
    context.moveTo(position.x, position.y);

    // Dessine aussi un petit point lors d’un simple clic.
    context.lineWidth = currentBrushSize;

    if (currentTool === "eraser") {
        context.globalCompositeOperation = "destination-out";
        context.strokeStyle = "rgba(0, 0, 0, 1)";
    } else {
        context.globalCompositeOperation = "source-over";
        context.strokeStyle = currentColor;
    }

    context.lineTo(position.x + 0.01, position.y + 0.01);
    context.stroke();

    canvasPlaceholder.classList.add("hidden");
}

function draw(event) {
    if (!isDrawing || currentMode !== "draw") {
        return;
    }

    event.preventDefault();

    const position = getPointerPosition(event);

    context.lineWidth = currentBrushSize;

    if (currentTool === "eraser") {
        context.globalCompositeOperation = "destination-out";
        context.strokeStyle = "rgba(0, 0, 0, 1)";
    } else {
        context.globalCompositeOperation = "source-over";
        context.strokeStyle = currentColor;
    }

    context.lineTo(position.x, position.y);
    context.stroke();
}

function stopDrawing(event) {
    if (!isDrawing) {
        return;
    }

    isDrawing = false;

    context.closePath();
    context.globalCompositeOperation = "source-over";

    if (
        event &&
        canvas.hasPointerCapture &&
        canvas.hasPointerCapture(event.pointerId)
    ) {
        canvas.releasePointerCapture(event.pointerId);
    }
}

function clearCanvas(saveHistory = true) {
    if (saveHistory && hasDrawing) {
        saveCanvasState();
    }

    context.clearRect(0, 0, canvas.width, canvas.height);

    hasDrawing = false;
    canvasPlaceholder.classList.remove("hidden");
}

function undoDrawing() {
    const previousState = drawingHistory.pop();

    if (!previousState) {
        clearCanvas(false);
        return;
    }

    const image = new Image();

    image.onload = () => {
        context.clearRect(0, 0, canvas.width, canvas.height);

        context.drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
        );

        hasDrawing = true;
        canvasPlaceholder.classList.add("hidden");
    };

    image.src = previousState;
}

// ============================================================
// OUTILS DE DESSIN
// ============================================================

function selectTool(tool) {
    currentTool = tool;

    penButton.classList.toggle("active", tool === "pen");
    eraserButton.classList.toggle("active", tool === "eraser");
}

function changeMode(mode) {
    currentMode = mode;

    modeButtons.forEach((button) => {
        button.classList.toggle(
            "active",
            button.dataset.mode === mode
        );
    });

    if (mode === "draw") {
        canvasContainer.classList.remove("hidden");
        drawingTools.classList.remove("hidden");
        textMode.classList.add("hidden");

        requestAnimationFrame(resizeCanvas);
    } else {
        canvasContainer.classList.add("hidden");
        drawingTools.classList.add("hidden");
        textMode.classList.remove("hidden");

        textMessage.focus();
    }
}

// ============================================================
// UTILISATEUR
// ============================================================

function updateUserDisplay() {
    displayUsername.textContent = username;

    userAvatar.textContent =
        username.charAt(0).toUpperCase() || "G";
}

function openUsernameModal() {
    usernameInput.value =
        username === "Guest" ? "" : username;

    usernameError.classList.add("hidden");
    usernameModal.classList.remove("hidden");

    setTimeout(() => {
        usernameInput.focus();
    }, 100);
}

function closeUsernameModal() {
    usernameModal.classList.add("hidden");
}

function saveUsername() {
    const newUsername = usernameInput.value.trim();

    if (newUsername.length < 2) {
        usernameError.classList.remove("hidden");
        return;
    }

    username = newUsername.slice(0, 18);

    localStorage.setItem(
        "0nlineChatUsername",
        username
    );

    updateUserDisplay();
    closeUsernameModal();
}

// ============================================================
// CRÉATION DES MESSAGES
// ============================================================

function formatMessageTime(sentAt) {
    const date = sentAt ? new Date(sentAt) : new Date();

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function createMessageElement({
    type,
    content,
    caption = "",
    username: messageUsername = "Guest",
    sentAt = new Date().toISOString()
}) {
    const messageElement = document.createElement("article");
    messageElement.className = "chat-message";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";

    avatar.textContent =
        messageUsername.charAt(0).toUpperCase() || "G";

    const messageContent = document.createElement("div");
    messageContent.className = "message-content";

    const messageHeader = document.createElement("div");
    messageHeader.className = "message-header";

    const nameElement = document.createElement("strong");
    nameElement.textContent = messageUsername;

    const timeElement = document.createElement("span");
    timeElement.textContent = formatMessageTime(sentAt);

    messageHeader.append(nameElement, timeElement);
    messageContent.appendChild(messageHeader);

    if (type === "text") {
        const textElement = document.createElement("p");

        textElement.className = "message-text";
        textElement.textContent = content;

        messageContent.appendChild(textElement);
    }

    if (type === "drawing") {
        const imageElement = document.createElement("img");

        imageElement.className = "message-drawing";
        imageElement.src = content;
        imageElement.alt =
            `Drawing sent by ${messageUsername}`;

        messageContent.appendChild(imageElement);
    }

    if (caption) {
        const captionElement = document.createElement("p");

        captionElement.className = "message-caption";
        captionElement.textContent = caption;

        messageContent.appendChild(captionElement);
    }

    messageElement.append(avatar, messageContent);

    return messageElement;
}

function displayMessage(message) {
    if (!message || typeof message !== "object") {
        return;
    }

    if (!["text", "drawing"].includes(message.type)) {
        return;
    }

    const messageElement =
        createMessageElement(message);

    messages.appendChild(messageElement);

    messages.scrollTo({
        top: messages.scrollHeight,
        behavior: "smooth"
    });
}

// ============================================================
// ENVOI
// ============================================================

function showConnectionError() {
    alert(
        "The server connection is unavailable. " +
        "Open the site from the server address."
    );
}

function sendMessage() {
    const caption = captionInput.value.trim();

    if (!socket || !socket.connected) {
        showConnectionError();
        return;
    }

    if (currentMode === "text") {
        const text = textMessage.value.trim();

        if (!text) {
            textMessage.focus();
            return;
        }

        socket.emit("send-message", {
            type: "text",
            username,
            content: text.slice(0, 250),
            caption: caption.slice(0, 80)
        });

        textMessage.value = "";
        characterCount.textContent = "0";
    } else {
        if (!hasDrawing) {
            alert("Draw something first.");
            return;
        }

        const drawing =
            canvas.toDataURL("image/png");

        socket.emit("send-message", {
            type: "drawing",
            username,
            content: drawing,
            caption: caption.slice(0, 80)
        });

        clearCanvas(false);
        drawingHistory = [];
    }

    captionInput.value = "";
}

// ============================================================
// ÉTAT DE CONNEXION
// ============================================================

function setConnectionStatus(connected) {
    if (!connectionStatus) {
        return;
    }

    connectionStatus.innerHTML = "";

    const dot = document.createElement("span");
    dot.className = "status-dot";

    const label = document.createTextNode(
        connected ? " Online" : " Offline"
    );

    connectionStatus.append(dot, label);

    if (!connected) {
        dot.style.background = "#ff5577";
        dot.style.boxShadow =
            "0 0 10px rgba(255, 85, 119, 0.7)";
    }
}

// ============================================================
// ÉVÉNEMENTS DE LA PAGE
// ============================================================

canvas.addEventListener(
    "pointerdown",
    startDrawing
);

canvas.addEventListener(
    "pointermove",
    draw
);

canvas.addEventListener(
    "pointerup",
    stopDrawing
);

canvas.addEventListener(
    "pointercancel",
    stopDrawing
);

canvas.addEventListener(
    "pointerleave",
    (event) => {
        if (
            event.pointerType === "mouse" &&
            isDrawing
        ) {
            stopDrawing(event);
        }
    }
);

penButton.addEventListener("click", () => {
    selectTool("pen");
});

eraserButton.addEventListener("click", () => {
    selectTool("eraser");
});

clearCanvasButton.addEventListener(
    "click",
    () => clearCanvas(true)
);

undoButton.addEventListener(
    "click",
    undoDrawing
);

colorPicker.addEventListener("input", () => {
    currentColor = colorPicker.value;
    colorPreview.style.background = currentColor;

    selectTool("pen");
});

brushSize.addEventListener("input", () => {
    currentBrushSize =
        Number(brushSize.value);

    brushSizeValue.textContent =
        currentBrushSize;
});

modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
        changeMode(button.dataset.mode);
    });
});

textMessage.addEventListener("input", () => {
    characterCount.textContent =
        textMessage.value.length;
});

textMessage.addEventListener(
    "keydown",
    (event) => {
        if (
            event.key === "Enter" &&
            !event.shiftKey
        ) {
            event.preventDefault();
            sendMessage();
        }
    }
);

sendButton.addEventListener(
    "click",
    sendMessage
);

editUsernameButton.addEventListener(
    "click",
    openUsernameModal
);

saveUsernameButton.addEventListener(
    "click",
    saveUsername
);

cancelUsernameButton.addEventListener(
    "click",
    closeUsernameModal
);

usernameInput.addEventListener(
    "keydown",
    (event) => {
        if (event.key === "Enter") {
            saveUsername();
        }
    }
);

window.addEventListener(
    "resize",
    resizeCanvas
);

// ============================================================
// SOCKET.IO
// ============================================================

if (socket) {
    socket.on("connect", () => {
        console.log(
            "Connected to 0nlineChat server."
        );

        setConnectionStatus(true);
    });

    socket.on(
        "receive-message",
        (message) => {
            displayMessage(message);
        }
    );

    socket.on(
        "online-count",
        (count) => {
            if (memberCount) {
                memberCount.textContent =
                    Number(count) || 0;
            }
        }
    );

    socket.on("disconnect", () => {
        console.log(
            "Disconnected from 0nlineChat server."
        );

        setConnectionStatus(false);
    });

    socket.on("connect_error", (error) => {
        console.error(
            "Socket.IO connection error:",
            error
        );

        setConnectionStatus(false);
    });
} else {
    console.error(
        "Socket.IO was not loaded."
    );

    setConnectionStatus(false);
}

// ============================================================
// DÉMARRAGE
// ============================================================

window.addEventListener("load", () => {
    updateUserDisplay();

    colorPreview.style.background =
        currentColor;

    brushSizeValue.textContent =
        currentBrushSize;

    selectTool("pen");
    changeMode("draw");
    resizeCanvas();

    if (
        !localStorage.getItem(
            "0nlineChatUsername"
        )
    ) {
        openUsernameModal();
    }
});