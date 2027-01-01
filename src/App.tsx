import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router'
import { AddPrincipalPage } from './pages/AddPrincipalPage'
import { AddSchoolPage } from './pages/AddSchoolPage'
import { ClassesPage } from './pages/ClassesPage'
import { AccountSettingsPage, ProfilePage } from './pages/ProfilePage'
import { ViewTeacherPage } from './pages/ViewTeacherPage'
import { ViewStudentPage } from './pages/ViewStudentPage'
import { CorrectAttendancePage } from './pages/CorrectAttendancePage'
import { AuditLogPage } from './pages/AuditLogPage'
import { EventsPage } from './pages/EventsPage'
import { NoticesPage } from './pages/NoticesPage'
import { PromoteStudentsPage } from './pages/PromoteStudentsPage'
import { AddStudentPage } from './pages/AddStudentPage'
import { AddTeacherPage } from './pages/AddTeacherPage'
import { AttendancePage } from './pages/AttendancePage'
import { HolidaysPage } from './pages/HolidaysPage'
import { EditPrincipalPage } from './pages/EditPrincipalPage'
import { EditSchoolPage } from './pages/EditSchoolPage'
import { DashboardPage } from './pages/DashboardPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { PrincipalsPage } from './pages/PrincipalsPage'
import { ReportsPage } from './pages/ReportsPage'
import { SchoolSettingsPage } from './pages/SchoolSettingsPage'
import { SchoolsPage } from './pages/SchoolsPage'
import { SchoolSectionPage, SchoolWorkspacePage } from './pages/SchoolWorkspacePage'
import { SignInPage } from './pages/SignInPage'
import { StudentsPage } from './pages/StudentsPage'
import { TeacherAssignmentsPage } from './pages/TeacherAssignmentsPage'
import { TeachersPage } from './pages/TeachersPage'
import { ViewClassPage } from './pages/ViewClassPage'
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
        <Route path="/schools/:code/workspace" element={<SchoolWorkspacePage />} />
        <Route path="/schools/:code/workspace/classes" element={<ClassesPage />} />
        <Route path="/schools/:code/workspace/classes/:classId" element={<ViewClassPage />} />
        <Route path="/schools/:code/workspace/teachers" element={<TeachersPage />} />
        <Route path="/schools/:code/workspace/students" element={<StudentsPage />} />
        <Route path="/schools/:code/workspace/assignments" element={<TeacherAssignmentsPage />} />
        <Route path="/schools/:code/workspace/holidays" element={<HolidaysPage />} />
        <Route path="/schools/:code/workspace/attendance" element={<AttendancePage />} />
        <Route path="/schools/:code/workspace/reports" element={<ReportsPage />} />
        <Route path="/schools/:code/workspace/settings" element={<SchoolSettingsPage />} />
        <Route path="/schools/:code/workspace/events" element={<EventsPage />} />
        <Route path="/schools/:code/workspace/notices" element={<NoticesPage />} />
        <Route path="/schools/:code/workspace/audit-log" element={<AuditLogPage />} />
        <Route path="/schools/:code/workspace/:section" element={<SchoolSectionPage />} />

        {/* Not built yet */}
        <Route path="/schools/:code/workspace/teachers/new" element={<AddTeacherPage />} />
        <Route path="/schools/:code/workspace/teachers/:teacherId" element={<ViewTeacherPage />} />
        <Route path="/schools/:code/workspace/teachers/:teacherId/edit" element={<AddTeacherPage />} />
        <Route path="/schools/:code/workspace/students/new" element={<AddStudentPage />} />
        <Route path="/schools/:code/workspace/students/promote" element={<PromoteStudentsPage />} />
        <Route path="/schools/:code/workspace/students/:studentId" element={<ViewStudentPage />} />
        <Route path="/schools/:code/workspace/students/:studentId/edit" element={<AddStudentPage />} />
        <Route
          path="/schools/:code/workspace/attendance/teachers/:teacherId"
          element={<SchoolSectionPage title="Correct Teacher Check-In" />}
        />
        <Route path="/schools/:code/workspace/attendance/:classId" element={<CorrectAttendancePage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<AccountSettingsPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
