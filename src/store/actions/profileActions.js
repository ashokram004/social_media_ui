export const SET_SELECTED_PROFILE = 'profile/SET_SELECTED_PROFILE'
export const CLEAR_SELECTED_PROFILE = 'profile/CLEAR_SELECTED_PROFILE'

export const setSelectedProfile = (profile) => ({
  type: SET_SELECTED_PROFILE,
  payload: profile,
})

export const clearSelectedProfile = () => ({
  type: CLEAR_SELECTED_PROFILE,
})
