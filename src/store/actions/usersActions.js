export const SET_USERS = 'users/SET_USERS'
export const UPSERT_USER = 'users/UPSERT_USER'
export const REMOVE_USER = 'users/REMOVE_USER'
export const SET_SELECTED_PROFILE_ID = 'users/SET_SELECTED_PROFILE_ID'
export const CLEAR_SELECTED_PROFILE_ID = 'users/CLEAR_SELECTED_PROFILE_ID'

export const setUsers = (users) => ({
  type: SET_USERS,
  payload: Array.isArray(users) ? users : [],
})

export const upsertUser = (user) => ({
  type: UPSERT_USER,
  payload: user,
})

export const removeUser = (userId) => ({
  type: REMOVE_USER,
  payload: userId,
})

export const setSelectedProfileId = (id) => ({
  type: SET_SELECTED_PROFILE_ID,
  payload: id,
})

export const clearSelectedProfileId = () => ({
  type: CLEAR_SELECTED_PROFILE_ID,
})
