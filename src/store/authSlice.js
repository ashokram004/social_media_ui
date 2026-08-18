import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  user: (() => {
    try {
      const storedUser = localStorage.getItem('loggedInUser')
      return storedUser ? JSON.parse(storedUser) : null
    } catch {
      return null
    }
  })(),
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload
      if (state.user) {
        localStorage.setItem('loggedInUser', JSON.stringify(state.user))
      } else {
        localStorage.removeItem('loggedInUser')
      }
    },
    clearUser(state) {
      state.user = null
      localStorage.removeItem('loggedInUser')
    },
  },
})

export const { setUser, clearUser } = authSlice.actions
export default authSlice.reducer
