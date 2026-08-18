import { useEffect, useRef, useState } from 'react'
import {
  addComment,
  deletePost,
  getComments,
  getLikes,
  getPostsByUser,
  likePost,
  sharePost,
  updatePost,
} from '../api/postApi'
import { getFollowers, getFollowing, getUsers } from '../api/userApi'

function ProfilePage({
  currentUser,
  displayUser,
  onBack,
  onOpenSearch,
  onOpenProfile,
  onLogout,
  onUpdateProfile,
  onFollowToggle,
  isFollowing,
  isFollowedBy,
  isFollowingUser,
  isFollowedByUser,
}) {
  const [posts, setPosts] = useState([])
  const [loadingPosts, setLoadingPosts] = useState(false)
  const [commentsByPost, setCommentsByPost] = useState({})
  const [commentDrafts, setCommentDrafts] = useState({})
  const [likesByPost, setLikesByPost] = useState({})
  const [userMap, setUserMap] = useState({})
  const [selectedLikesPost, setSelectedLikesPost] = useState(null)
  const [relationshipList, setRelationshipList] = useState(null)
  const [followersUsers, setFollowersUsers] = useState([])
  const [followingUsers, setFollowingUsers] = useState([])
  const [loadingRelationships, setLoadingRelationships] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    displayName: '',
    username: '',
    email: '',
    password: '',
  })
  const [openPostMenuId, setOpenPostMenuId] = useState(null)
  const [editingPostId, setEditingPostId] = useState(null)
  const [editDraft, setEditDraft] = useState({ content: '', imageUrl: '' })
  const lastFetchedRelationshipUserId = useRef(null)

  const activeUser = displayUser || currentUser
  const isOwnProfile = Number(activeUser?.id) === Number(currentUser?.id)
  const postIds = posts.map((post) => Number(post.id)).join(',')

  const updatePostMetrics = (postId, metrics) => {
    setPosts((currentPosts) =>
      currentPosts.map((post) => {
        if (Number(post.id) !== Number(postId)) {
          return post
        }

        return {
          ...post,
          likesCount: Math.max(0, Number(post.likesCount || 0) + (metrics.likes || 0)),
          sharesCount: Math.max(0, Number(post.sharesCount || 0) + (metrics.shares || 0)),
          commentsCount: Math.max(0, Number(post.commentsCount || 0) + (metrics.comments || 0)),
        }
      }),
    )
  }

  useEffect(() => {
    setFormData({
      displayName: activeUser?.displayName || '',
      username: activeUser?.username || '',
      email: activeUser?.email || '',
      password: '',
    })
  }, [activeUser?.id, activeUser?.displayName, activeUser?.username, activeUser?.email])

  const fetchRelationships = async () => {
    if (!activeUser?.id) {
      setFollowersUsers([])
      setFollowingUsers([])
      return
    }

    setLoadingRelationships(true)

    try {
      const [followersResponse, followingResponse] = await Promise.all([
        getFollowers(activeUser.id),
        getFollowing(activeUser.id),
      ])

      setFollowersUsers(followersResponse?.data || [])
      setFollowingUsers(followingResponse?.data || [])
    } catch (error) {
      setFollowersUsers([])
      setFollowingUsers([])
    } finally {
      setLoadingRelationships(false)
    }
  }

  useEffect(() => {
    const fetchUsersAndPosts = async () => {
      if (!activeUser?.id) {
        setPosts([])
        setUserMap({})
        return
      }

      setLoadingPosts(true)

      try {
        const [usersResponse, postsResponse] = await Promise.all([
          getUsers(),
          getPostsByUser(activeUser.id),
        ])

        const nextUserMap = {}
        ;(usersResponse?.data || []).forEach((person) => {
          nextUserMap[Number(person.id)] = person
        })

        const sortedPosts = [...(postsResponse?.data || [])].sort((a, b) => {
          return (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0)
        })

        setUserMap(nextUserMap)
        setPosts(sortedPosts)
      } catch (error) {
        setUserMap({})
        setPosts([])
      } finally {
        setLoadingPosts(false)
      }
    }

    fetchUsersAndPosts()
  }, [activeUser?.id])

  useEffect(() => {
    if (!activeUser?.id) {
      return
    }

    if (lastFetchedRelationshipUserId.current === Number(activeUser.id)) {
      return
    }

    lastFetchedRelationshipUserId.current = Number(activeUser.id)
    fetchRelationships()
  }, [activeUser?.id])

  useEffect(() => {
    if (!posts.length) {
      setCommentsByPost({})
      setLikesByPost({})
      return
    }

    const loadCommentsForPosts = async () => {
      try {
        const results = await Promise.all(
          posts.map(async (post) => {
            try {
              const response = await getComments(post.id)
              return [post.id, response?.data || []]
            } catch (error) {
              return [post.id, []]
            }
          }),
        )

        const mergedComments = {}
        results.forEach(([postId, comments]) => {
          mergedComments[postId] = comments
        })

        setCommentsByPost(mergedComments)
      } catch (error) {
        setCommentsByPost({})
      }
    }

    loadCommentsForPosts()
  }, [postIds])

  const openLikesModal = async (postId) => {
    if (!postId) {
      return
    }

    try {
      const response = await getLikes(postId)
      setLikesByPost((currentLikes) => ({
        ...currentLikes,
        [postId]: response?.data || [],
      }))
      setSelectedLikesPost(postId)
    } catch (error) {
      console.error('Load likes failed:', error)
    }
  }

  const handleLike = async (post) => {
    if (!post?.id) {
      return
    }

    const currentLiked = Boolean(post.likedByMe)
    const nextLiked = !currentLiked
    const baseCount = Number(post.likesCount || 0)

    setPosts((currentPosts) =>
      currentPosts.map((item) => {
        if (Number(item.id) !== Number(post.id)) {
          return item
        }

        return {
          ...item,
          likedByMe: nextLiked,
          likesCount: Math.max(0, baseCount + (nextLiked ? 1 : -1)),
        }
      }),
    )

    try {
      const response = await likePost(post.id)
      const backendLiked = Boolean(response?.data?.liked)

      if (backendLiked !== nextLiked) {
        setPosts((currentPosts) =>
          currentPosts.map((item) => {
            if (Number(item.id) !== Number(post.id)) {
              return item
            }

            return {
              ...item,
              likedByMe: backendLiked,
              likesCount: Math.max(0, baseCount + (backendLiked ? 1 : -1)),
            }
          }),
        )
      }

      if (selectedLikesPost === Number(post.id)) {
        await openLikesModal(post.id)
      }
    } catch (error) {
      setPosts((currentPosts) =>
        currentPosts.map((item) => {
          if (Number(item.id) !== Number(post.id)) {
            return item
          }

          return {
            ...item,
            likedByMe: currentLiked,
            likesCount: baseCount,
          }
        }),
      )
      console.error('Profile like failed:', error)
    }
  }

  const handleAddComment = async (postId) => {
    const content = (commentDrafts[postId] || '').trim()
    if (!postId || !content) {
      return
    }

    try {
      const response = await addComment(postId, { content })
      const createdComment = response?.data || {
        id: Date.now(),
        postId,
        authorId: currentUser?.id,
        authorName: currentUser?.displayName || currentUser?.username || 'You',
        content,
        createdAt: new Date().toISOString(),
      }

      setCommentsByPost((currentComments) => ({
        ...currentComments,
        [postId]: [...(currentComments[postId] || []), createdComment],
      }))

      setCommentDrafts((currentDrafts) => ({ ...currentDrafts, [postId]: '' }))
      updatePostMetrics(postId, { comments: 1 })
    } catch (error) {
      console.error('Profile comment failed:', error)
    }
  }

  const startEditPost = (post) => {
    setEditingPostId(Number(post.id))
    setEditDraft({
      content: post.content || '',
      imageUrl: post.imageUrl || '',
    })
    setOpenPostMenuId(null)
  }

  const handleDeletePost = async (postId) => {
    if (!postId) {
      return
    }

    try {
      await deletePost(postId)
      setPosts((currentPosts) =>
        [...currentPosts]
          .filter((post) => Number(post.id) !== Number(postId))
          .sort((a, b) => (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0)),
      )
      setCommentsByPost((currentComments) => {
        const nextComments = { ...currentComments }
        delete nextComments[postId]
        return nextComments
      })
      if (editingPostId === Number(postId)) {
        setEditingPostId(null)
        setEditDraft({ content: '', imageUrl: '' })
      }
      setOpenPostMenuId(null)
    } catch (error) {
      console.error('Delete post failed:', error)
    }
  }

  const handleUpdatePost = async (postId) => {
    if (!postId) {
      return
    }

    const nextContent = editDraft.content.trim()
    const nextImageUrl = editDraft.imageUrl.trim()

    if (!nextContent && !nextImageUrl) {
      return
    }

    try {
      const response = await updatePost(postId, {
        content: nextContent,
        imageUrl: nextImageUrl,
      })

      const updatedPost = response?.data || {
        content: nextContent,
        imageUrl: nextImageUrl,
      }

      setPosts((currentPosts) =>
        [...currentPosts]
          .map((post) => {
            if (Number(post.id) !== Number(postId)) {
              return post
            }

            return {
              ...post,
              ...updatedPost,
              content: updatedPost.content ?? post.content,
              imageUrl: updatedPost.imageUrl ?? post.imageUrl,
            }
          })
          .sort((a, b) => (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0)),
      )

      setEditingPostId(null)
      setEditDraft({ content: '', imageUrl: '' })
      setOpenPostMenuId(null)
    } catch (error) {
      console.error('Update post failed:', error)
    }
  }

  return (
    <div className="profile-page">
      <header className="topbar profile-topbar">
        <div className="brand-row">
          <div className="brand-mark">S</div>
          <span>SocialLoop</span>
        </div>

        <nav className="main-nav">
          <button type="button" className="nav-link" onClick={() => onBack('home')}>
            Home
          </button>
          <button type="button" className="nav-link" onClick={() => onBack('search')}>
            Search
          </button>
        </nav>

        <div className="user-menu">
          <button type="button" className="user-profile-button" onClick={() => onOpenProfile?.(currentUser)}>
            {currentUser?.displayName || currentUser?.username || 'User'}
          </button>
          <button type="button" onClick={onLogout} className="secondary-btn">
            Logout
          </button>
        </div>
      </header>

      <main className="profile-layout">
        <section className="profile-header-card">
          <div className="profile-cover" />
          <div className="profile-header-row">
            <div className="avatar large">
              {(activeUser?.displayName || activeUser?.username || 'U').slice(0, 2).toUpperCase()}
            </div>
            <div className="profile-meta">
              <h1>{activeUser?.displayName || activeUser?.username || 'User'}</h1>
              <p>@{activeUser?.username || 'user'}</p>
            </div>

            {isOwnProfile ? (
              <>
                <button type="button" className="primary-btn" onClick={() => setIsEditing(true)}>
                  Edit profile
                </button>
                <button type="button" className="primary-btn" onClick={() => onOpenSearch()}>
                  Search users
                </button>
              </>
            ) : (
              <button
                type="button"
                className={isFollowing ? 'secondary-btn' : 'primary-btn'}
                onClick={async () => {
                  const success = await onFollowToggle?.(activeUser)
                  if (success) {
                    await fetchRelationships()
                  }
                }}
              >
                {isFollowing ? 'Following' : isFollowedBy ? 'Follows you' : 'Follow'}
              </button>
            )}
          </div>

          {isOwnProfile && isEditing ? (
            <div className="relationship-panel">
              <div className="relationship-panel-header">
                <h3>Update profile</h3>
                <button type="button" className="close-link" onClick={() => setIsEditing(false)}>
                  Close
                </button>
              </div>

              <div className="profile-info-grid">
                <div>
                  <span className="label">Display name</span>
                  <input
                    value={formData.displayName}
                    onChange={(event) => setFormData((prev) => ({ ...prev, displayName: event.target.value }))}
                  />
                </div>
                <div>
                  <span className="label">Username</span>
                  <input
                    value={formData.username}
                    onChange={(event) => setFormData((prev) => ({ ...prev, username: event.target.value }))}
                  />
                </div>
                <div>
                  <span className="label">Email</span>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(event) => setFormData((prev) => ({ ...prev, email: event.target.value }))}
                  />
                </div>
                <div>
                  <span className="label">New password</span>
                  <input
                    type="password"
                    value={formData.password}
                    placeholder="Leave blank to keep current"
                    onChange={(event) => setFormData((prev) => ({ ...prev, password: event.target.value }))}
                  />
                </div>
              </div>

              <div className="profile-stat-row">
                <button
                  type="button"
                  className="primary-btn"
                  onClick={async () => {
                    const success = await onUpdateProfile?.({
                      id: activeUser.id,
                      displayName: formData.displayName,
                      username: formData.username,
                      email: formData.email,
                      password: formData.password,
                    })

                    if (success) {
                      setIsEditing(false)
                    }
                  }}
                >
                  Save changes
                </button>
                <button type="button" className="secondary-btn" onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : null}

          <div className="profile-info-grid">
            <div>
              <span className="label">User ID</span>
              <strong>{activeUser?.id ?? 'Not available'}</strong>
            </div>
            <div>
              <span className="label">Username</span>
              <strong>{activeUser?.username || 'Not available'}</strong>
            </div>
            <div>
              <span className="label">Display name</span>
              <strong>{activeUser?.displayName || 'Not available'}</strong>
            </div>
            <div>
              <span className="label">Email</span>
              <strong>{activeUser?.email || 'Not available'}</strong>
            </div>
          </div>

          <div className="profile-stat-row">
            <button type="button" className="stat-button" onClick={() => setRelationshipList('followers')}>
              <span>Followers</span>
              <strong>{loadingRelationships ? '...' : followersUsers.length}</strong>
            </button>
            <button type="button" className="stat-button" onClick={() => setRelationshipList('following')}>
              <span>Following</span>
              <strong>{loadingRelationships ? '...' : followingUsers.length}</strong>
            </button>
          </div>

          {relationshipList ? (
            <div className="relationship-panel">
              <div className="relationship-panel-header">
                <h3>{relationshipList === 'followers' ? 'Followers' : 'Following'}</h3>
                <button type="button" className="close-link" onClick={() => setRelationshipList(null)}>
                  Close
                </button>
              </div>

              {loadingRelationships ? (
                <div className="empty-state">Loading...</div>
              ) : (relationshipList === 'followers' ? followersUsers : followingUsers).length ? (
                (relationshipList === 'followers' ? followersUsers : followingUsers).map((person) => {
                  const isOwnRelationshipUser = Number(person.id) === Number(currentUser?.id)
                  const followsThisUser = isFollowingUser?.(person)
                  const isFollowedByThisUser = isFollowedByUser?.(person)
                  const relationshipLabel = isOwnRelationshipUser
                    ? 'You'
                    : followsThisUser
                      ? 'Following'
                      : isFollowedByThisUser
                        ? 'Follows you'
                        : 'Follow'

                  return (
                    <article
                      key={person.id || person.username}
                      className="search-user-card clickable-card"
                      onClick={() => {
                        if (!isOwnRelationshipUser) {
                          onOpenProfile?.(person)
                        }
                      }}
                    >
                      <div className="avatar small">{(person.displayName || person.username || 'U').slice(0, 2).toUpperCase()}</div>
                      <div className="user-summary">
                        <strong>{person.displayName || person.username}</strong>
                        <span>@{person.username}</span>
                        <small>{person.email}</small>
                      </div>
                      <button
                        type="button"
                        className={followsThisUser || isFollowedByThisUser ? 'secondary-btn' : 'primary-btn'}
                        onClick={async (event) => {
                          event.stopPropagation()
                          if (!isOwnRelationshipUser) {
                            const success = await onFollowToggle?.(person)
                            if (success) {
                              await fetchRelationships()
                            }
                          }
                        }}
                      >
                        {relationshipLabel}
                      </button>
                    </article>
                  )
                })
              ) : (
                <div className="empty-state">
                  {relationshipList === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}
                </div>
              )}
            </div>
          ) : null}
        </section>

        <section className="profile-posts-section">
          <div className="section-header">
            <h2>Posts</h2>
          </div>

          {loadingPosts ? (
            <div className="empty-state">Loading posts...</div>
          ) : posts.length ? (
            posts.map((post) => (
              <article key={post.id} className="post-card profile-post-card">
                <div className="post-header">
                  <div className="post-header-main">
                    <div className="avatar small">
                      {(activeUser?.displayName || activeUser?.username || 'U').slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4>{activeUser?.displayName || activeUser?.username || 'User'}</h4>
                      <p>@{activeUser?.username || 'user'} · {post.createdAt ? new Date(post.createdAt).toLocaleString() : 'Today'}</p>
                    </div>
                  </div>

                  {isOwnProfile ? (
                    <div className="post-menu-wrapper">
                      <button
                        type="button"
                        className="post-menu-button"
                        onClick={() => setOpenPostMenuId((current) => (current === Number(post.id) ? null : Number(post.id)))}
                        title="Post options"
                      >
                        ⋮
                      </button>

                      {openPostMenuId === Number(post.id) ? (
                        <div className="post-menu">
                          <button type="button" onClick={() => startEditPost(post)}>
                            Update
                          </button>
                          <button type="button" onClick={() => handleDeletePost(post.id)}>
                            Delete
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {editingPostId === Number(post.id) ? (
                  <div className="edit-post-form">
                    <textarea
                      rows="3"
                      value={editDraft.content}
                      onChange={(event) => setEditDraft((current) => ({ ...current, content: event.target.value }))}
                      placeholder="Write something..."
                    />
                    <input
                      type="text"
                      value={editDraft.imageUrl}
                      onChange={(event) => setEditDraft((current) => ({ ...current, imageUrl: event.target.value }))}
                      placeholder="Image URL (optional)"
                    />
                    <div className="edit-post-actions">
                      <button type="button" className="primary-btn small-btn" onClick={() => handleUpdatePost(post.id)}>
                        Save
                      </button>
                      <button type="button" className="secondary-btn small-btn" onClick={() => setEditingPostId(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="post-content">{post.content}</p>
                    {post.imageUrl ? <img className="post-image" src={post.imageUrl} alt="Post attachment" /> : null}
                  </>
                )}
                <div className="post-actions">
                  <button
                    type="button"
                    className={`post-action-btn ${post.likedByMe ? 'liked' : ''}`}
                    onClick={() => handleLike(post)}
                  >
                    {post.likedByMe ? '♥' : '❤'} {post.likesCount || 0}
                  </button>
                  <button
                    type="button"
                    className="post-action-btn subtle-btn"
                    title="View liked users"
                    onClick={() => openLikesModal(post.id)}
                  >
                    👥
                  </button>
                  <span>💬 {post.commentsCount || 0}</span>
                  <button
                    type="button"
                    className="post-action-btn"
                    onClick={async () => {
                      try {
                        await sharePost(post.id)
                        updatePostMetrics(post.id, { shares: 1 })
                      } catch (error) {
                        console.error('Profile share failed:', error)
                      }
                    }}
                  >
                    ↻ {post.sharesCount || 0}
                  </button>
                </div>

                <div className="comment-section">
                  <div className="comment-list">
                    {(commentsByPost[post.id] || []).map((comment) => {
                      const commentAuthor = userMap[Number(comment.authorId)]
                      const commentAuthorName =
                        commentAuthor?.displayName || commentAuthor?.username || comment.authorName || 'User'

                      return (
                        <div key={comment.id || `${comment.postId}-${comment.content}`} className="comment-item">
                          <strong>{commentAuthorName}:</strong>
                          <span>{comment.content}</span>
                        </div>
                      )
                    })}
                  </div>

                  <div className="comment-form">
                    <input
                      type="text"
                      value={commentDrafts[post.id] || ''}
                      onChange={(event) =>
                        setCommentDrafts((currentDrafts) => ({
                          ...currentDrafts,
                          [post.id]: event.target.value,
                        }))
                      }
                      placeholder="Write a comment"
                    />
                    <button type="button" className="primary-btn small-btn" onClick={() => handleAddComment(post.id)}>
                      Comment
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="empty-state">No posts available yet.</div>
          )}

          {selectedLikesPost ? (
            <div className="likes-modal-backdrop" onClick={() => setSelectedLikesPost(null)}>
              <div className="likes-modal" onClick={(event) => event.stopPropagation()}>
                <div className="likes-modal-header">
                  <h3>Likes</h3>
                  <button type="button" className="close-link" onClick={() => setSelectedLikesPost(null)}>
                    Close
                  </button>
                </div>

                <div className="likes-list">
                  {(likesByPost[selectedLikesPost] || []).length ? (
                    (likesByPost[selectedLikesPost] || []).map((like) => {
                      const liker = userMap[Number(like.userId)]
                      const likerName = liker?.displayName || liker?.username || `User ${like.userId}`
                      return (
                        <div key={`${like.postId}-${like.userId}`} className="like-row">
                          <div className="avatar small">{likerName.slice(0, 2).toUpperCase()}</div>
                          <div>
                            <strong>{likerName}</strong>
                            <small>@{liker?.username || 'user'}</small>
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <div className="empty-state">No likes yet.</div>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </section>
      </main>
    </div>
  )
}

export default ProfilePage
