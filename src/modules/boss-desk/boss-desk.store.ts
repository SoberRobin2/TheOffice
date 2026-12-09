import { create } from 'zustand';
import type {
  BossNoteRecord,
  BossTaskPriority,
  BossTaskRecord,
} from '../../shared/storage/db';
import {
  listBossNotes,
  listBossTasks,
  removeBossNote,
  removeBossTask,
  saveBossNote,
  saveBossTask,
} from './boss-desk.repository';
import {
  createBossNoteEntity,
  createBossTaskEntity,
  sortBossNotes,
  toggleBossNotePinEntity,
  toggleBossTaskEntity,
} from './boss-desk.service';

interface BossDeskStoreState {
  tasks: BossTaskRecord[];
  notes: BossNoteRecord[];
  hydrated: boolean;
  hydrate: () => Promise<void>;
  addTask: (title: string, priority?: BossTaskPriority) => Promise<BossTaskRecord>;
  toggleTask: (taskId: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  addNote: (title: string, content: string, pinned?: boolean) => Promise<BossNoteRecord>;
  toggleNotePin: (noteId: string) => Promise<void>;
  deleteNote: (noteId: string) => Promise<void>;
}

export const useBossDeskStore = create<BossDeskStoreState>((set, get) => ({
  tasks: [],
  notes: [],
  hydrated: false,

  hydrate: async () => {
    const [tasks, notes] = await Promise.all([listBossTasks(), listBossNotes()]);
    set({ tasks, notes: sortBossNotes(notes), hydrated: true });
  },

  addTask: async (title, priority = 'medium') => {
    const created = createBossTaskEntity(title, priority);
    await saveBossTask(created);
    set({ tasks: [created, ...get().tasks] });
    return created;
  },

  toggleTask: async (taskId) => {
    const existing = get().tasks.find((item) => item.id === taskId);
    if (!existing) return;
    const updated = toggleBossTaskEntity(existing);
    await saveBossTask(updated);
    set({ tasks: get().tasks.map((item) => (item.id === taskId ? updated : item)) });
  },

  deleteTask: async (taskId) => {
    await removeBossTask(taskId);
    set({ tasks: get().tasks.filter((item) => item.id !== taskId) });
  },

  addNote: async (title, content, pinned = false) => {
    const created = createBossNoteEntity(title, content, pinned);
    await saveBossNote(created);
    set({ notes: sortBossNotes([created, ...get().notes]) });
    return created;
  },

  toggleNotePin: async (noteId) => {
    const existing = get().notes.find((item) => item.id === noteId);
    if (!existing) return;
    const updated = toggleBossNotePinEntity(existing);
    await saveBossNote(updated);
    set({
      notes: sortBossNotes(get().notes.map((item) => (item.id === noteId ? updated : item))),
    });
  },

  deleteNote: async (noteId) => {
    await removeBossNote(noteId);
    set({ notes: get().notes.filter((item) => item.id !== noteId) });
  },
}));
