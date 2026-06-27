import pino from "pino";
import dotenv from "dotenv"

dotenv.config()

export const logger = pino({
  transport:
     process.env.NODE_ENV === "development" 
      ? {
          target: "pino-pretty",
        }
      : undefined,
});