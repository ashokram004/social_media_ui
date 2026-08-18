import {
  APPEND_POSTS,
  REMOVE_POST,
  SET_POSTS,
  SET_POSTS_ERROR,
  SET_POSTS_LOADING,
  UPSERT_POST,
} from '../actions/postsActions'

const initialState = {
  list: [],
  byId: {},
  loading: false,
  error: null,
}

const normalizePost = (post) => ({
  ...post,
  id: Number(post.id),
  authorId: Number(post.authorId),
  likesCount: Number(post.likesCount || 0),
  sharesCount: Number(post.sharesCount || 0),
  commentsCount: Number(post.commentsCount || 0),
})

export default function postsReducer(state = initialState, action) {
  switch (action.type) {
    case SET_POSTS: {
      const posts = Array.isArray(action.payload) ? action.payload : []
      const normalizedPosts = posts.map(normalizePost)
      const nextById = {}

      normalizedPosts.forEach((post) => {
        nextById[post.id] = post
      })

      return {
        ...state,
        list: normalizedPosts,
        byId: nextById,
        error: null,
      }
    }

    case APPEND_POSTS: {
      const posts = Array.isArray(action.payload) ? action.payload : []
      const nextPosts = posts.map(normalizePost)
      const existingIds = new Set(state.list.map((post) => post.id))
      const filtered = nextPosts.filter((post) => !existingIds.has(post.id))
      const nextById = { ...state.byId }

      filtered.forEach((post) => {
        nextById[post.id] = post
      })

      return {
        ...state,
        list: [...state.list, ...filtered],
        byId: nextById,
        error: null,
      }
    }

    case UPSERT_POST: {
      const post = normalizePost(action.payload)
      const currentIndex = state.list.findIndex((item) => Number(item.id) === Number(post.id))
      const nextList = [...state.list]
      const nextById = { ...state.byId }

      if (currentIndex >= 0) {
        nextList[currentIndex] = post
      } else {
        nextList.unshift(post)
      }

      nextById[post.id] = post

      return {
        ...state,
        list: nextList,
        byId: nextById,
        error: null,
      }
    }

    case REMOVE_POST: {
      const id = Number(action.payload)
      const nextList = state.list.filter((post) => Number(post.id) !== id)
      const nextById = { ...state.byId }
      delete nextById[id]

      return {
        ...state,
        list: nextList,
        byId: nextById,
      }
    }

    case SET_POSTS_LOADING:
      return {
        ...state,
        loading: action.payload,
      }

    case SET_POSTS_ERROR:
      return {
        ...state,
        error: action.payload,
      }

    default:
      return state
  }
}
