import { combineReducers, createStore } from 'redux'
import authReducer from './reducers/authReducer'
import profileReducer from './reducers/profileReducer'
import relationshipsReducer from './reducers/relationshipsReducer'
import usersReducer from './reducers/usersReducer'
import postsReducer from './reducers/postsReducer'

const rootReducer = combineReducers({
  auth: authReducer,
  profile: profileReducer,
  relationships: relationshipsReducer,
  users: usersReducer,
  posts: postsReducer,
})

export const store = createStore(rootReducer)
