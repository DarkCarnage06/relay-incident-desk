import { z } from "zod";

export const stages = ["Investigating", "Identified", "Monitoring", "Resolved"];
export const priorities = {
  P1: "Critical",
  P2: "Major",
  P3: "Minor",
  P4: "Low",
};
export const services = [
  "Payments",
  "API Gateway",
  "Authentication",
  "Notifications",
  "Search",
  "Storage",
];
export const owners = [
  "Unassigned",
  "Maya Patel",
  "Ethan Brooks",
  "Sofia Chen",
  "Noah Singh",
  "Alex Morgan",
];

export const incidentFields = z.strictObject({
  title: z.string().trim().min(5, "Use at least 5 characters.").max(100),
  description: z
    .string()
    .trim()
    .min(10, "Describe the impact in at least 10 characters.")
    .max(1000),
  service: z.enum(services),
  priority: z.enum(Object.keys(priorities)),
  owner: z.enum(owners),
});

const version = z.number().int().positive();
export const editFields = incidentFields.extend({ version });
export const updateFields = z.strictObject({
  version,
  status: z.enum(stages),
  note: z.string().trim().min(1, "Write a short update.").max(600),
});
export const incidentId = z.string().regex(/^INC-[0-9A-F]{4,8}$/);
export const isResolved = (incident) => incident.status === "Resolved";
export const nextStages = (status) =>
  isResolved({ status }) ? ["Investigating"] : stages;
