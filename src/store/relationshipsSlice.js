import { createSlice } from '@reduxjs/toolkit'

const loadList = (key) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

const initialState = {
  followingIds: loadList('followingIds'),
  followerIds: loadList('followerIds'),
}

const relationshipsSlice = createSlice({
  name: 'relationships',
  initialState,
  reducers: {
    setFollowingIds(state, action) {
      state.followingIds = action.payload
      localStorage.setItem('followingIds', JSON.stringify(action.payload))
    },
    setFollowerIds(state, action) {
      state.followerIds = action.payload
      localStorage.setItem('followerIds', JSON.stringify(action.payload))
    },
    clearRelationships(state) {
      state.followingIds = []
      state.followerIds = []
      localStorage.removeItem('followingIds')
      localStorage.removeItem('followerIds')
    },
  },
})

export const { setFollowingIds, setFollowerIds, clearRelationships } = relationshipsSlice.actions
export default relationshipsSlice.reducer
