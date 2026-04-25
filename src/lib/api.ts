/**
 * Typed API client for Qflowx backend (http://localhost:3000)
 * All requests include the JWT from localStorage when available.
 */

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

function getToken(): string | null {
  return localStorage.getItem('clinic_os_token');
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  skipAuth = false,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (!skipAuth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw Object.assign(new Error(err.message ?? 'Request failed'), {
      status: res.status,
      data: err,
    });
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  role: 'owner' | 'doctor' | 'staff';
  clinicId: string;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export const auth = {
  // OTP flow (primary)
  sendOtp: (phone: string, clinicName?: string) =>
    request<{ message: string }>('POST', '/auth/send-otp', { phone, clinicName }, true),
  verifyOtp: (phone: string, otp: string, clinicName?: string) =>
    request<AuthResponse>('POST', '/auth/verify-otp', { phone, otp, clinicName }, true),

  // Email/password flow (legacy fallback)
  signup: (email: string, password: string, clinicName: string) =>
    request<AuthResponse>('POST', '/auth/signup', { email, password, clinicName }, true),
  login: (email: string, password: string) =>
    request<AuthResponse>('POST', '/auth/login', { email, password }, true),

  // Password reset
  forgotPassword: (email: string) =>
    request<{ message: string }>('POST', '/auth/forgot-password', { email }, true),
  resetPassword: (token: string, newPassword: string) =>
    request<{ message: string }>('POST', '/auth/reset-password', { token, newPassword }, true),
};

// ─── Front Desk ──────────────────────────────────────────────────────────────

export interface AppointmentSummary {
  id: string;
  scheduled_at: string;
  status: string;
  patient_name: string;
  patient_id?: string;
}

export interface FrontDeskData {
  queueNowServing: number;
  queueWaiting: number;
  upcomingFollowups: number;
  todayAppointmentsList: AppointmentSummary[];
}

export interface QueueToken {
  tokenNumber: number;
  patientName: string;
  phone: string | null;
  calledAt: string;
}

export interface QuickAddResult {
  patient: { id: string; fullName: string; phone: string | null };
  token: { tokenNumber: number; queueDate: string; issuedAt: string };
}

export const frontDesk = {
  get: () => request<FrontDeskData>('GET', '/front-desk'),
  callNext: () => request<QueueToken>('POST', '/front-desk/queue/next'),
  quickAdd: (patientName: string, phone?: string, gender?: string, age?: number) =>
    request<QuickAddResult>('POST', '/front-desk/quick-add', { patientName, phone, gender, age }),
};

// ─── Queue ───────────────────────────────────────────────────────────────────

export interface QueueStatus {
  nowServing: number;
  waiting: number;
  queueDate: string;
}

export const queue = {
  status: () => request<QueueStatus>('GET', '/queue/status'),
  today: () => request<Array<{
    tokenNumber: number;
    patientName: string;
    phone: string | null;
    issuedAt: string;
    calledAt: string | null;
    status: 'waiting' | 'called';
  }>>('GET', '/queue/today'),
  // Returns the most recently called (now-serving) token, or null if none called today
  currentPatient: () => request<{
    tokenNumber: number;
    patientName: string;
    patientId: string | null;
    calledAt: string;
  } | null>('GET', '/queue/current'),
};

// ─── Patients ────────────────────────────────────────────────────────────────

export interface Patient {
  id: string;
  fullName: string;
  age: number | null;
  phone: string | null;
  gender: string | null;
  isChronic: boolean;
  createdAt: string;
}

export interface MedicineItem {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface Prescription {
  id: string;
  clinicId: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  clinicalNotes: string | null;
  medicines: MedicineItem[];
  pdfUrl: string | null;
  followUpDate: string | null;
  createdAt: string;
}

export interface PatientDetail extends Patient {
  lastPrescription: Prescription | null;
}

export interface VisitHistoryItem {
  id: string;
  type: 'appointment' | 'prescription';
  created_at: string;
  scheduled_at?: string;
  status?: string;
  notes?: string;
  clinical_notes?: string;
  medicines?: MedicineItem[];
  pdf_url?: string;
  follow_up_date?: string;
}

export const patients = {
  list: (search?: string, page = 1, limit = 20) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    params.set('page', String(page));
    params.set('limit', String(limit));
    return request<{ data: Patient[]; total: number; page: number; limit: number }>(
      'GET', `/patients?${params}`,
    );
  },
  get: (id: string) => request<PatientDetail>('GET', `/patients/${id}`),
  history: (id: string) => request<VisitHistoryItem[]>('GET', `/patients/${id}/history`),
};

// ─── Appointments ────────────────────────────────────────────────────────────

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  scheduledAt: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes: string | null;
  patient?: { fullName: string };
}

export const appointments = {
  list: (filters?: { from?: string; to?: string; status?: string; doctorId?: string }) => {
    const params = new URLSearchParams(
      Object.entries(filters ?? {}).filter(([, v]) => v) as [string, string][],
    );
    return request<Appointment[]>('GET', `/appointments?${params}`);
  },
  create: (data: { patientId: string; doctorId: string; scheduledAt: string; notes?: string }) =>
    request<Appointment>('POST', '/appointments', data),
  updateStatus: (id: string, status: 'completed' | 'cancelled') =>
    request<Appointment>('PATCH', `/appointments/${id}/status`, { status }),
};

// ─── Prescriptions ────────────────────────────────────────────────────────────

export interface CreatePrescriptionDto {
  appointmentId?: string;
  patientId?: string;
  clinicalNotes?: string;
  medicines: MedicineItem[];
  followUpDate?: string;
}

export interface PrescriptionResult {
  prescription: Prescription;
  followUp: unknown | null;
}

export const prescriptions = {
  create: (data: CreatePrescriptionDto) =>
    request<PrescriptionResult>('POST', '/prescriptions', data),
  pdfUrl: (id: string) => `${BASE_URL}/prescriptions/${id}/pdf`,
};

// ─── Follow-ups ───────────────────────────────────────────────────────────────

export interface FollowUp {
  id: string;
  patientId: string;
  scheduledDate: string;
  status: 'pending' | 'completed' | 'cancelled';
}

export const followUps = {
  upcoming: () => request<{ count: number; followups: FollowUp[] }>('GET', '/followups/upcoming'),
  list: (status?: string) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    return request<FollowUp[]>('GET', `/followups?${params}`);
  },
  complete: (id: string) => request<FollowUp>('PATCH', `/followups/${id}/complete`, {}),
};

// ─── Staff ───────────────────────────────────────────────────────────────────

export interface StaffMember {
  id: string;
  name: string | null;
  email: string;
  role: 'owner' | 'staff';
  createdAt: string;
}

export const staff = {
  list: () => request<StaffMember[]>('GET', '/staff'),
  create: (data: { name: string; email: string; password: string }) =>
    request<StaffMember>('POST', '/staff', data),
  remove: (id: string) => request<void>('DELETE', `/staff/${id}`),
};

// ─── Clinic ───────────────────────────────────────────────────────────────────

export interface Clinic {
  id: string;
  name: string;
  slug: string;
  address: string | null;
  phone: string | null;
}

export const clinic = {
  me: () => request<Clinic>('GET', '/clinic/me'),
  subscription: () => request<{
    plan: 'free' | 'pro';
    trialActive: boolean;
    trialEndsAt: string | null;
  }>('GET', '/clinic/subscription'),
};
