import { useEffect, useMemo, useState } from 'react'
import {
  addComment,
  createPost,
  deletePost,
  getComments,
  getLikes,
  getPosts,
  likePost,
  sharePost,
  updatePost,
} from '../api/postApi'
import { getUsers } from '../api/userApi'

function HomePage({ user, followingIds = [], onLogout, onOpenProfile, onOpenSearch }) {
  const [posts, setPosts] = useState([])
  const [userMap, setUserMap] = useState({})
  const [commentsByPost, setCommentsByPost] = useState({})
  const [commentDrafts, setCommentDrafts] = useState({})
  const [likesByPost, setLikesByPost] = useState({})
  const [selectedLikesPost, setSelectedLikesPost] = useState(null)
  const [loading, setLoading] = useState(false)
  const [composerText, setComposerText] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [openPostMenuId, setOpenPostMenuId] = useState(null)
  const [editingPostId, setEditingPostId] = useState(null)
  const [editDraft, setEditDraft] = useState({ content: '', imageUrl: '' })

  useEffect(() => {
    const loadUsersAndPosts = async () => {
      if (!user?.id) {
        setPosts([])
        return
      }

      setLoading(true)

      try {
        const [usersResponse, postsResponse] = await Promise.all([getUsers(), getPosts()])
        const nextUserMap = {}

        ;(usersResponse?.data || []).forEach((person) => {
          nextUserMap[Number(person.id)] = person
        })

        setUserMap(nextUserMap)

        const normalizedPosts = (postsResponse?.data || []).map((post) => ({
          ...post,
          createdAt: post.createdAt ? new Date(post.createdAt).getTime() : 0,
        }))

        const sortedPosts = [...normalizedPosts].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        setPosts(sortedPosts)
      } catch (error) {
        setPosts([])
      } finally {
        setLoading(false)
      }
    }

    loadUsersAndPosts()
  }, [user?.id])

  const feedPosts = useMemo(() => {
    if (!posts.length) {
      return []
    }

    const numericFollowing = new Set((followingIds || []).map((id) => Number(id)))
    const currentUserId = Number(user?.id)

    return [...posts].sort((a, b) => {
      const aPriority = Number(a.authorId) === currentUserId || numericFollowing.has(Number(a.authorId)) ? 1 : 0
      const bPriority = Number(b.authorId) === currentUserId || numericFollowing.has(Number(b.authorId)) ? 1 : 0

      if (aPriority !== bPriority) {
        return bPriority - aPriority
      }

      return (b.createdAt || 0) - (a.createdAt || 0)
    })
  }, [posts, followingIds, user?.id])

  const feedPostIds = useMemo(() => feedPosts.map((post) => Number(post.id)).join(','), [feedPosts])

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

  useEffect(() => {
    if (!feedPosts.length) {
      setCommentsByPost({})
      setLikesByPost({})
      return
    }

    const loadCommentsForPosts = async () => {
      try {
        const results = await Promise.all(
          feedPosts.map(async (post) => {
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
  }, [feedPostIds])

  const handlePostSubmit = async () => {
    const content = composerText.trim()
    if (!content && !imageUrl.trim()) {
      return
    }

    try {
      const result = await createPost({
        content,
        imageUrl: imageUrl.trim(),
      })

      const createdPost = result?.data || {
        id: Date.now(),
        authorId: user?.id,
        content,
        imageUrl: imageUrl.trim(),
        likesCount: 0,
        sharesCount: 0,
        commentsCount: 0,
        createdAt: Date.now(),
      }

      setPosts((currentPosts) => [
        {
          ...createdPost,
          createdAt: createdPost.createdAt ? new Date(createdPost.createdAt).getTime() : Date.now(),
        },
        ...currentPosts,
      ])

      setComposerText('')
      setImageUrl('')
    } catch (error) {
      console.error('Create post failed:', error)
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
      console.error('Like failed:', error)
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
      console.error('Share failed:', error)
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
      console.error('Comment failed:', error)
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
      setPosts((currentPosts) => currentPosts.filter((post) => Number(post.id) !== Number(postId)))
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
      console.error('Update post failed:', error)
    }
  }

  return (
    <div className="feed-page">
      <header className="topbar">
        <div className="brand-row">
          <div className="brand-mark">S</div>
          <span>SocialLoop</span>
        </div>

        <nav className="main-nav">
          <button type="button" className="nav-link active">
            Home
          </button>
          <button type="button" className="nav-link" onClick={onOpenSearch}>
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

      <main className="feed-layout">
        <aside className="sidebar left-panel">
          <div className="profile-card clickable-card" onClick={() => onOpenProfile?.(user)}>
            <div className="avatar">{(user?.displayName || 'U').slice(0, 2).toUpperCase()}</div>
            <h3>{user?.displayName || 'User'}</h3>
            <p>{user?.username || '@user'}</p>
            <div className="stats">
              <div>
                <strong>{followingIds?.length || 0}</strong>
                <span>Following</span>
              </div>
              <div>
                <strong>{Object.keys(userMap).length || 0}</strong>
                <span>Users</span>
              </div>
            </div>
          </div>
        </aside>

        <section className="center-panel">
          <div className="composer">
            <div className="avatar small">{(user?.displayName || 'U').slice(0, 2).toUpperCase()}</div>
            <div className="composer-body">
              <textarea
                rows="3"
                placeholder="What's happening today?"
                value={composerText}
                onChange={(event) => setComposerText(event.target.value)}
              />
              <div className="composer-actions">
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  placeholder="Image URL (optional)"
                />
                <button type="button" className="primary-btn small-btn" onClick={handlePostSubmit}>
                  Post
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">Loading feed...</div>
          ) : feedPosts.length ? (
            feedPosts.map((post) => {
              const author = userMap[Number(post.authorId)] || {
                id: post.authorId,
                username: 'user',
                displayName: 'User',
              }
              const authorName = author?.displayName || author?.username || 'User'
              const authorUsername = author?.username || 'user'
              const authorProfile = {
                id: author?.id ?? post.authorId,
                username: authorUsername,
                displayName: authorName,
                email: author?.email || '',
              }

              const isOwnPost = Number(post.authorId) === Number(user?.id)

              return (
                <article key={post.id} className="post-card profile-post-card">
                  <div className="post-header">
                    <div className="post-header-main">
                      <button
                        type="button"
                        className="post-author-button"
                        onClick={() => onOpenProfile?.(authorProfile)}
                      >
                        <div className="avatar small">{authorName.slice(0, 2).toUpperCase()}</div>
                      </button>
                      <div className="post-author-meta">
                        <button type="button" className="post-author-name" onClick={() => onOpenProfile?.(authorProfile)}>
                          {authorName}
                        </button>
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
                    <button type="button" className="post-action-btn" onClick={() => handleShare(post)}>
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
              )
            })
          ) : (
            <div className="empty-state">No posts yet. The feed will load from the backend posts service.</div>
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

        <aside className="sidebar right-panel">
          <div className="panel-box">
            <h3>Quick actions</h3>
            <ul>
              <li><button type="button" className="panel-action-btn" onClick={() => onOpenProfile?.(user)}>View profile</button></li>
              <li><button type="button" className="panel-action-btn" onClick={onOpenSearch}>Search users</button></li>
              <li><button type="button" className="panel-action-btn" onClick={() => onOpenSearch?.('users')}>Follow people</button></li>
            </ul>
          </div>
        </aside>
      </main>
    </div>
  )
}

export default HomePage
