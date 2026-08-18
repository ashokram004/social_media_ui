import { CLEAR_SELECTED_PROFILE, SET_SELECTED_PROFILE } from '../actions/profileActions'

const initialState = {
  selectedProfile: null,
}

export default function profileReducer(state = initialState, action) {
  switch (action.type) {
    case SET_SELECTED_PROFILE:
      return {
        ...state,
        selectedProfile: action.payload,
      }
    case CLEAR_SELECTED_PROFILE:
      return {
        ...state,
        selectedProfile: null,
      }
    default:
      return state
  }
}
