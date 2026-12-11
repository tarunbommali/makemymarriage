import "server-only";
import { z } from "zod";

export const documents = [
  { file: "PROJECT_STATUS.md", title: "Project status", description: "Implemented milestones, verification, and upcoming V1 work." },
  { file: "CONFIGURATION.md", title: "Setup and configuration", description: "Run locally, configure MongoDB, and check which environment variables each workflow uses." },
  { file: "PRD.md", title: "Product requirements", description: "V1 feature scope, organizer and guest roles, and release phases." },
  { file: "SYSTEM_DESIGN.md", title: "System design", description: "Application boundaries, access rules, and provider integrations." },
  { file: "DATABASE_DESIGN.md", title: "Database design", description: "MongoDB collections, indexes, and data lifecycles." },
  { file: "API_DESIGN.md", title: "API design", description: "REST endpoints, validation, and response contracts." },
  { file: "UX_DESIGN.md", title: "UX design", description: "Page routes, interaction flows, and the visual system." },
  { file: "STITCH_SCREENS.md", title: "Stitch screen references", description: "Layouts and sample content for organizer and guest screens." },
] as const;

export const documentFileSchema = z.enum(documents.map(({ file }) => file));
