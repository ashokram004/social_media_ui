import { CLEAR_USER, SET_USER } from '../actions/authActions'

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

export default function authReducer(state = initialState, action) {
  switch (action.type) {
    case SET_USER:
      return {
        ...state,
        user: action.payload,
      }
    case CLEAR_USER:
      return {
        ...state,
        user: null,
      }
    default:
      return state
  }
}
