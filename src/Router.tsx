import { Route, Routes } from 'react-router-dom'
import { AppointmentsPage } from '@/features/appointments/pages/appointments-page'
import { PatientCsvImportPage } from '@/features/imports/pages/patient-csv-import-page'
import { PatientAppointmentImportPage } from '@/features/imports/pages/patient-appointment-import-page'
import { PackagesPage } from '@/features/packages/pages/packages-page'
import { ServicesPage } from '@/features/services/pages/services-page'

import { SignIn } from './page/auth/sign-in'
import { AuthLayout } from './_layout/auth'
import { Patient } from '@/features/patients/pages/patients-page'
import { Doctor } from './page/doctor'
import { AppLayout } from './_layout/app'
import Configuration from './page/Configuration'
import { SignUp } from './page/auth/sign-up'
import { FirstScreen } from './api/firstScreen/first-screen'
import { SessionExpiredRedirect } from './components/session-expired-redirect'

export function Router() {
  return (
    <>
      <SessionExpiredRedirect />
      <Routes>
        <Route path="/" element={<FirstScreen />} />

        <Route element={<AuthLayout />}>
          <Route path="/sign-in" element={<SignIn />} />
          <Route path="/sign-up" element={<SignUp />} />
        </Route>

        <Route element={<AppLayout />}>
          <Route path="/appointments" element={<AppointmentsPage />} />
          <Route
            path="/imports/patients-appointments"
            element={<PatientAppointmentImportPage />}
          />
          <Route path="/paciente" element={<Patient />} />
          <Route path="/imports/patients" element={<PatientCsvImportPage />} />
          <Route path="/doctor" element={<Doctor />} />
          <Route path="/configuration" element={<Configuration />} />
          <Route path="/services/offerings" element={<ServicesPage />} />
          <Route path="/services/packages" element={<PackagesPage />} />
        </Route>
      </Routes>
    </>
  )
}
