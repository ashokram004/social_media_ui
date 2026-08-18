import { configureStore } from '@reduxjs/toolkit'
import authReducer from './authSlice'
import profileReducer from './profileSlice'
import relationshipsReducer from './relationshipsSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    profile: profileReducer,
    relationships: relationshipsReducer,
  },
})
