import { Language } from "@prisma/client";
import { z } from "zod";

export type ValidationResult =
  | { ok: true }
  | { ok: false; reason: string };

// ==========================================
// IDs
// ==========================================

const projectIdSchema = z.uuid("Invalid project ID format.");

export function checkProjectId_Schema(id: string): ValidationResult {
  const parsed = projectIdSchema.safeParse(id);

  if (!parsed.success) {
    return {
      ok: false,
      reason: `Invalid Project Id: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`,
    };
  }

  return { ok: true };
}

const imageIdSchema = z.uuid("Invalid Image ID format.");

export function checkImageId_Schema(id: string): ValidationResult {
  const parsed = imageIdSchema.safeParse(id);

  if (!parsed.success) {
    return {
      ok: false,
      reason: `Invalid Image Id: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`,
    };
  }

  return { ok: true };
}

// ==========================================
// Project Search
// ==========================================

const projectSearchSchema = z.object({
  query: z.string().trim().max(200, "Search query must not exceed 200 characters.").optional(),
  projectSupervisorId: z.uuid().optional(),
  projectType: z.enum(["PRE_GRADUATION", "GRADUATION"],
    "Select a valid project type.").optional(),
});

export type ProjectSearchPayload = z.infer<typeof projectSearchSchema>;

export function checkProject_QuerySearch_Schema(
  payload: ProjectSearchPayload,
): ValidationResult {
  const parsed = projectSearchSchema.safeParse(payload);

  if (!parsed.success) {
    return {
      ok: false,
      reason: `Invalid Project Search Payload: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`,
    };
  }

  return { ok: true };
}

// ==========================================
// Project Field Validation
// ==========================================

export const projectImagePayloadSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif"]),
  fileSizeBytes: z.number().int().positive().max(4 * 1024 * 1024),
  dataBase64: z.string().min(4).max(6 * 1024 * 1024).regex(/^[A-Za-z0-9+/]+={0,2}$/, "Invalid image encoding."),
});

export type ProjectImagesPayload = (z.infer<typeof projectImagePayloadSchema>)[];



const projectTextSchema = z.string().trim();

const projectFeatureListSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Feature entries cannot be empty.")
      .max(1000, "Each feature must not exceed 1000 characters."),
  )
  .max(50, "Provide no more than 50 entries.");

const projectTechnologyListSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Technology entries cannot be empty.")
      .max(120, "Each technology must not exceed 120 characters."),
  )
  .max(50, "Provide no more than 50 technologies.");

// ==========================================
// Create Project
// ==========================================

export const createProjectSchema = z.object({
  title: projectTextSchema
    .min(2, "Project title must contain at least 2 characters.")
    .max(200, "Project title must not exceed 200 characters."),

  yearPresentation: z.string().max(6, "Presentation year must not exceed 6 characters.").optional(),

  summary: projectTextSchema.max(
    5000,
    "Project summary must not exceed 5000 characters.",
  ),

  description: projectTextSchema.max(
    12000,
    "Project description must not exceed 12000 characters.",
  ),

  problemStatement: projectTextSchema.max(
    12000,
    "Problem statement must not exceed 12000 characters.",
  ),

  proposedSolution: projectTextSchema.max(
    12000,
    "Proposed solution must not exceed 12000 characters.",
  ),

  objectives: projectTextSchema.max(
    12000,
    "Project objectives must not exceed 12000 characters.",
  ),

  targetUsers: projectTextSchema
    .max(12000, "Project target Users must not exceed 12000 characters.")
    .optional(),

  availableResources: projectTextSchema
    .max(12000, "Project Available Resources must not exceed 12000 characters.")
    .optional(),

  constraints: projectTextSchema
    .max(12000, "Project Constraints must not exceed 12000 characters.")
    .optional(),

  projectSupervisorId: z.uuid().optional().nullable(),

  studentsPresented: projectTextSchema
    .max(140, "Students names must not exceed 140 characters.")
    .optional(),

  projectType: z
    .enum(["PRE_GRADUATION", "GRADUATION"],
      "Select a valid project type.")
    .optional()
    .default("PRE_GRADUATION"),

  language: z.enum(Language,
    "Select a valid project language."),

  inScopeFeatures: projectFeatureListSchema,

  outOfScopeFeatures: projectFeatureListSchema,

  technologies: projectTechnologyListSchema,
  
  images:z.array(projectImagePayloadSchema).optional(),
});

export type CreateProjectPayload = z.infer<typeof createProjectSchema>;

export function checkProject_Create_Schema(
  payload: CreateProjectPayload,
): ValidationResult {
  const parsed = createProjectSchema.safeParse(payload);

  if (!parsed.success) {
    return {
      ok: false,
      reason: `Invalid project creation payload: ${parsed.error.issues
        .map((issue) => issue.message)
        .join(", ")}`,
    };
  }

  return { ok: true };
}

// ==========================================
// Update Project
// ==========================================

export const updateProjectDataSchema = z.object({
  title: createProjectSchema.shape.title.optional(),

  yearPresentation: z.string().max(6, "Presentation year must not exceed 6 characters.").nullable().optional(),

  summary: createProjectSchema.shape.summary.optional(),

  description: createProjectSchema.shape.description.optional(),

  problemStatement: createProjectSchema.shape.problemStatement.optional(),

  proposedSolution: createProjectSchema.shape.proposedSolution.optional(),

  objectives: createProjectSchema.shape.objectives.optional(),

  targetUsers: createProjectSchema.shape.targetUsers
    .unwrap()
    .nullable()
    .optional(),

  availableResources: createProjectSchema.shape.availableResources
    .unwrap()
    .nullable()
    .optional(),

  constraints: createProjectSchema.shape.constraints
    .unwrap()
    .nullable()
    .optional(),

  projectSupervisorId: createProjectSchema.shape.projectSupervisorId,

  studentdsPresented: createProjectSchema.shape.studentsPresented
    .unwrap()
    .nullable()
    .optional(),

  projectType: z
    .enum(["PRE_GRADUATION", "GRADUATION"],
      "Select a valid project type.")
    .optional(),

  language: z.enum(Language,
    "Select a valid project language.").optional(),

  inScopeFeatures: projectFeatureListSchema.nullable().optional(),

  outOfScopeFeatures: projectFeatureListSchema.nullable().optional(),

  technologies: projectTechnologyListSchema.nullable().optional(),

  images:z.array(projectImagePayloadSchema).optional(),

});

