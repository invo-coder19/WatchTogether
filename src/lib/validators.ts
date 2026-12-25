import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(24, "Username must be 24 characters or less")
    .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers, and underscores only"),
  name: z.string().min(2, "Display name is required").max(50),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const createGroupSchema = z.object({
  name: z.string().min(2, "Group name must be at least 2 characters").max(60),
  description: z.string().max(400).optional().default(""),
  visibility: z.enum(["PRIVATE", "PUBLIC"]).default("PRIVATE"),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().default("#8B5CF6"),
});

export const createCategorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(50),
  description: z.string().max(200).optional().default(""),
  emoji: z.string().max(8).optional().default("🎬"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().default("#8B5CF6"),
});

export const createSuggestionSchema = z.object({
  titleId: z.string().min(1),
  categoryId: z.string().optional().nullable(),
  pitch: z.string().max(320).optional().default(""),
});

export const voteSchema = z.object({
  value: z.union([z.literal(1), z.literal(-1)]),
});

export const progressSchema = z.object({
  status: z.enum(["WANT_TO_WATCH", "WATCHING", "WATCHED", "ON_HOLD", "DROPPED"]),
  episodesWatched: z.number().int().min(0).optional(),
  personalRating: z.number().min(1).max(10).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
});

export const reviewSchema = z.object({
  rating: z.number().min(1).max(10),
  body: z.string().min(4, "Review must be at least 4 characters").max(1500),
  spoilers: z.boolean().optional().default(false),
});

export const commentSchema = z.object({
  body: z.string().min(1, "Comment cannot be empty").max(1000),
  groupId: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
});

export const watchPartySchema = z.object({
  titleId: z.string().min(1),
  name: z.string().min(2).max(80),
  description: z.string().max(400).optional().default(""),
  proposedDate: z.string().min(1),
  dateOptions: z
    .array(z.object({ label: z.string().min(1), isoDate: z.string().min(1) }))
    .optional(),
  locationType: z.enum(["ONLINE", "IN_PERSON"]).default("ONLINE"),
  locationNote: z.string().max(120).optional().default(""),
});
