import { Inngest } from "inngest";
export const inngest = new Inngest({ id: "yesno-flow", isDev: process.env.NODE_ENV !== "production" });