export const updateProjectSchema = z.object({
  projectId: z.uuid("Invalid project ID format."),
  data: updateProjectDataSchema.refine(
    (data) => Object.keys(data).length > 0,
    "At least one project field must be provided for update.",
  ),
});

export type UpdateProjectPayload = z.infer<typeof updateProjectSchema>;
export type UpdateProjectData = z.infer<typeof updateProjectDataSchema>;

export function checkProject_Update_Schema(
  payload: UpdateProjectPayload,
): ValidationResult {
  const parsed = updateProjectSchema.safeParse(payload);

  if (!parsed.success) {
    return {
      ok: false,
      reason: `Invalid project update payload: ${parsed.error.issues
        .map((issue) => issue.message)
        .join(", ")}`,
    };
  }

  return { ok: true };
}

// ==========================================
// Set Project Visibility
// ==========================================

export const setProjectVisibilitySchema = z.object({
  projectId: z.uuid("Invalid project ID format."),
  visibility: z.enum(["VISIBLE", "HIDDEN"], "Select a valid visibility status."),
});

export type SetProjectVisibilityPayload = z.infer<
  typeof setProjectVisibilitySchema
>;

export function checkProject_Visibility_Set_Schema(
  payload: SetProjectVisibilityPayload,
): ValidationResult {
  const parsed = setProjectVisibilitySchema.safeParse(payload);

  if (!parsed.success) {
    return {
      ok: false,
      reason: `Invalid project visibility payload: ${parsed.error.issues
        .map((issue) => issue.message)
        .join(", ")}`,
    };
  }

  return { ok: true };
}

// ==========================================
// Delete Project
// ==========================================

export const deleteProjectSchema = z.object({
  projectId: z.uuid("Invalid project ID format."),
});

export type DeleteProjectPayload = z.infer<typeof deleteProjectSchema>;

export function checkProject_Delete_Schema(
  payload: DeleteProjectPayload,
): ValidationResult {
  const parsed = deleteProjectSchema.safeParse(payload);

  if (!parsed.success) {
    return {
      ok: false,
      reason: `Invalid project deletion payload: ${parsed.error.issues
        .map((issue) => issue.message)
        .join(", ")}`,
    };
  }

  return { ok: true };
}

// ==========================================
// Delete Project Image
// ==========================================

export const deleteProjectImageSchema = z.object({
  projectId: z.uuid("Invalid project ID format."),
  imageId: z.uuid("Invalid project image ID format."),
});

export type DeleteProjectImagePayload = z.infer<
  typeof deleteProjectImageSchema
>;

export function checkProjectImage_Delete_Schema(
  payload: DeleteProjectImagePayload,
): ValidationResult {
  const parsed = deleteProjectImageSchema.safeParse(payload);

  if (!parsed.success) {
    return {
      ok: false,
      reason: `Invalid project image deletion payload: ${parsed.error.issues
        .map((issue) => issue.message)
        .join(", ")}`,
    };
  }

  return { ok: true };
}






// ==========================================
// Create Project Supervisor
// ==========================================

export const createProjectSupervisor = z.object({
  name: z.string().min(2).max(160),
});

export type CreateProjectSupervisor = z.infer<
  typeof createProjectSupervisor
>;

export function checkProjectSupervisor_Create_Schema(
  payload: CreateProjectSupervisor,
): ValidationResult {
  const parsed = createProjectSupervisor.safeParse(payload);

  if (!parsed.success) {
    return {
      ok: false,
      reason: `Invalid project supervisor create payload: ${parsed.error.issues
        .map((issue) => issue.message)
        .join(", ")}`,
    };
  }
  return { ok: true };
}


// ==========================================
// Update Project Supervisor
// ==========================================
export const updateProjectSupervisor = z.object({
  id: z.uuid(),
  name:z.string().min(2).max(160)
});

export type UpdateProjectSupervisor = z.infer<
  typeof updateProjectSupervisor
>;

export function checkProjectSupervisor_Update_Schema(
  payload: UpdateProjectSupervisor,
): ValidationResult {
  const parsed = updateProjectSupervisor.safeParse(payload);

  if (!parsed.success) {
    return {
      ok: false,
      reason: `Invalid project supervisor update payload: ${parsed.error.issues
        .map((issue) => issue.message)
        .join(", ")}`,
    };
  }
  return { ok: true };
}

// ==========================================
// Delete Project Supervisor
// ==========================================
export const deleteProjectSupervisor = z.object({
  id: z.uuid(),
});

export type DeleteProjectSupervisor = z.infer<
  typeof deleteProjectSupervisor
>;

export function checkProjectSupervisor_Delete_Schema(
  payload: DeleteProjectSupervisor,
): ValidationResult {
  const parsed = deleteProjectSupervisor.safeParse(payload);

  if (!parsed.success) {
    return {
      ok: false,
      reason: `Invalid project supervisor delete payload: ${parsed.error.issues
        .map((issue) => issue.message)
        .join(", ")}`,
    };
  }
  return { ok: true };
}