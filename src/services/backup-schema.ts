import { z } from 'zod';
import { isDateKey } from '@/utils/date';

export const BACKUP_SCHEMA_VERSION = 1;

const dateKeySchema = z.string().refine(isDateKey, { message: 'Date must use the YYYY-MM-DD format' });

export const backupSchedulingSchema = z.object({
  repetitions: z.number().int().min(0).max(10000).default(0),
  easeFactor: z.number().min(1.3).max(10).default(2.5),
  intervalDays: z.number().int().min(0).max(36500).default(0),
  reviewCount: z.number().int().min(0).default(0),
  correctCount: z.number().int().min(0).default(0),
  lastReviewedAt: z.number().int().nullable().default(null),
  nextReviewAt: dateKeySchema.nullable().default(null),
});

export const backupDeckSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'Deck name is required').max(80),
  description: z.string().max(500).optional().default(''),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Color must use the #RRGGBB format')
    .optional()
    .default('#1F3A5F'),
  createdAt: z.number().int().optional(),
  updatedAt: z.number().int().optional(),
});

export const backupCardSchema = z.object({
  id: z.string().optional(),
  deckId: z.string().optional(),
  deck: z.string().optional(),
  front: z.string().trim().min(1, 'Front is required').max(2000),
  back: z.string().trim().min(1, 'Back is required').max(4000),
  notes: z.string().max(2000).optional().default(''),
  tags: z.array(z.string()).optional().default([]),
  scheduling: backupSchedulingSchema.optional(),
  createdAt: z.number().int().optional(),
  updatedAt: z.number().int().optional(),
});

export const backupPayloadSchema = z.object({
  app: z.literal('memorix').optional(),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string().optional(),
  decks: z.array(backupDeckSchema).default([]),
  flashcards: z.array(backupCardSchema).default([]),
});

export type BackupSchedulingInput = z.infer<typeof backupSchedulingSchema>;
export type BackupDeckInput = z.infer<typeof backupDeckSchema>;
export type BackupCardInput = z.infer<typeof backupCardSchema>;
export type BackupPayloadInput = z.infer<typeof backupPayloadSchema>;

export interface ValidationOutcome<T> {
  success: boolean;
  data?: T;
  errors: string[];
}

export function validateBackupPayload(value: unknown): ValidationOutcome<BackupPayloadInput> {
  const parsed = backupPayloadSchema.safeParse(value);
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map((issue) => {
        const path = issue.path.join('.');
        return path ? `${path}: ${issue.message}` : issue.message;
      }),
    };
  }

  if (parsed.data.schemaVersion > BACKUP_SCHEMA_VERSION) {
    return {
      success: false,
      errors: [
        `This backup (version ${parsed.data.schemaVersion}) is newer than this app supports (${BACKUP_SCHEMA_VERSION}).`,
      ],
    };
  }

  return { success: true, data: parsed.data, errors: [] };
}
