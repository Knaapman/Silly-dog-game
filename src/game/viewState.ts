import { create } from 'zustand';

// Keep the viewport snapshot independent of the renderer. Menu ownership is
// decided when the player opens a book, before the next camera update.
export const useViews = create<{ split: boolean; slots: number[]; groups: number[][] }>(() => ({
  split: false, slots: [], groups: []
}));
