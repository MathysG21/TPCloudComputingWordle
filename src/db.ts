import mongoose, { Schema, Document } from 'mongoose';

// Connection String (you can change it in your .env later for MongoDB Atlas)
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/wordle';

export async function initializeDatabase() {
  try {
    mongoose.set('strictQuery', false);
    await mongoose.connect(MONGODB_URI);
    console.log('? Connected to MongoDB');
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
  }
}

export interface PlayerStats {
  playerId: string;
  gamesPlayed: number;
  gamesWon: number;
  currentStreak: number;
  maxStreak: number;
  lastPlayedDate: string | null;
}

export interface GameRecord {
  playerId: string;
  date: string;
  solution: string;
  attempts: string[];
  won: boolean;
}

// Schemas
const playerSchema = new Schema<PlayerStats>({
  playerId: { type: String, required: true, unique: true },
  gamesPlayed: { type: Number, default: 0 },
  gamesWon: { type: Number, default: 0 },
  currentStreak: { type: Number, default: 0 },
  maxStreak: { type: Number, default: 0 },
  lastPlayedDate: { type: String, default: null },
}, { timestamps: true });

const gameSchema = new Schema<GameRecord>({
  playerId: { type: String, required: true, index: true },
  date: { type: String, required: true, index: true },
  solution: { type: String, required: true },
  attempts: { type: [String], required: true },
  won: { type: Boolean, required: true },
}, { timestamps: true });

// Create a unique composite index for games
gameSchema.index({ playerId: 1, date: 1 }, { unique: true });

// Models
export const Player = mongoose.model<PlayerStats>('Player', playerSchema);
export const Game = mongoose.model<GameRecord>('Game', gameSchema);

// DB functions (now asynchronous)
export async function getPlayerStats(playerId: string): Promise<PlayerStats | null> {
  const result = await Player.findOne({ playerId }).lean();
  if (!result) return null;
  
  // Return typed object without mongoose extras
  return {
    playerId: result.playerId,
    gamesPlayed: result.gamesPlayed,
    gamesWon: result.gamesWon,
    currentStreak: result.currentStreak,
    maxStreak: result.maxStreak,
    lastPlayedDate: result.lastPlayedDate
  };
}

export async function createOrUpdatePlayerStats(playerId: string, stats: Partial<PlayerStats>) {
  await Player.findOneAndUpdate(
    { playerId },
    { $set: stats },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

export async function saveGameRecord(record: GameRecord) {
  await Game.findOneAndUpdate(
    { playerId: record.playerId, date: record.date },
    { $set: record },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

export async function getGameRecord(playerId: string, date: string): Promise<GameRecord | null> {
  const result = await Game.findOne({ playerId, date }).lean();
  if (!result) return null;

  return {
    playerId: result.playerId,
    date: result.date,
    solution: result.solution,
    attempts: result.attempts,
    won: result.won
  };
}
