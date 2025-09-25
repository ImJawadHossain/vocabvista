import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import {
  insertVocabularyGroupSchema,
  insertVocabularyWordSchema,
  insertUserWordProgressSchema,
} from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import csvParser from "csv-parser";
import { Readable } from "stream";

const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup traditional authentication (Blueprint integration: javascript_auth_all_persistance)
  setupAuth(app);

  // Middleware for protected routes
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Authentication required" });
    }
    next();
  };

  // Dashboard data
  app.get('/api/dashboard', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const dashboardData = await storage.getUserDashboardData(userId);
      res.json(dashboardData);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      res.status(500).json({ message: "Failed to fetch dashboard data" });
    }
  });

  // Vocabulary Groups
  app.get('/api/vocabulary-groups', requireAuth, async (req, res) => {
    try {
      const groups = await storage.getVocabularyGroups();
      res.json(groups);
    } catch (error) {
      console.error("Error fetching vocabulary groups:", error);
      res.status(500).json({ message: "Failed to fetch vocabulary groups" });
    }
  });

  app.post('/api/vocabulary-groups', requireAuth, async (req, res) => {
    try {
      const validatedData = insertVocabularyGroupSchema.parse(req.body);
      const group = await storage.createVocabularyGroup(validatedData);
      res.json(group);
    } catch (error) {
      console.error("Error creating vocabulary group:", error);
      res.status(400).json({ message: "Failed to create vocabulary group" });
    }
  });

  app.get('/api/vocabulary-groups/:id', requireAuth, async (req, res) => {
    try {
      const group = await storage.getVocabularyGroup(req.params.id);
      if (!group) {
        return res.status(404).json({ message: "Vocabulary group not found" });
      }
      res.json(group);
    } catch (error) {
      console.error("Error fetching vocabulary group:", error);
      res.status(500).json({ message: "Failed to fetch vocabulary group" });
    }
  });

  app.delete('/api/vocabulary-groups/:id', requireAuth, async (req, res) => {
    try {
      await storage.deleteVocabularyGroup(req.params.id);
      res.json({ message: "Vocabulary group deleted successfully" });
    } catch (error) {
      console.error("Error deleting vocabulary group:", error);
      res.status(500).json({ message: "Failed to delete vocabulary group" });
    }
  });

  // Vocabulary Words
  app.get('/api/vocabulary-groups/:groupId/words', requireAuth, async (req, res) => {
    try {
      const words = await storage.getWordsByGroup(req.params.groupId);
      res.json(words);
    } catch (error) {
      console.error("Error fetching vocabulary words:", error);
      res.status(500).json({ message: "Failed to fetch vocabulary words" });
    }
  });

  app.get('/api/vocabulary-groups/:groupId/sets/:setNumber', requireAuth, async (req: any, res) => {
    try {
      const { groupId, setNumber } = req.params;
      const userId = req.user.id;
      
      // Get all words in the set
      const allWords = await storage.getWordsByGroupAndSet(groupId, parseInt(setNumber));
      
      // Get user's learned words to filter them out
      const learnedWords = await storage.getLearnedWords(userId);
      const learnedWordIds = new Set(learnedWords.map(w => w.id));
      
      // Filter out learned words
      const wordsToStudy = allWords.filter(word => !learnedWordIds.has(word.id));
      
      res.json(wordsToStudy);
    } catch (error) {
      console.error("Error fetching study set:", error);
      res.status(500).json({ message: "Failed to fetch study set" });
    }
  });

  // Bulk upload CSV
  app.post('/api/vocabulary-groups/:groupId/upload-csv', requireAuth, upload.single('csv'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No CSV file provided" });
      }

      const { groupId } = req.params;
      const csvData: any[] = [];
      
      // Parse CSV
      const stream = Readable.from(req.file.buffer);
      await new Promise((resolve, reject) => {
        stream
          .pipe(csvParser())
          .on('data', (data) => csvData.push(data))
          .on('end', resolve)
          .on('error', reject);
      });

      // Validate and process CSV data
      const words: any[] = [];
      let setNumber = 1;
      let wordCount = 0;

      for (const row of csvData) {
        if (wordCount > 0 && wordCount % 20 === 0) {
          setNumber++;
        }

        const word = {
          groupId,
          english: row.English || row.english,
          bangla: row.Bangla || row.bangla,
          definition: row.Definition || row.definition,
          exampleSentence: row.Example || row.example || row.exampleSentence,
          setNumber,
        };

        // Validate word data
        insertVocabularyWordSchema.parse(word);
        words.push(word);
        wordCount++;
      }

      // Insert words into database
      const createdWords = await storage.createVocabularyWords(words);
      
      res.json({
        message: "CSV uploaded successfully",
        wordsCreated: createdWords.length,
        setsCreated: setNumber,
      });
    } catch (error) {
      console.error("Error uploading CSV:", error);
      res.status(400).json({ message: "Failed to upload CSV" });
    }
  });

  // User Progress
  app.get('/api/user/progress/:wordId', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const progress = await storage.getUserWordProgress(userId, req.params.wordId);
      res.json(progress);
    } catch (error) {
      console.error("Error fetching user progress:", error);
      res.status(500).json({ message: "Failed to fetch user progress" });
    }
  });

  app.post('/api/user/progress', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const progressData = { ...req.body, userId };
      const validatedData = insertUserWordProgressSchema.parse(progressData);
      const progress = await storage.upsertUserWordProgress(validatedData);
      res.json(progress);
    } catch (error) {
      console.error("Error updating user progress:", error);
      res.status(400).json({ message: "Failed to update user progress" });
    }
  });

  // Review system
  app.get('/api/user/review', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const words = await storage.getWordsForReview(userId);
      res.json(words);
    } catch (error) {
      console.error("Error fetching review words:", error);
      res.status(500).json({ message: "Failed to fetch review words" });
    }
  });

  // Learned words
  app.get('/api/user/learned', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const words = await storage.getLearnedWords(userId);
      res.json(words);
    } catch (error) {
      console.error("Error fetching learned words:", error);
      res.status(500).json({ message: "Failed to fetch learned words" });
    }
  });

  // Mark word as learned
  app.post('/api/user/learn/:wordId', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { wordId } = req.params;
      
      const progressData = {
        userId,
        wordId,
        isLearned: true,
        learnedAt: new Date(),
        reviewLevel: 0,
        nextReviewDate: null,
      };

      const progress = await storage.upsertUserWordProgress(progressData);
      
      // Update user stats
      const currentStats = await storage.getUserStats(userId);
      if (currentStats) {
        await storage.upsertUserStats({
          ...currentStats,
          totalWordsLearned: (currentStats.totalWordsLearned || 0) + 1,
          lastStudyDate: new Date(),
        });
      }

      res.json(progress);
    } catch (error) {
      console.error("Error marking word as learned:", error);
      res.status(500).json({ message: "Failed to mark word as learned" });
    }
  });

  // Unlearn a word (remove from learned status)
  app.delete('/api/user/learn/:wordId', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { wordId } = req.params;
      
      // Check if word is currently learned
      const currentProgress = await storage.getUserWordProgress(userId, wordId);
      if (!currentProgress || !currentProgress.isLearned) {
        return res.status(400).json({ message: "Word is not currently learned" });
      }

      const progressData = {
        userId,
        wordId,
        isLearned: false,
        learnedAt: null,
        reviewLevel: 0,
        nextReviewDate: null,
      };

      const progress = await storage.upsertUserWordProgress(progressData);
      
      // Update user stats (decrease learned count)
      const currentStats = await storage.getUserStats(userId);
      if (currentStats && (currentStats.totalWordsLearned || 0) > 0) {
        await storage.upsertUserStats({
          ...currentStats,
          totalWordsLearned: Math.max((currentStats.totalWordsLearned || 0) - 1, 0),
          lastStudyDate: new Date(),
        });
      }

      res.json(progress);
    } catch (error) {
      console.error("Error unmarking word as learned:", error);
      res.status(500).json({ message: "Failed to unlearn word" });
    }
  });

  // Study sessions
  app.post('/api/study-sessions', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const sessionData = { ...req.body, userId };
      const session = await storage.createStudySession(sessionData);
      res.json(session);
    } catch (error) {
      console.error("Error creating study session:", error);
      res.status(400).json({ message: "Failed to create study session" });
    }
  });

  app.patch('/api/study-sessions/:id', requireAuth, async (req, res) => {
    try {
      const updatedSession = await storage.updateStudySession(req.params.id, req.body);
      res.json(updatedSession);
    } catch (error) {
      console.error("Error updating study session:", error);
      res.status(400).json({ message: "Failed to update study session" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
