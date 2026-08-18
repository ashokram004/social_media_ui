import { createApiClient } from './axios'

const userApi = createApiClient('http://localhost:8081')

export const registerUser = (payload) => userApi.post('/api/users/register', payload)
export const loginUser = (payload) => userApi.post('/api/users/login', payload)
export const getUserByUsername = (username) => userApi.get(`/api/users/by-username/${username}`)
export const getUserById = (id) => userApi.get(`/api/users/${id}`)
export const updateUserProfile = (id, payload) => userApi.put(`/api/users/${id}`, payload)
export const getFollowers = (id) => userApi.get(`/api/users/${id}/followers`)
export const getFollowing = (id) => userApi.get(`/api/users/${id}/following`)
export const followUser = (id, targetId) => userApi.post(`/api/users/${id}/follow/${targetId}`)
export const unfollowUser = (id, targetId) => userApi.post(`/api/users/${id}/unfollow/${targetId}`)

export const getUsers = () => userApi.get('/api/users/all')

export const searchUsers = (query = '') =>
  userApi.get('/api/users/search', {
    params: query ? { query } : {},
  })
