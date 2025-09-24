import { sql, relations } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  real,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for traditional authentication
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username", { length: 50 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  isAdmin: boolean("is_admin").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Vocabulary Groups (Admission Words, Spoken English, etc.)
export const vocabularyGroups = pgTable("vocabulary_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Individual vocabulary words
export const vocabularyWords = pgTable("vocabulary_words", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  groupId: varchar("group_id").notNull().references(() => vocabularyGroups.id, { onDelete: "cascade" }),
  english: varchar("english", { length: 255 }).notNull(),
  bangla: text("bangla").notNull(),
  definition: text("definition").notNull(),
  exampleSentence: text("example_sentence").notNull(),
  setNumber: integer("set_number").notNull(), // Which set of 20 this word belongs to
  createdAt: timestamp("created_at").defaultNow(),
});

// User progress for specific words (SRS tracking)
export const userWordProgress = pgTable("user_word_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  wordId: varchar("word_id").notNull().references(() => vocabularyWords.id, { onDelete: "cascade" }),
  isLearned: boolean("is_learned").default(false),
  reviewLevel: integer("review_level").default(0), // SRS level (0 = new, 1+ = review intervals)
  nextReviewDate: timestamp("next_review_date"),
  correctAnswers: integer("correct_answers").default(0),
  incorrectAnswers: integer("incorrect_answers").default(0),
  lastReviewedAt: timestamp("last_reviewed_at"),
  learnedAt: timestamp("learned_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Study sessions tracking
export const studySessions = pgTable("study_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  groupId: varchar("group_id").notNull().references(() => vocabularyGroups.id, { onDelete: "cascade" }),
  setNumber: integer("set_number").notNull(),
  wordsStudied: integer("words_studied").default(0),
  wordsLearned: integer("words_learned").default(0),
  accuracy: real("accuracy").default(0),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// User daily streaks and overall stats
export const userStats = pgTable("user_stats", {
  userId: varchar("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  totalWordsLearned: integer("total_words_learned").default(0),
  currentStreak: integer("current_streak").default(0),
  longestStreak: integer("longest_streak").default(0),
  lastStudyDate: timestamp("last_study_date"),
  totalStudyTime: integer("total_study_time").default(0), // in minutes
  averageAccuracy: real("average_accuracy").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  wordProgress: many(userWordProgress),
  studySessions: many(studySessions),
  stats: one(userStats),
}));

export const vocabularyGroupsRelations = relations(vocabularyGroups, ({ many }) => ({
  words: many(vocabularyWords),
  studySessions: many(studySessions),
}));

export const vocabularyWordsRelations = relations(vocabularyWords, ({ one, many }) => ({
  group: one(vocabularyGroups, {
    fields: [vocabularyWords.groupId],
    references: [vocabularyGroups.id],
  }),
  userProgress: many(userWordProgress),
}));

export const userWordProgressRelations = relations(userWordProgress, ({ one }) => ({
  user: one(users, {
    fields: [userWordProgress.userId],
    references: [users.id],
  }),
  word: one(vocabularyWords, {
    fields: [userWordProgress.wordId],
    references: [vocabularyWords.id],
  }),
}));

export const studySessionsRelations = relations(studySessions, ({ one }) => ({
  user: one(users, {
    fields: [studySessions.userId],
    references: [users.id],
  }),
  group: one(vocabularyGroups, {
    fields: [studySessions.groupId],
    references: [vocabularyGroups.id],
  }),
}));

export const userStatsRelations = relations(userStats, ({ one }) => ({
  user: one(users, {
    fields: [userStats.userId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertVocabularyGroupSchema = createInsertSchema(vocabularyGroups).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVocabularyWordSchema = createInsertSchema(vocabularyWords).omit({
  id: true,
  createdAt: true,
});

export const insertUserWordProgressSchema = createInsertSchema(userWordProgress).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertStudySessionSchema = createInsertSchema(studySessions).omit({
  id: true,
  startedAt: true,
});

export const insertUserStatsSchema = createInsertSchema(userStats).omit({
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type VocabularyGroup = typeof vocabularyGroups.$inferSelect;
export type InsertVocabularyGroup = z.infer<typeof insertVocabularyGroupSchema>;
export type VocabularyWord = typeof vocabularyWords.$inferSelect;
export type InsertVocabularyWord = z.infer<typeof insertVocabularyWordSchema>;
export type UserWordProgress = typeof userWordProgress.$inferSelect;
export type InsertUserWordProgress = z.infer<typeof insertUserWordProgressSchema>;
export type StudySession = typeof studySessions.$inferSelect;
export type InsertStudySession = z.infer<typeof insertStudySessionSchema>;
export type UserStats = typeof userStats.$inferSelect;
export type InsertUserStats = z.infer<typeof insertUserStatsSchema>;

// User insert and select schemas for traditional authentication
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

// API Response Types
export interface DashboardData {
  stats: UserStats;
  groupProgress: Array<VocabularyGroup & { progress: number; totalWords: number; learnedWords: number }>;
  wordsForReview: number;
}

export interface LearnedWordData extends VocabularyWord {
  progress: UserWordProgress;
}

export interface ReviewWordData extends VocabularyWord {
  progress: UserWordProgress;
}

export interface AuthUser {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
}
