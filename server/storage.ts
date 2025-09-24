import {
  users,
  vocabularyGroups,
  vocabularyWords,
  userWordProgress,
  studySessions,
  userStats,
  type User,
  type UpsertUser,
  type VocabularyGroup,
  type InsertVocabularyGroup,
  type VocabularyWord,
  type InsertVocabularyWord,
  type UserWordProgress,
  type InsertUserWordProgress,
  type StudySession,
  type InsertStudySession,
  type UserStats,
  type InsertUserStats,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, sql, lt, desc, asc } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // User operations for traditional authentication  
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Session store for authentication
  sessionStore: session.Store;
  
  // Vocabulary Groups
  createVocabularyGroup(group: InsertVocabularyGroup): Promise<VocabularyGroup>;
  getVocabularyGroups(): Promise<VocabularyGroup[]>;
  getVocabularyGroup(id: string): Promise<VocabularyGroup | undefined>;
  updateVocabularyGroup(id: string, updates: Partial<InsertVocabularyGroup>): Promise<VocabularyGroup>;
  deleteVocabularyGroup(id: string): Promise<void>;
  
  // Vocabulary Words
  createVocabularyWords(words: InsertVocabularyWord[]): Promise<VocabularyWord[]>;
  getWordsByGroup(groupId: string): Promise<VocabularyWord[]>;
  getWordsByGroupAndSet(groupId: string, setNumber: number): Promise<VocabularyWord[]>;
  getWord(id: string): Promise<VocabularyWord | undefined>;
  
  // User Progress
  getUserWordProgress(userId: string, wordId: string): Promise<UserWordProgress | undefined>;
  upsertUserWordProgress(progress: InsertUserWordProgress): Promise<UserWordProgress>;
  getWordsForReview(userId: string): Promise<Array<VocabularyWord & { progress: UserWordProgress }>>;
  getLearnedWords(userId: string): Promise<Array<VocabularyWord & { progress: UserWordProgress }>>;
  
  // Study Sessions
  createStudySession(session: InsertStudySession): Promise<StudySession>;
  updateStudySession(id: string, updates: Partial<InsertStudySession>): Promise<StudySession>;
  
  // User Stats
  getUserStats(userId: string): Promise<UserStats | undefined>;
  upsertUserStats(stats: InsertUserStats): Promise<UserStats>;
  
  // Dashboard data
  getUserDashboardData(userId: string): Promise<{
    stats: UserStats;
    groupProgress: Array<VocabularyGroup & { progress: number; totalWords: number; learnedWords: number }>;
    wordsForReview: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db.insert(users).values(userData).returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Session store
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool: undefined, // Will use DATABASE_URL from environment
      createTableIfMissing: false, // Don't create table, sessions table already exists
      tableName: "sessions", // Use existing sessions table
      ttl: 7 * 24 * 60 * 60, // 7 days session TTL in seconds
    });
  }

  // Vocabulary Groups
  async createVocabularyGroup(group: InsertVocabularyGroup): Promise<VocabularyGroup> {
    const [newGroup] = await db.insert(vocabularyGroups).values(group).returning();
    return newGroup;
  }

  async getVocabularyGroups(): Promise<VocabularyGroup[]> {
    return await db.select().from(vocabularyGroups).orderBy(asc(vocabularyGroups.name));
  }

  async getVocabularyGroup(id: string): Promise<VocabularyGroup | undefined> {
    const [group] = await db.select().from(vocabularyGroups).where(eq(vocabularyGroups.id, id));
    return group;
  }

  async updateVocabularyGroup(id: string, updates: Partial<InsertVocabularyGroup>): Promise<VocabularyGroup> {
    const [updatedGroup] = await db
      .update(vocabularyGroups)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(vocabularyGroups.id, id))
      .returning();
    return updatedGroup;
  }

  async deleteVocabularyGroup(id: string): Promise<void> {
    await db.delete(vocabularyGroups).where(eq(vocabularyGroups.id, id));
  }

  // Vocabulary Words
  async createVocabularyWords(words: InsertVocabularyWord[]): Promise<VocabularyWord[]> {
    return await db.insert(vocabularyWords).values(words).returning();
  }

  async getWordsByGroup(groupId: string): Promise<VocabularyWord[]> {
    return await db
      .select()
      .from(vocabularyWords)
      .where(eq(vocabularyWords.groupId, groupId))
      .orderBy(asc(vocabularyWords.setNumber), asc(vocabularyWords.english));
  }

  async getWordsByGroupAndSet(groupId: string, setNumber: number): Promise<VocabularyWord[]> {
    return await db
      .select()
      .from(vocabularyWords)
      .where(and(eq(vocabularyWords.groupId, groupId), eq(vocabularyWords.setNumber, setNumber)))
      .orderBy(asc(vocabularyWords.english));
  }

  async getWord(id: string): Promise<VocabularyWord | undefined> {
    const [word] = await db.select().from(vocabularyWords).where(eq(vocabularyWords.id, id));
    return word;
  }

  // User Progress
  async getUserWordProgress(userId: string, wordId: string): Promise<UserWordProgress | undefined> {
    const [progress] = await db
      .select()
      .from(userWordProgress)
      .where(and(eq(userWordProgress.userId, userId), eq(userWordProgress.wordId, wordId)));
    return progress;
  }

  async upsertUserWordProgress(progress: InsertUserWordProgress): Promise<UserWordProgress> {
    const [result] = await db
      .insert(userWordProgress)
      .values(progress)
      .onConflictDoUpdate({
        target: [userWordProgress.userId, userWordProgress.wordId],
        set: {
          ...progress,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  async getWordsForReview(userId: string): Promise<Array<VocabularyWord & { progress: UserWordProgress }>> {
    const now = new Date();
    const results = await db
      .select({
        word: vocabularyWords,
        progress: userWordProgress,
      })
      .from(vocabularyWords)
      .innerJoin(userWordProgress, eq(vocabularyWords.id, userWordProgress.wordId))
      .where(
        and(
          eq(userWordProgress.userId, userId),
          lt(userWordProgress.nextReviewDate, now),
          eq(userWordProgress.isLearned, false)
        )
      )
      .orderBy(asc(userWordProgress.nextReviewDate));

    return results.map(r => ({ ...r.word, progress: r.progress }));
  }

  async getLearnedWords(userId: string): Promise<Array<VocabularyWord & { progress: UserWordProgress }>> {
    const results = await db
      .select({
        word: vocabularyWords,
        progress: userWordProgress,
      })
      .from(vocabularyWords)
      .innerJoin(userWordProgress, eq(vocabularyWords.id, userWordProgress.wordId))
      .where(and(eq(userWordProgress.userId, userId), eq(userWordProgress.isLearned, true)))
      .orderBy(desc(userWordProgress.learnedAt));

    return results.map(r => ({ ...r.word, progress: r.progress }));
  }

  // Study Sessions
  async createStudySession(session: InsertStudySession): Promise<StudySession> {
    const [newSession] = await db.insert(studySessions).values(session).returning();
    return newSession;
  }

  async updateStudySession(id: string, updates: Partial<InsertStudySession>): Promise<StudySession> {
    const [updatedSession] = await db
      .update(studySessions)
      .set(updates)
      .where(eq(studySessions.id, id))
      .returning();
    return updatedSession;
  }

  // User Stats
  async getUserStats(userId: string): Promise<UserStats | undefined> {
    const [stats] = await db.select().from(userStats).where(eq(userStats.userId, userId));
    return stats;
  }

  async upsertUserStats(stats: InsertUserStats): Promise<UserStats> {
    const [result] = await db
      .insert(userStats)
      .values(stats)
      .onConflictDoUpdate({
        target: userStats.userId,
        set: {
          ...stats,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  // Dashboard data
  async getUserDashboardData(userId: string): Promise<{
    stats: UserStats;
    groupProgress: Array<VocabularyGroup & { progress: number; totalWords: number; learnedWords: number }>;
    wordsForReview: number;
  }> {
    // Get or create user stats
    let stats = await this.getUserStats(userId);
    if (!stats) {
      stats = await this.upsertUserStats({ userId });
    }

    // Get vocabulary groups with progress
    const groups = await db.select().from(vocabularyGroups);
    const groupProgress = await Promise.all(
      groups.map(async (group) => {
        const totalWords = await db
          .select({ count: sql<number>`count(*)` })
          .from(vocabularyWords)
          .where(eq(vocabularyWords.groupId, group.id));

        const learnedWords = await db
          .select({ count: sql<number>`count(*)` })
          .from(userWordProgress)
          .innerJoin(vocabularyWords, eq(vocabularyWords.id, userWordProgress.wordId))
          .where(
            and(
              eq(userWordProgress.userId, userId),
              eq(userWordProgress.isLearned, true),
              eq(vocabularyWords.groupId, group.id)
            )
          );

        const total = totalWords[0]?.count || 0;
        const learned = learnedWords[0]?.count || 0;
        const progress = total > 0 ? Math.round((learned / total) * 100) : 0;

        return {
          ...group,
          totalWords: total,
          learnedWords: learned,
          progress,
        };
      })
    );

    // Get words for review count
    const now = new Date();
    const reviewCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(userWordProgress)
      .where(
        and(
          eq(userWordProgress.userId, userId),
          lt(userWordProgress.nextReviewDate, now),
          eq(userWordProgress.isLearned, false)
        )
      );

    return {
      stats,
      groupProgress,
      wordsForReview: reviewCount[0]?.count || 0,
    };
  }
}

export const storage = new DatabaseStorage();
