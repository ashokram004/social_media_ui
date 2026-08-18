import { useEffect, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import {
  addComment,
  deletePost,
  getComments,
  getLikes,
  likePost,
  searchPosts,
  sharePost,
  updatePost,
} from '../api/postApi'
import { searchUsers } from '../api/userApi'

function SearchPage({ user, onBack, onOpenProfile, onLogout, onFollowToggle, isFollowingUser, isFollowedByUser, initialTab = 'all' }) {
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState(initialTab)
  const [userResults, setUserResults] = useState([])
  const [postResults, setPostResults] = useState([])
  const [commentsByPost, setCommentsByPost] = useState({})
  const [commentDrafts, setCommentDrafts] = useState({})
  const [likesByPost, setLikesByPost] = useState({})
  const [selectedLikesPost, setSelectedLikesPost] = useState(null)
  const usersState = useSelector((state) => state.users)
  const userMap = useSelector((state) => state.users.byId || {})
  const allUsers = useMemo(
    () => (usersState.allIds || []).map((id) => usersState.byId[id]).filter(Boolean),
    [usersState.allIds, usersState.byId],
  )
  const [loading, setLoading] = useState(false)
  const [openPostMenuId, setOpenPostMenuId] = useState(null)
  const [editingPostId, setEditingPostId] = useState(null)
  const [editDraft, setEditDraft] = useState({ content: '', imageUrl: '' })

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  useEffect(() => {
    if (!postResults.length) {
      setCommentsByPost({})
      setLikesByPost({})
      return
    }

    const loadCommentsForPosts = async () => {
      try {
        const results = await Promise.all(
          postResults.map(async (post) => {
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
  }, [postResults])

  useEffect(() => {
    const fetchResults = async () => {
      if (!search.trim()) {
        if (tab === 'users') {
          setLoading(true)
          try {
            setUserResults(allUsers)
            setPostResults([])
          } catch (error) {
            setUserResults([])
            setPostResults([])
          } finally {
            setLoading(false)
          }
          return
        }

        if (tab === 'posts') {
          setUserResults([])
          setPostResults([])
          return
        }

        setUserResults([])
        setPostResults([])
        return
      }

      setLoading(true)

      try {
        if (tab === 'users') {
          const response = await searchUsers(search)
          setUserResults(response?.data || [])
          setPostResults([])
          return
        }

        if (tab === 'posts') {
          const response = await searchPosts(search)
          setPostResults(response?.data || [])
          setUserResults([])
          return
        }

        const [usersResponse, postsResponse] = await Promise.all([searchUsers(search), searchPosts(search)])
        setUserResults(usersResponse?.data || [])
        setPostResults(postsResponse?.data || [])
      } catch (error) {
        setUserResults([])
        setPostResults([])
      } finally {
        setLoading(false)
      }
    }

    const timeout = setTimeout(fetchResults, 250)
    return () => clearTimeout(timeout)
  }, [search, tab, allUsers])

  const renderUserCard = (person) => {
    const isOwnProfile = person.username === user?.username
    const isFollowing = isFollowingUser?.(person)
    const isFollowedBy = isFollowedByUser?.(person)
    const statusLabel = isOwnProfile ? 'You' : isFollowing ? 'Following' : isFollowedBy ? 'Follows you' : 'Follow'

    return (
      <article
        key={person.id || person.username}
        className="search-user-card clickable-card"
        onClick={() => onOpenProfile?.(person)}
      >
        <div className="avatar small">{(person.displayName || person.username || 'U').slice(0, 2).toUpperCase()}</div>
        <div className="user-summary">
          <strong>{person.displayName || person.username}</strong>
          <span>@{person.username}</span>
          <small>{person.email}</small>
        </div>
        <button
          type="button"
          className={isFollowing || isFollowedBy ? 'secondary-btn' : 'primary-btn'}
          onClick={(event) => {
            event.stopPropagation()
            if (!isOwnProfile) {
              onFollowToggle?.(person)
            }
          }}
        >
          {statusLabel}
        </button>
      </article>
    )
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
      setPostResults((currentPosts) => currentPosts.filter((post) => Number(post.id) !== Number(postId)))
      setOpenPostMenuId(null)
      if (editingPostId === Number(postId)) {
        setEditingPostId(null)
        setEditDraft({ content: '', imageUrl: '' })
      }
    } catch (error) {
      console.error('Delete search post failed:', error)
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

      setPostResults((currentPosts) =>
        currentPosts.map((post) => {
          if (Number(post.id) !== Number(postId)) {
            return post
          }

          return {
            ...post,
            ...updatedPost,
            content: updatedPost.content ?? post.content,
            imageUrl: updatedPost.imageUrl ?? post.imageUrl,
          }
        }),
      )

      setEditingPostId(null)
      setEditDraft({ content: '', imageUrl: '' })
      setOpenPostMenuId(null)
    } catch (error) {
      console.error('Update search post failed:', error)
    }
  }

  const updatePostMetrics = (postId, metrics) => {
    setPostResults((currentPosts) =>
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

    setPostResults((currentPosts) =>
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
        setPostResults((currentPosts) =>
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
      setPostResults((currentPosts) =>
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
      console.error('Search like failed:', error)
    }
  }

  const handleShare = async (post) => {
    if (!post?.id) {
      return
    }

    try {
      await sharePost(post.id)
      updatePostMetrics(post.id, { shares: 1 })
    } catch (error) {
      console.error('Search share failed:', error)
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
        authorId: user?.id,
        authorName: user?.displayName || user?.username || 'You',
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
      console.error('Search comment failed:', error)
    }
  }

  const renderPostCard = (post) => {
    const author = userMap[Number(post.authorId)] || {}
    const authorName = author.displayName || author.username || post.authorName || 'User'
    const authorUsername = author.username || post.authorUsername || 'user'
    const isOwnPost = Number(post.authorId) === Number(user?.id)

    return (
      <article key={post.id} className="search-post-card">
        <div className="search-post-header">
          <div className="search-post-header-main">
            <div className="avatar small">{authorName.slice(0, 2).toUpperCase()}</div>
            <div>
              <h4>{authorName}</h4>
              <p>@{authorUsername} · {post.createdAt ? new Date(post.createdAt).toLocaleString() : 'Today'}</p>
            </div>
          </div>

          {isOwnPost ? (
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
            <div className="post-actions">
              <button
                type="button"
                className={`post-action-btn ${post.likedByMe ? 'liked' : ''}`}
                onClick={() => handleLike(post)}
              >
                {post.likedByMe ? '♥' : '❤'} {Number(post.likesCount || 0)}
              </button>
              <button
                type="button"
                className="post-action-btn subtle-btn"
                title="View liked users"
                onClick={() => openLikesModal(post.id)}
              >
                👥
              </button>
              <span>💬 {Number(post.commentsCount || 0)}</span>
              <button type="button" className="post-action-btn" onClick={() => handleShare(post)}>
                ↻ {Number(post.sharesCount || 0)}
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
          </>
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
      </article>
    )
  }

  return (
    <div className="search-page">
      <header className="topbar">
        <div className="brand-row">
          <div className="brand-mark">S</div>
          <span>SocialLoop</span>
        </div>

        <nav className="main-nav">
          <button type="button" className="nav-link" onClick={() => onBack('home')}>
            Home
          </button>
          <button type="button" className="nav-link active">
            Search
          </button>
        </nav>

        <div className="user-menu">
          <button type="button" className="user-profile-button" onClick={() => onOpenProfile?.(user)}>
            {user?.displayName || user?.username || 'User'}
          </button>
          <button type="button" onClick={onLogout} className="secondary-btn">
            Logout
          </button>
        </div>
      </header>

      <main className="search-panel">
        <div className="search-box">
          <h1>Search</h1>

          <div className="search-tabs">
            {['all', 'users', 'posts'].map((option) => (
              <button
                key={option}
                type="button"
                className={tab === option ? 'active' : ''}
                onClick={() => setTab(option)}
              >
                {option === 'all' ? 'All' : option === 'users' ? 'Users' : 'Posts'}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, username, or post content"
          />
        </div>

        <div className="search-results">
          {loading ? (
            <div className="empty-state">Loading...</div>
          ) : tab === 'users' ? (
            userResults.length ? userResults.map(renderUserCard) : search.trim() ? (
              <div className="empty-state">No users found.</div>
            ) : (
              <div className="empty-state">No users available.</div>
            )
          ) : tab === 'posts' ? (
            search.trim() ? (
              postResults.length ? postResults.map(renderPostCard) : <div className="empty-state">No posts found.</div>
            ) : (
              <div className="empty-state">Type something to search posts.</div>
            )
          ) : !search.trim() ? (
            <div className="empty-state">Type something to search users and posts.</div>
          ) : (
            <>
              <div className="search-results-group">
                <h3>Users</h3>
                {userResults.length ? userResults.map(renderUserCard) : <div className="empty-state no-results">No users found.</div>}
              </div>

              <div className="search-results-group">
                <h3>Posts</h3>
                {postResults.length ? postResults.map(renderPostCard) : <div className="empty-state no-results">No posts found.</div>}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default SearchPage
