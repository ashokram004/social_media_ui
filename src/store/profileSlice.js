import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  selectedProfile: null,
}

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setSelectedProfile(state, action) {
      state.selectedProfile = action.payload
    },
    clearSelectedProfile(state) {
      state.selectedProfile = null
    },
  },
})

export const { setSelectedProfile, clearSelectedProfile } = profileSlice.actions
export default profileSlice.reducer
