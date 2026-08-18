import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import './App.css'
import AuthPage from './components/AuthPage'
import HomePage from './components/HomePage'
import ProfilePage from './components/ProfilePage'
import SearchPage from './components/SearchPage'
import {
  followUser,
  getFollowers,
  getFollowing,
  getUserById,
  getUserByUsername,
  loginUser,
  registerUser,
  unfollowUser,
  updateUserProfile,
} from './api/userApi'
import { setUser, clearUser } from './store/authSlice'
import { setSelectedProfile, clearSelectedProfile } from './store/profileSlice'
import { setFollowingIds, setFollowerIds, clearRelationships } from './store/relationshipsSlice'

const normalizeUserPayload = (user) => ({
  username: user.username || user.displayName?.toLowerCase().replace(/\s+/g, ''),
  displayName: user.displayName || user.username || 'User',
  email: user.email,
  password: user.password,
})

function App() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const currentUser = useSelector((state) => state.auth.user)
  const selectedProfile = useSelector((state) => state.profile.selectedProfile)
  const followingIds = useSelector((state) => state.relationships.followingIds)
  const followerIds = useSelector((state) => state.relationships.followerIds)

  const [authMode, setAuthMode] = useState('login')
  const [searchInitialTab, setSearchInitialTab] = useState('all')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const loadRelationshipState = async (userId) => {
    if (!userId) {
      dispatch(setFollowingIds([]))
      dispatch(setFollowerIds([]))
      return
    }

    try {
      const [followersResponse, followingResponse] = await Promise.all([
        getFollowers(userId),
        getFollowing(userId),
      ])

      const followerList = (followersResponse?.data || []).map((person) => Number(person.id))
      const followingList = (followingResponse?.data || []).map((person) => Number(person.id))

      dispatch(setFollowerIds(followerList))
      dispatch(setFollowingIds(followingList))
    } catch (error) {
      dispatch(setFollowerIds([]))
      dispatch(setFollowingIds([]))
    }
  }

  useEffect(() => {
    if (currentUser?.id) {
      loadRelationshipState(currentUser.id)
    }
  }, [currentUser?.id])

  useEffect(() => {
    if (location.pathname === '/register') {
      setAuthMode('register')
      return
    }

    setAuthMode('login')
  }, [location.pathname])

  const openProfile = (profileUser = currentUser) => {
    const targetUser = profileUser || currentUser

    if (!targetUser) {
      navigate('/login')
      return
    }

    if (Number(targetUser.id) === Number(currentUser?.id)) {
      dispatch(clearSelectedProfile())
      navigate('/profile')
      return
    }

    dispatch(setSelectedProfile(targetUser))
    navigate(`/profile/${Number(targetUser.id)}`)
  }

  const toggleFollow = async (targetUser) => {
    if (!currentUser || !targetUser || Number(targetUser.id) === Number(currentUser.id)) {
      return false
    }

    const targetId = Number(targetUser.id)
    const isCurrentlyFollowing = followingIds.includes(targetId)

    try {
      if (isCurrentlyFollowing) {
        await unfollowUser(currentUser.id, targetId)
      } else {
        await followUser(currentUser.id, targetId)
      }

      await loadRelationshipState(currentUser.id)
      return true
    } catch (error) {
      console.error('Follow toggle failed:', error)
      return false
    }
  }

  const isFollowingUser = (targetUser) => {
    if (!targetUser?.id) {
      return false
    }

    return followingIds.includes(Number(targetUser.id))
  }

  const isFollowedByUser = (targetUser) => {
    if (!targetUser?.id) {
      return false
    }

    return followerIds.includes(Number(targetUser.id))
  }

  const handleLogin = async (form) => {
    setLoading(true)
    setError('')

    try {
      const payload = {
        username: form.username,
        password: form.password,
      }

      const response = await loginUser(payload)
      const token = response?.data?.token

      if (token) {
        localStorage.setItem('token', token)
      }

      const profileResponse = await getUserByUsername(form.username)
      const profile = profileResponse?.data

      const loggedInUser = {
        id: profile?.id,
        username: profile?.username || form.username,
        displayName: profile?.displayName || form.username,
        email: profile?.email || '',
      }

      dispatch(clearSelectedProfile())
      dispatch(setUser(loggedInUser))
      navigate('/')
    } catch (err) {
      setError(err?.response?.data?.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (form) => {
    setLoading(true)
    setError('')

    try {
      const payload = normalizeUserPayload(form)
      const response = await registerUser(payload)
      const createdUser = response?.data

      const nextUser = {
        id: createdUser?.id,
        displayName: createdUser?.displayName || payload.displayName,
        username: createdUser?.username || payload.username,
        email: createdUser?.email || payload.email,
      }

      dispatch(setUser(nextUser))
      setAuthMode('login')
      navigate('/login')
    } catch (err) {
      setError(err?.response?.data?.message || 'Registration failed. Please check your values.')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateProfile = async (updatedProfile) => {
    if (!currentUser?.id || !updatedProfile) {
      return false
    }

    try {
      const payload = {
        username: updatedProfile.username,
        displayName: updatedProfile.displayName,
        email: updatedProfile.email,
        ...(updatedProfile.password ? { password: updatedProfile.password } : {}),
      }

      const response = await updateUserProfile(currentUser.id, payload)
      const freshUser = response?.data || {
        id: currentUser.id,
        username: payload.username,
        displayName: payload.displayName,
        email: payload.email,
      }

      const normalizedUser = {
        id: freshUser.id ?? currentUser.id,
        username: freshUser.username ?? payload.username,
        displayName: freshUser.displayName ?? payload.displayName,
        email: freshUser.email ?? payload.email,
      }

      dispatch(setUser(normalizedUser))

      if (selectedProfile && Number(selectedProfile.id) === Number(currentUser.id)) {
        dispatch(setSelectedProfile(normalizedUser))
      }

      const latestUserResponse = await getUserById(currentUser.id)
      const latestUser = {
        id: latestUserResponse?.data?.id ?? normalizedUser.id,
        username: latestUserResponse?.data?.username ?? normalizedUser.username,
        displayName: latestUserResponse?.data?.displayName ?? normalizedUser.displayName,
        email: latestUserResponse?.data?.email ?? normalizedUser.email,
      }

      dispatch(setUser(latestUser))

      if (selectedProfile && Number(selectedProfile.id) === Number(currentUser.id)) {
        dispatch(setSelectedProfile(latestUser))
      }

      return true
    } catch (error) {
      console.error('Profile update failed:', error)
      return false
    }
  }

  const handleLogout = () => {
    dispatch(clearUser())
    dispatch(clearSelectedProfile())
    dispatch(clearRelationships())
    localStorage.removeItem('token')
    setError('')
    setAuthMode('login')
    navigate('/login')
  }

  const ProfileScreen = () => {
    const { userId } = useParams()

    useEffect(() => {
      if (!currentUser) {
        return
      }

      const routeUserId = userId ? Number(userId) : null

      if (!routeUserId || routeUserId === Number(currentUser.id)) {
        dispatch(clearSelectedProfile())
        return
      }

      const fetchProfile = async () => {
        try {
          const response = await getUserById(routeUserId)
          const nextProfile = response?.data || currentUser
          const isSameProfile = selectedProfile && Number(selectedProfile.id) === Number(nextProfile.id)

          if (!isSameProfile) {
            dispatch(setSelectedProfile(nextProfile))
          }
        } catch (error) {
          if (!selectedProfile || Number(selectedProfile.id) !== Number(currentUser.id)) {
            dispatch(setSelectedProfile(currentUser))
          }
        }
      }

      fetchProfile()
    }, [currentUser?.id, userId, dispatch])

    const displayUser =
      userId && Number(userId) !== Number(currentUser?.id)
        ? selectedProfile || currentUser
        : currentUser

    return (
      <ProfilePage
        currentUser={currentUser}
        displayUser={displayUser}
        onBack={() => navigate('/')}
        onOpenProfile={openProfile}
        onOpenSearch={() => {
          dispatch(clearSelectedProfile())
          navigate('/search')
        }}
        onLogout={handleLogout}
        onUpdateProfile={handleUpdateProfile}
        onFollowToggle={toggleFollow}
        isFollowing={isFollowingUser(displayUser)}
        isFollowedBy={isFollowedByUser(displayUser)}
        isFollowingUser={isFollowingUser}
        isFollowedByUser={isFollowedByUser}
      />
    )
  }

  return (
    <div className="app-shell">
      <Routes>
        <Route
          path="/login"
          element={
            currentUser ? (
              <Navigate to="/" replace />
            ) : (
              <AuthPage
                authMode={authMode}
                onModeChange={setAuthMode}
                onLogin={handleLogin}
                onRegister={handleRegister}
                loading={loading}
                error={error}
              />
            )
          }
        />
        <Route
          path="/register"
          element={
            currentUser ? (
              <Navigate to="/" replace />
            ) : (
              <AuthPage
                authMode={authMode}
                onModeChange={setAuthMode}
                onLogin={handleLogin}
                onRegister={handleRegister}
                loading={loading}
                error={error}
              />
            )
          }
        />
        <Route
          path="/"
          element={
            currentUser ? (
              <HomePage
                user={currentUser}
                followingIds={followingIds}
                onLogout={handleLogout}
                onOpenProfile={(profileUser) => openProfile(profileUser || currentUser)}
                onOpenSearch={(tab = 'all') => {
                  setSearchInitialTab(tab)
                  navigate('/search')
                }}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/search"
          element={
            currentUser ? (
              <SearchPage
                user={currentUser}
                onBack={() => navigate('/')}
                onOpenProfile={openProfile}
                onLogout={handleLogout}
                onFollowToggle={toggleFollow}
                isFollowingUser={isFollowingUser}
                isFollowedByUser={isFollowedByUser}
                initialTab={searchInitialTab}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/profile"
          element={currentUser ? <ProfileScreen /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/profile/:userId"
          element={currentUser ? <ProfileScreen /> : <Navigate to="/login" replace />}
        />
        <Route path="*" element={<Navigate to={currentUser ? '/' : '/login'} replace />} />
      </Routes>
    </div>
  )
}

export default App
