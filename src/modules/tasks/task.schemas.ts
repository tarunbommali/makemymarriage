import { z } from "zod";

export const taskStatuses = { TODO: "To do", IN_PROGRESS: "In progress", COMPLETED: "Completed" } as const;
export const taskPriorities = { LOW: "Low", MEDIUM: "Medium", HIGH: "High" } as const;
const status = z.enum(["TODO", "IN_PROGRESS", "COMPLETED"]);
const priority = z.enum(["LOW", "MEDIUM", "HIGH"]);
export const taskRecordId = z.string().regex(/^[a-f\d]{24}$/i, "Select a valid record.");
const date = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);
const fields = z.strictObject({
  title: z.string().trim().min(1, "Enter a task title.").max(200),
  description: z.string().trim().max(2000).optional(),
  priority,
  status,
  eventId: taskRecordId.nullable().optional(),
  assignedMembershipId: taskRecordId.nullable().optional(),
  dueDate: date.nullable().optional(),
});
export const createTaskSchema = fields.extend({ priority: priority.default("MEDIUM"), status: status.default("TODO") });
export const updateTaskSchema = fields.partial().refine((input) => Object.values(input).some((v) => v !== undefined), {
  message: "Provide at least one task detail to update.",
});

function positiveInteger(fallback: number, max: number) {
  return z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(max))
    .optional().transform((value) => value ?? fallback);
}

const optionalReference = z.union([taskRecordId, z.literal("none")]).optional();
export const taskListQuery = z.strictObject({
  page: positiveInteger(1, 1_000_000),
  limit: positiveInteger(20, 100),
  status: status.optional(),
  priority: priority.optional(),
  eventId: optionalReference,
  assignedMembershipId: optionalReference,
  mine: z.enum(["true", "false"]).optional().transform((value) => value === "true"),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskListQuery = z.infer<typeof taskListQuery>;
