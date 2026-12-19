import "dotenv/config";
import { bootstrap } from "./app.controller.js";

try {
    await bootstrap();
} catch (error) {
    console.error("Application startup failed:", error.message);
    process.exitCode = 1;
}
