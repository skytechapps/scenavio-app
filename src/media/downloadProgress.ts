import { create } from "zustand";

type DownloadStatus = { status: "downloading"; progress: number | null } | { status: "failed" };
type DownloadProgress = {
  active?: string;
  episodes: Record<string, DownloadStatus | undefined>;
  begin: (id: string) => boolean;
  update: (id: string, progress: number | null) => void;
  finish: (id: string) => void;
  fail: (id: string) => void;
};

/** In-memory state survives navigation, but never claims a download resumed after an app restart. */
export const useDownloadProgress = create<DownloadProgress>((set, get) => ({
  episodes: {},
  begin: (id) => {
    if (get().active) return false;
    set(state => ({ active: id, episodes: { ...state.episodes, [id]: { status: "downloading", progress: null } } }));
    return true;
  },
  update: (id, progress) => set(state => {
    if (state.active !== id) return state;
    const previous = state.episodes[id];
    const value = progress === null ? null : Math.max(0, Math.min(0.99, progress));
    return { episodes: { ...state.episodes, [id]: {
      status: "downloading",
      progress: value !== null && previous?.status === "downloading" && previous.progress !== null
        ? Math.max(previous.progress, value) : value,
    } } };
  }),
  finish: (id) => set(state => ({
    active: state.active === id ? undefined : state.active,
    episodes: { ...state.episodes, [id]: undefined },
  })),
  fail: (id) => set(state => ({
    active: state.active === id ? undefined : state.active,
    episodes: { ...state.episodes, [id]: { status: "failed" } },
  })),
}));
