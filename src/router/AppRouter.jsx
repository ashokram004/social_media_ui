import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import AuthPage from '../components/AuthPage'
import HomePage from '../components/HomePage'
import ProfilePage from '../components/ProfilePage'
import SearchPage from '../components/SearchPage'

function AppRouter({
  currentUser,
  followingIds,
  authMode,
  searchInitialTab,
  loading,
  error,
  onModeChange,
  onLogin,
  onRegister,
  onLogout,
  onOpenProfile,
  onOpenSearch,
  onBackHome,
  onFollowToggle,
  isFollowingUser,
  isFollowedByUser,
  onUpdateProfile,
  selectedProfile,
  usersById = {},
  handleProfileScreenBack,
  handleClearSelectedProfile,
  handleProfileNavigation,
}) {
  const ProfileScreen = () => {
    const { userId } = useParams()
    const routeUserId = userId ? Number(userId) : null

    const displayUser =
      routeUserId && Number(routeUserId) !== Number(currentUser?.id)
        ? selectedProfile || usersById[routeUserId] || currentUser
        : currentUser

    return (
      <ProfilePage
        currentUser={currentUser}
        displayUser={displayUser}
        onBack={(target = 'home') => handleProfileScreenBack?.(target)}
        onOpenProfile={onOpenProfile}
        onOpenSearch={() => {
          handleClearSelectedProfile?.()
          onOpenSearch?.('all')
        }}
        onLogout={onLogout}
        onUpdateProfile={onUpdateProfile}
        onFollowToggle={onFollowToggle}
        isFollowing={isFollowingUser?.(displayUser)}
        isFollowedBy={isFollowedByUser?.(displayUser)}
        isFollowingUser={isFollowingUser}
        isFollowedByUser={isFollowedByUser}
      />
    )
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          currentUser ? (
            <Navigate to="/" replace />
          ) : (
            <AuthPage
              authMode={authMode}
              onModeChange={onModeChange}
              onLogin={onLogin}
              onRegister={onRegister}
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
              onModeChange={onModeChange}
              onLogin={onLogin}
              onRegister={onRegister}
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
              onLogout={onLogout}
              onOpenProfile={onOpenProfile}
              onOpenSearch={onOpenSearch}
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
              onBack={onBackHome}
              onOpenProfile={onOpenProfile}
              onLogout={onLogout}
              onFollowToggle={onFollowToggle}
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
  )
}

export default AppRouter
