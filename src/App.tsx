import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router'
import { AddPrincipalPage } from './pages/AddPrincipalPage'
import { AddSchoolPage } from './pages/AddSchoolPage'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { EditPrincipalPage } from './pages/EditPrincipalPage'
import { EditSchoolPage } from './pages/EditSchoolPage'
import { DashboardPage } from './pages/DashboardPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { PrincipalsPage } from './pages/PrincipalsPage'
import { SchoolsPage } from './pages/SchoolsPage'
import { SignInPage } from './pages/SignInPage'
import { ViewPrincipalPage } from './pages/ViewPrincipalPage'
import { ViewSchoolPage } from './pages/ViewSchoolPage'

function SignInRoute() {
  const navigate = useNavigate()
  // TODO: check credentials against the backend before navigating.
  return <SignInPage onSignIn={() => navigate('/dashboard')} />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SignInRoute />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/schools" element={<SchoolsPage />} />
        <Route path="/schools/new" element={<AddSchoolPage />} />
        <Route path="/schools/:code" element={<ViewSchoolPage />} />
        <Route path="/schools/:code/edit" element={<EditSchoolPage />} />
        <Route path="/principals" element={<PrincipalsPage />} />
        <Route path="/principals/new" element={<AddPrincipalPage />} />
        <Route path="/principals/:email" element={<ViewPrincipalPage />} />
        <Route path="/principals/:email/edit" element={<EditPrincipalPage />} />

        {/* Not built yet */}
        <Route path="/schools/:code/workspace" element={<ComingSoonPage title="School Workspace" />} />
        <Route path="/reports" element={<ComingSoonPage title="Attendance & Reports" />} />
        <Route path="/profile" element={<ComingSoonPage title="My Profile" />} />
        <Route path="/settings" element={<ComingSoonPage title="Account Settings" />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
