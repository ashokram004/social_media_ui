import {
  CLEAR_SELECTED_PROFILE_ID,
  REMOVE_USER,
  SET_SELECTED_PROFILE_ID,
  SET_USERS,
  UPSERT_USER,
} from '../actions/usersActions'

const initialState = {
  byId: {},
  allIds: [],
  selectedProfileId: null,
  selectedProfile: null,
}

const ensureNumericId = (value) => {
  if (value === null || value === undefined || value === '') {
    return null
  }

  return Number(value)
}

export default function usersReducer(state = initialState, action) {
  switch (action.type) {
    case SET_USERS: {
      const users = Array.isArray(action.payload) ? action.payload : []
      const nextById = {}
      const nextAllIds = []

      users.forEach((user) => {
        const id = ensureNumericId(user?.id)
        if (!id) {
          return
        }

        nextById[id] = user
        nextAllIds.push(id)
      })

      return {
        ...state,
        byId: nextById,
        allIds: nextAllIds,
      }
    }

    case UPSERT_USER: {
      const user = action.payload
      if (!user?.id) {
        return state
      }

      const id = ensureNumericId(user.id)
      if (!id) {
        return state
      }

      const nextById = { ...state.byId, [id]: user }
      const nextAllIds = state.allIds.includes(id) ? state.allIds : [...state.allIds, id]

      return {
        ...state,
        byId: nextById,
        allIds: nextAllIds,
      }
    }

    case REMOVE_USER: {
      const id = ensureNumericId(action.payload)
      if (!id) {
        return state
      }

      const nextById = { ...state.byId }
      delete nextById[id]

      const nextAllIds = state.allIds.filter((itemId) => itemId !== id)
      const nextSelectedProfileId = state.selectedProfileId === id ? null : state.selectedProfileId
      const nextSelectedProfile = nextSelectedProfileId ? nextById[nextSelectedProfileId] || null : null

      return {
        ...state,
        byId: nextById,
        allIds: nextAllIds,
        selectedProfileId: nextSelectedProfileId,
        selectedProfile: nextSelectedProfile,
      }
    }

    case SET_SELECTED_PROFILE_ID: {
      const id = ensureNumericId(action.payload)
      return {
        ...state,
        selectedProfileId: id,
        selectedProfile: id ? state.byId[id] || null : null,
      }
    }

    case CLEAR_SELECTED_PROFILE_ID:
      return {
        ...state,
        selectedProfileId: null,
        selectedProfile: null,
      }

    default:
      return state
  }
}
