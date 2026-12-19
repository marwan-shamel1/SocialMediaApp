import "dotenv/config";
import mysql from "mysql2/promise";

const requiredEnvironment = ["DB_HOST", "DB_USER", "DB_NAME"];
const missingEnvironment = requiredEnvironment.filter((key) => !process.env[key]);
if (missingEnvironment.length) {
    throw new Error(`Missing database environment variables: ${missingEnvironment.join(", ")}`);
}

const dbPort = Number(process.env.DB_PORT || 3306);
const connectionLimit = Number(process.env.DB_CONNECTION_LIMIT || 10);
if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
    throw new Error("DB_PORT must be an integer between 1 and 65535");
}
if (!Number.isInteger(connectionLimit) || connectionLimit < 1) {
    throw new Error("DB_CONNECTION_LIMIT must be a positive integer");
}

export const connection = mysql.createPool({
    host: process.env.DB_HOST,
    port: dbPort,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});

export async function establishDBConnection() {
    const pooledConnection = await connection.getConnection();
    try {
        await pooledConnection.ping();
        console.log("Database connection established");
    } finally {
        pooledConnection.release();
    }
}
