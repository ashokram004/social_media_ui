import { createApiClient } from './axios'

const postApi = createApiClient('http://localhost:8080')

export const getPosts = () => postApi.get('/api/posts')
export const getPostById = (id) => postApi.get(`/api/posts/${id}`)
export const getPostsByUser = (authorId) =>
  postApi.get('/api/posts', {
    params: { authorId },
  })
export const createPost = (payload) => postApi.post('/api/posts', payload)
export const updatePost = (id, payload) => postApi.put(`/api/posts/${id}`, payload)
export const deletePost = (id) => postApi.delete(`/api/posts/${id}`)
export const likePost = (postId) => postApi.post(`/api/posts/${postId}/like`)
export const getLikes = (postId) => postApi.get(`/api/posts/${postId}/likes`)
export const sharePost = (postId) => postApi.post(`/api/posts/${postId}/share`)
export const addComment = (postId, payload) =>
  postApi.post(`/api/posts/${postId}/comments`, payload)
export const getComments = (postId) => postApi.get(`/api/posts/${postId}/comments`)
export const searchPosts = (query) =>
  postApi.get('/api/posts/search', {
    params: { query },
  })
