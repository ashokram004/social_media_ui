import { useEffect, useState } from 'react'
import { searchPosts } from '../api/postApi'
import { getUsers, searchUsers } from '../api/userApi'

function SearchPage({ user, onBack, onOpenProfile, onLogout, onFollowToggle, isFollowingUser, isFollowedByUser, initialTab = 'all' }) {
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState(initialTab)
  const [userResults, setUserResults] = useState([])
  const [postResults, setPostResults] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  useEffect(() => {
    const fetchResults = async () => {
      if (!search.trim()) {
        if (tab === 'users') {
          setLoading(true)
          try {
            const response = await getUsers()
            setUserResults(response?.data || [])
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
  }, [search, tab])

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

  const renderPostCard = (post) => (
    <article key={post.id} className="search-post-card">
      <div className="search-post-header">
        <div className="avatar small">{(post.authorName || 'U').slice(0, 2).toUpperCase()}</div>
        <div>
          <h4>{post.authorName || 'User'}</h4>
          <p>@{post.authorUsername || 'user'} · {post.createdAt ? new Date(post.createdAt).toLocaleString() : 'Today'}</p>
        </div>
      </div>
      <p className="post-content">{post.content}</p>
      {post.imageUrl ? <img className="post-image" src={post.imageUrl} alt="Post attachment" /> : null}
    </article>
  )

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
