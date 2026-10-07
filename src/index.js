/**
 * MediSim — Global Zustand Store
 * ================================
 * Three slices:
 *   authStore   — user session, profile
 *   simStore    — active simulation state
 *   uiStore     — modals, panels, loading states
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import supabase from "../src/lib/supabase/client.js";

// ─── Auth Store ───────────────────────────────────────────────────────
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      session: null,
      isLoading: true,

      setSession: (session) =>
        set({ session, user: session?.user ?? null, isLoading: false }),

      setProfile: (profile) => set({ profile }),

      signOut: async () => {
        await supabase.auth.signOut();
        set({ user: null, profile: null, session: null });
      },

      loadProfile: async (userId) => {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .single();
        if (data) set({ profile: data });
      },
    }),
    {
      name: "medisim-auth",
      partialize: (s) => ({ user: s.user, profile: s.profile }),
    }
  )
);

// ─── Simulation Store ─────────────────────────────────────────────────
export const useSimStore = create((set, get) => ({
  // Active session
  sessionId: null,
  patientData: null,
  currentStage: "chief_complaint",
  history: [],           // [{role, content, type, timestamp}]
  isStreaming: false,
  streamingText: "",

  // UI state
  activePanel: "chat",   // "chat" | "vitals" | "ecg" | "findings" | "reports" | "radiology"
  revealedAssets: [],    // track what student has unlocked
  investigationsOrdered: [],
  hintsUsed: 0,
  stageSuggestion: null,

  // Initialize simulation
  startSim: (sessionId, patientData) =>
    set({
      sessionId,
      patientData,
      currentStage: "chief_complaint",
      history: [],
      revealedAssets: [],
      investigationsOrdered: [],
      hintsUsed: 0,
      activePanel: "chat",
    }),

  // Add message to history
  addMessage: (msg) =>
    set((s) => ({
      history: [
        ...s.history,
        { ...msg, timestamp: new Date().toISOString() },
      ],
    })),

  // Streaming tokens
  startStreaming: () => set({ isStreaming: true, streamingText: "" }),
  appendToken: (token) =>
    set((s) => ({ streamingText: s.streamingText + token })),
  finishStreaming: (fullText) =>
    set((s) => ({
      isStreaming: false,
      streamingText: "",
      history: [
        ...s.history,
        {
          role: "assistant",
          content: fullText,
          type: "patient_response",
          timestamp: new Date().toISOString(),
        },
      ],
    })),

  // Stage management
  setStage: (stage) => set({ currentStage: stage }),
  setStageSuggestion: (suggestion) => set({ stageSuggestion: suggestion }),

  // Panel management
  setPanel: (panel) => set({ activePanel: panel }),

  // Assets
  revealAsset: (assetType) =>
    set((s) => ({
      revealedAssets: s.revealedAssets.includes(assetType)
        ? s.revealedAssets
        : [...s.revealedAssets, assetType],
    })),

  addInvestigation: (type) =>
    set((s) => ({
      investigationsOrdered: s.investigationsOrdered.includes(type)
        ? s.investigationsOrdered
        : [...s.investigationsOrdered, type],
    })),

  // Reset
  resetSim: () =>
    set({
      sessionId: null,
      patientData: null,
      currentStage: "chief_complaint",
      history: [],
      isStreaming: false,
      streamingText: "",
      activePanel: "chat",
      revealedAssets: [],
      investigationsOrdered: [],
      hintsUsed: 0,
      stageSuggestion: null,
    }),
}));

// ─── UI Store ─────────────────────────────────────────────────────────
export const useUIStore = create((set) => ({
  // Global loading
  isLoading: false,
  loadingMessage: "",

  // Modals
  diagnosisModalOpen: false,
  evaluationModalOpen: false,
  hintsModalOpen: false,

  // Mobile
  mobileMenuOpen: false,
  mobilePanelOpen: false,

  setLoading: (loading, message = "") =>
    set({ isLoading: loading, loadingMessage: message }),

  openDiagnosisModal: () => set({ diagnosisModalOpen: true }),
  closeDiagnosisModal: () => set({ diagnosisModalOpen: false }),

  openEvaluationModal: () => set({ evaluationModalOpen: true }),
  closeEvaluationModal: () => set({ evaluationModalOpen: false }),

  toggleMobileMenu: () =>
    set((s) => ({ mobileMenuOpen: !s.mobileMenuOpen })),

  toggleMobilePanel: () =>
    set((s) => ({ mobilePanelOpen: !s.mobilePanelOpen })),
}));