export const SET_USER = 'auth/SET_USER'
export const CLEAR_USER = 'auth/CLEAR_USER'

export const setUser = (user) => {
  if (user) {
    localStorage.setItem('loggedInUser', JSON.stringify(user))
  } else {
    localStorage.removeItem('loggedInUser')
  }

  return {
    type: SET_USER,
    payload: user,
  }
}

export const clearUser = () => {
  localStorage.removeItem('loggedInUser')
  return { type: CLEAR_USER }
}
