import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { deletePost, searchPosts, updatePost } from '../api/postApi'
import { searchUsers } from '../api/userApi'

function SearchPage({ user, onBack, onOpenProfile, onLogout, onFollowToggle, isFollowingUser, isFollowedByUser, initialTab = 'all' }) {
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState(initialTab)
  const [userResults, setUserResults] = useState([])
  const [postResults, setPostResults] = useState([])
  const userMap = useSelector((state) => state.users.byId || {})
  const allUsers = useSelector((state) => (state.users.allIds || []).map((id) => state.users.byId[id]).filter(Boolean))
  const [loading, setLoading] = useState(false)
  const [openPostMenuId, setOpenPostMenuId] = useState(null)
  const [editingPostId, setEditingPostId] = useState(null)
  const [editDraft, setEditDraft] = useState({ content: '', imageUrl: '' })

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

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
              <span>♥ {Number(post.likesCount || 0)}</span>
              <span>💬 {Number(post.commentsCount || 0)}</span>
              <span>↻ {Number(post.sharesCount || 0)}</span>
            </div>
          </>
        )}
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
