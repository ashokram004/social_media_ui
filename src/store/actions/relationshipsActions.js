export const SET_FOLLOWING_IDS = 'relationships/SET_FOLLOWING_IDS'
export const SET_FOLLOWER_IDS = 'relationships/SET_FOLLOWER_IDS'
export const CLEAR_RELATIONSHIPS = 'relationships/CLEAR_RELATIONSHIPS'

export const setFollowingIds = (ids) => {
  localStorage.setItem('followingIds', JSON.stringify(ids))
  return { type: SET_FOLLOWING_IDS, payload: ids }
}

export const setFollowerIds = (ids) => {
  localStorage.setItem('followerIds', JSON.stringify(ids))
  return { type: SET_FOLLOWER_IDS, payload: ids }
}

export const clearRelationships = () => {
  localStorage.removeItem('followingIds')
  localStorage.removeItem('followerIds')
  return { type: CLEAR_RELATIONSHIPS }
}
