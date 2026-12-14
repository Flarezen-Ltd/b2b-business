import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface UiState {
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  hydrated: boolean;
}

export const UI_STORAGE_KEY = "portal:ui:v1";
const initialState: UiState = {
  sidebarCollapsed: false,
  mobileNavOpen: false,
  hydrated: false,
};

const slice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    hydrateUi(state, a: PayloadAction<Partial<Pick<UiState, "sidebarCollapsed">>>) {
      Object.assign(state, a.payload, { hydrated: true });
    },
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setMobileNav(state, a: PayloadAction<boolean>) {
      state.mobileNavOpen = a.payload;
    },
  },
});

export const { hydrateUi, toggleSidebar, setMobileNav } = slice.actions;
export const uiReducer = slice.reducer;
