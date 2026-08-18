export const SET_POSTS = 'posts/SET_POSTS'
export const APPEND_POSTS = 'posts/APPEND_POSTS'
export const UPSERT_POST = 'posts/UPSERT_POST'
export const REMOVE_POST = 'posts/REMOVE_POST'
export const SET_POSTS_LOADING = 'posts/SET_POSTS_LOADING'
export const SET_POSTS_ERROR = 'posts/SET_POSTS_ERROR'

export const setPosts = (posts) => ({
  type: SET_POSTS,
  payload: Array.isArray(posts) ? posts : [],
})

export const appendPosts = (posts) => ({
  type: APPEND_POSTS,
  payload: Array.isArray(posts) ? posts : [],
})

export const upsertPost = (post) => ({
  type: UPSERT_POST,
  payload: post,
})

export const removePost = (postId) => ({
  type: REMOVE_POST,
  payload: postId,
})

export const setPostsLoading = (loading) => ({
  type: SET_POSTS_LOADING,
  payload: Boolean(loading),
})

export const setPostsError = (error) => ({
  type: SET_POSTS_ERROR,
  payload: error || null,
})
