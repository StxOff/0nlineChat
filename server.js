const path = require("path");
const http = require("http");
const express = require("express");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    maxHttpBufferSize: 5e6
});

const PORT = process.env.PORT || 3000;

// Rend index.html, style.css et script.js accessibles.
app.use(express.static(path.join(__dirname)));

app.get("/", (request, response) => {
    response.sendFile(path.join(__dirname, "index.html"));
});

io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    updateOnlineCount();

    socket.on("send-message", (message) => {
        if (!message || typeof message !== "object") {
            return;
        }

        const username = cleanText(message.username, 18) || "Guest";
        const caption = cleanText(message.caption, 80);

        if (message.type === "text") {
            const content = cleanText(message.content, 250);

            if (!content) {
                return;
            }

            io.emit("receive-message", {
                type: "text",
                username,
                content,
                caption,
                sentAt: new Date().toISOString()
            });

            return;
        }

        if (
            message.type === "drawing" &&
            typeof message.content === "string" &&
            message.content.startsWith("data:image/png;base64,")
        ) {
            io.emit("receive-message", {
                type: "drawing",
                username,
                content: message.content,
                caption,
                sentAt: new Date().toISOString()
            });
        }
    });

    socket.on("disconnect", () => {
        console.log(`User disconnected: ${socket.id}`);
        updateOnlineCount();
    });
});

function cleanText(value, maximumLength) {
    if (typeof value !== "string") {
        return "";
    }

    return value.trim().slice(0, maximumLength);
}

function updateOnlineCount() {
    io.emit("online-count", io.engine.clientsCount);
}

server.listen(PORT, () => {
    console.log(`0nlineChat is running on http://localhost:${PORT}`);
});