import {
  CLEAR_RELATIONSHIPS,
  SET_FOLLOWER_IDS,
  SET_FOLLOWING_IDS,
} from '../actions/relationshipsActions'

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

export default function relationshipsReducer(state = initialState, action) {
  switch (action.type) {
    case SET_FOLLOWING_IDS:
      return {
        ...state,
        followingIds: action.payload,
      }
    case SET_FOLLOWER_IDS:
      return {
        ...state,
        followerIds: action.payload,
      }
    case CLEAR_RELATIONSHIPS:
      return {
        ...state,
        followingIds: [],
        followerIds: [],
      }
    default:
      return state
  }
}
