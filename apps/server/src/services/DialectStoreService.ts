import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  DialectExampleSentence,
  DialectGlossaryEntry,
  UserCorrectionRecord,
} from '@edith/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DATA_DIR = path.resolve(__dirname, '../data');
const SRC_DATA_DIR = path.resolve(__dirname, '../../src/data');
const DATA_DIR = fsSync.existsSync(DIST_DATA_DIR) ? DIST_DATA_DIR : SRC_DATA_DIR;
const GLOSSARY_PATH = path.join(DATA_DIR, 'batticaloa-glossary.json');
const EXAMPLES_PATH = path.join(DATA_DIR, 'batticaloa-examples.json');
const CORRECTIONS_PATH = path.join(DATA_DIR, 'corrections.local.json');

export class DialectStoreService {
  private glossaryCache: DialectGlossaryEntry[] | null = null;
  private examplesCache: DialectExampleSentence[] | null = null;
  private correctionsCache: UserCorrectionRecord[] | null = null;

  async getGlossary(): Promise<DialectGlossaryEntry[]> {
    if (this.glossaryCache) return this.glossaryCache;
    const raw = await fs.readFile(GLOSSARY_PATH, 'utf-8');
    this.glossaryCache = JSON.parse(raw) as DialectGlossaryEntry[];
    return this.glossaryCache;
  }

  async addGlossaryEntry(entry: Omit<DialectGlossaryEntry, 'id' | 'updatedAt'>): Promise<DialectGlossaryEntry> {
    const list = await this.getGlossary();
    const created: DialectGlossaryEntry = {
      ...entry,
      id: `gl-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    const next = [created, ...list];
    this.glossaryCache = next;
    await fs.writeFile(GLOSSARY_PATH, JSON.stringify(next, null, 2), 'utf-8');
    return created;
  }

  async getExamples(): Promise<DialectExampleSentence[]> {
    if (this.examplesCache) return this.examplesCache;
    const raw = await fs.readFile(EXAMPLES_PATH, 'utf-8');
    this.examplesCache = JSON.parse(raw) as DialectExampleSentence[];
    return this.examplesCache;
  }

  async getCorrections(): Promise<UserCorrectionRecord[]> {
    if (this.correctionsCache) return this.correctionsCache;
    try {
      const raw = await fs.readFile(CORRECTIONS_PATH, 'utf-8');
      this.correctionsCache = JSON.parse(raw) as UserCorrectionRecord[];
    } catch {
      this.correctionsCache = [];
    }
    return this.correctionsCache;
  }

  async addCorrection(
    record: Omit<UserCorrectionRecord, 'id' | 'createdAt'>
  ): Promise<UserCorrectionRecord> {
    const list = await this.getCorrections();
    const created: UserCorrectionRecord = {
      ...record,
      id: `corr-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const next = [created, ...list];
    this.correctionsCache = next;
    await fs.writeFile(CORRECTIONS_PATH, JSON.stringify(next, null, 2), 'utf-8');
    return created;
  }
}
