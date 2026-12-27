import React, { useReducer, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { UserRole, Course, Institution, College, Department } from '../../types';
import { useCompleteOnboarding, useCurrentUser } from '../../hooks/useAuth';
import { coursesApi } from '../../services/api';
import { authApi } from '../../services/api/auth';
import { institutionsApi } from '../../services/api/institutions';
import {
  Bell, MapPin, Check, Camera, Smartphone, ChevronRight, ChevronLeft, ChevronDown,
  GraduationCap, Briefcase, X, Plus, Loader, RefreshCw, AlertCircle, Moon, Sun,
  Search, Hash, Building2, Layers, BookOpen
} from 'lucide-react';
import { ThemeToggle } from '../ThemeToggle';

const CACHE_KEYS = {
  institutions: 'presently_institutions',
  colleges: 'presently_colleges',
  departments: 'presently_departments',
  onboarding: 'presently_onboarding_progress'
};

const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

interface CachedData<T> {
  data: T;
  timestamp: number;
}

interface OnboardingState {
  step: number;
  direction: number;
  selectedRole: UserRole | null;
  profileImage: string | null;
  pendingImage: string | null;
  error: string;
  photoError: string;

  courses: Course[];
  coursesLoading: boolean;
  coursesError: string;

  institutions: Institution[];
  institutionsLoading: boolean;
  institutionsError: string;
  colleges: College[];
  collegesLoading: boolean;
  departments: Department[];
  departmentsLoading: boolean;

  selectedInstitution: number | null;
  selectedCollege: number | null;
  selectedDepartment: number | null;

  formData: {
    phoneNumber: string;
    matricNumber: string;
    department: string;
    level: string;
    staffId: string;
    courses: string;
    assignedLecturer: string;
  };

  selectedCourses: number[];

  permissions: {
    notifications: boolean;
    location: boolean;
    darkMode: boolean;
  };

  validationErrors: Record<string, string>;
}

type OnboardingAction =
  | { type: 'SET_STEP'; payload: number; direction: number }
  | { type: 'SET_ROLE'; payload: UserRole }
  | { type: 'SET_PROFILE_IMAGE'; payload: string | null }
  | { type: 'SET_PENDING_IMAGE'; payload: string | null }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'SET_PHOTO_ERROR'; payload: string }
  | { type: 'SET_COURSES'; payload: Course[] }
  | { type: 'SET_COURSES_LOADING'; payload: boolean }
  | { type: 'SET_COURSES_ERROR'; payload: string }
  | { type: 'SET_INSTITUTIONS'; payload: Institution[] }
  | { type: 'SET_INSTITUTIONS_LOADING'; payload: boolean }
  | { type: 'SET_INSTITUTIONS_ERROR'; payload: string }
  | { type: 'SET_COLLEGES'; payload: College[] }
  | { type: 'SET_COLLEGES_LOADING'; payload: boolean }
  | { type: 'SET_DEPARTMENTS'; payload: Department[] }
  | { type: 'SET_DEPARTMENTS_LOADING'; payload: boolean }
  | { type: 'SET_SELECTED_INSTITUTION'; payload: number | null }
  | { type: 'SET_SELECTED_COLLEGE'; payload: number | null }
  | { type: 'SET_SELECTED_DEPARTMENT'; payload: number | null }
  | { type: 'UPDATE_FORM_DATA'; payload: Partial<OnboardingState['formData']> }
  | { type: 'TOGGLE_COURSE'; payload: number }
  | { type: 'TOGGLE_PERMISSION'; payload: keyof OnboardingState['permissions'] }
  | { type: 'SET_VALIDATION_ERROR'; payload: { field: string; error: string } }
  | { type: 'CLEAR_VALIDATION_ERRORS' }
  | { type: 'RESTORE_STATE'; payload: Partial<OnboardingState> };

const initialState: OnboardingState = {
  step: 1,
  direction: 0,
  selectedRole: null,
  profileImage: null,
  pendingImage: null,
  error: '',
  photoError: '',

  courses: [],
  coursesLoading: false,
  coursesError: '',

  institutions: [],
  institutionsLoading: false,
  institutionsError: '',
  colleges: [],
  collegesLoading: false,
  departments: [],
  departmentsLoading: false,

  selectedInstitution: null,
  selectedCollege: null,
  selectedDepartment: null,

  formData: {
    phoneNumber: '',
    matricNumber: '',
    department: '',
    level: '',
    staffId: '',
    courses: '',
    assignedLecturer: ''
  },

  selectedCourses: [],

  permissions: {
    notifications: false,
    location: false,
    darkMode: false
  },

  validationErrors: {}
};

function onboardingReducer(state: OnboardingState, action: OnboardingAction): OnboardingState {
  switch (action.type) {
    case 'SET_STEP':
      return { ...state, step: action.payload, direction: action.direction };
    case 'SET_ROLE':
      return { ...state, selectedRole: action.payload };
    case 'SET_PROFILE_IMAGE':
      return { ...state, profileImage: action.payload, pendingImage: null };
    case 'SET_PENDING_IMAGE':
      return { ...state, pendingImage: action.payload, photoError: '' };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'SET_PHOTO_ERROR':
      return { ...state, photoError: action.payload };
    case 'SET_COURSES':
      return { ...state, courses: action.payload, coursesError: '' };
    case 'SET_COURSES_LOADING':
      return { ...state, coursesLoading: action.payload };
    case 'SET_COURSES_ERROR':
      return { ...state, coursesError: action.payload };
    case 'SET_INSTITUTIONS':
      return { ...state, institutions: action.payload, institutionsError: '' };
    case 'SET_INSTITUTIONS_LOADING':
      return { ...state, institutionsLoading: action.payload };
    case 'SET_INSTITUTIONS_ERROR':
      return { ...state, institutionsError: action.payload };
    case 'SET_COLLEGES':
      return { ...state, colleges: action.payload };
    case 'SET_COLLEGES_LOADING':
      return { ...state, collegesLoading: action.payload };
    case 'SET_DEPARTMENTS':
      return { ...state, departments: action.payload };
    case 'SET_DEPARTMENTS_LOADING':
      return { ...state, departmentsLoading: action.payload };
    case 'SET_SELECTED_INSTITUTION':
      return {
        ...state,
        selectedInstitution: action.payload,
        selectedCollege: null,
        selectedDepartment: null,
        colleges: [],
        departments: []
      };
    case 'SET_SELECTED_COLLEGE':
      return {
        ...state,
        selectedCollege: action.payload,
        selectedDepartment: null,
        departments: []
      };
    case 'SET_SELECTED_DEPARTMENT':
      return { ...state, selectedDepartment: action.payload };
    case 'UPDATE_FORM_DATA':
      return { ...state, formData: { ...state.formData, ...action.payload } };
    case 'TOGGLE_COURSE':
      return {
        ...state,
        selectedCourses: state.selectedCourses.includes(action.payload)
          ? state.selectedCourses.filter(id => id !== action.payload)
          : [...state.selectedCourses, action.payload]
      };
    case 'TOGGLE_PERMISSION':
      return {
        ...state,
        permissions: { ...state.permissions, [action.payload]: !state.permissions[action.payload] }
      };
    case 'SET_VALIDATION_ERROR':
      return {
        ...state,
        validationErrors: { ...state.validationErrors, [action.payload.field]: action.payload.error }
      };
    case 'CLEAR_VALIDATION_ERRORS':
      return { ...state, validationErrors: {} };
    case 'RESTORE_STATE':
      return { ...state, ...action.payload };
    default:
      return state;
  }
}

const fontDisplay = "font-['Fraunces']";
const fontBody = "font-['Manrope']";
const glassPanel =
  'border border-white/25 bg-black/30 text-white shadow-[0_18px_40px_rgba(0,0,0,0.2)] backdrop-blur-xl backdrop-saturate-150';
const fieldBase =
  'h-14 w-full rounded-2xl border bg-surface px-4 text-[15px] font-medium text-text placeholder:font-normal placeholder:text-textMuted transition focus:outline-none focus:ring-4 focus:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-50';
const fieldTone = (error?: string) =>
  error ? 'border-error focus:border-error' : 'border-outline hover:border-text/30 focus:border-primary';
const labelClass = 'mb-2 flex items-center justify-between text-[12px] font-extrabold uppercase tracking-[0.1em] text-textMuted';

type StepKey = 'role' | 'profile' | 'institution' | 'courses' | 'staff' | 'permissions';

const STEP_LABELS: Record<StepKey, { label: string; hint: string }> = {
  role: { label: 'Your role', hint: 'Student or lecturer' },
  profile: { label: 'Your profile', hint: 'Photo and phone number' },
  institution: { label: 'Your institution', hint: 'Where you study or teach' },
  courses: { label: 'Your courses', hint: 'Add them to your dashboard' },
  staff: { label: 'Your details', hint: 'Staff ID and a quick review' },
  permissions: { label: 'Your preferences', hint: 'Location, alerts and theme' },
};

const LEVEL_CHOICES = ['100', '200', '300', '400', '500'];

interface TextFieldProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  error?: string;
  hint?: string;
  optional?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  autoComplete?: string;
}

const TextField: React.FC<TextFieldProps> = ({
  id, name, label, value, onChange, placeholder, icon, error, hint, optional, inputMode, autoComplete,
}) => (
  <div>
    <label htmlFor={id} className={labelClass}>
      <span>{label}</span>
      {optional && <span className="text-[11px] font-semibold normal-case tracking-normal">Optional</span>}
    </label>
    <div className="relative">
      {icon && (
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" aria-hidden="true">
          {icon}
        </span>
      )}
      <input
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={`${fieldBase} ${fieldTone(error)} ${icon ? 'pl-12' : ''}`}
      />
    </div>
    {error ? (
      <p id={`${id}-error`} role="alert" className="mt-2 flex items-center gap-1.5 text-[13px] font-semibold text-error">
        <AlertCircle size={14} aria-hidden="true" />
        {error}
      </p>
    ) : (
      hint && <p id={`${id}-hint`} className="mt-2 text-[13px] text-textMuted">{hint}</p>
    )}
  </div>
);

interface SelectFieldProps {
  id: string;
  label: string;
  ariaLabel: string;
  value: number | null;
  onChange: (value: number | null) => void;
  options: { value: number; label: string }[];
  placeholder: string;
  icon: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  error?: string;
  hint?: string;
  footer?: React.ReactNode;
}

const SelectField: React.FC<SelectFieldProps> = ({
  id, label, ariaLabel, value, onChange, options, placeholder, icon, loading, disabled, error, hint, footer,
}) => (
  <div>
    <label htmlFor={id} className={labelClass}>{label}</label>
    {loading ? (
      <div className="h-14 w-full animate-pulse rounded-2xl bg-black/[0.05] dark:bg-white/[0.08]" aria-hidden="true" />
    ) : (
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" aria-hidden="true">{icon}</span>
        <select
          id={id}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
          disabled={disabled}
          aria-required="true"
          aria-label={ariaLabel}
          aria-invalid={Boolean(error)}
          className={`${fieldBase} ${fieldTone(error)} cursor-pointer appearance-none pl-12 pr-12`}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-textMuted" aria-hidden="true" />
      </div>
    )}
    {error ? (
      <p role="alert" className="mt-2 flex items-center gap-1.5 text-[13px] font-semibold text-error">
        <AlertCircle size={14} aria-hidden="true" />
        {error}
      </p>
    ) : (
      hint && !loading && <p className="mt-2 text-[13px] text-textMuted">{hint}</p>
    )}
    {footer}
  </div>
);

interface StepRailProps {
  keys: StepKey[];
  current: number;
}

const StepRail: React.FC<StepRailProps> = ({ keys, current }) => (
  <ol className="space-y-1" aria-label="Onboarding steps">
    {keys.map((key, i) => {
      const n = i + 1;
      const done = current > n;
      const active = current === n;
      return (
        <li key={key} aria-current={active ? 'step' : undefined} className="relative flex gap-4 pb-6 last:pb-0">
          {i < keys.length - 1 && (
            <span
              className={`absolute left-[17px] top-10 h-[calc(100%-2.5rem)] w-px ${done ? 'bg-primary' : 'bg-white/25'}`}
              aria-hidden="true"
            />
          )}
          <span
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold transition-colors ${
              done ? 'bg-primary text-primary-foreground' : active ? 'bg-white text-[#1B1811]' : 'border border-white/30 text-white/70'
            }`}
          >
            {done ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : n}
          </span>
          <span className="pt-1">
            <span className={`block text-[15px] font-bold leading-tight ${active || done ? 'text-white' : 'text-white/60'}`}>
              {STEP_LABELS[key].label}
            </span>
            <span className={`block text-[13px] ${active ? 'text-white/80' : 'text-white/50'}`}>{STEP_LABELS[key].hint}</span>
          </span>
        </li>
      );
    })}
  </ol>
);

export const Onboarding: React.FC = () => {
  const [state, dispatch] = useReducer(onboardingReducer, initialState);
  const { data: user } = useCurrentUser();
  const completeOnboardingMutation = useCompleteOnboarding();
  const navigate = useNavigate();

  // Redirect users who have already completed onboarding
  useEffect(() => {
    if (user?.onboarding_complete) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  // Cache utilities
  const getFromCache = <T,>(key: string): T | null => {
    try {
      const cached = localStorage.getItem(key);
      if (!cached) return null;

      const { data, timestamp }: CachedData<T> = JSON.parse(cached);
      if (Date.now() - timestamp > CACHE_DURATION) {
        localStorage.removeItem(key);
        return null;
      }
      return data;
    } catch {
      return null;
    }
  };

  const saveToCache = <T,>(key: string, data: T) => {
    try {
      const cached: CachedData<T> = { data, timestamp: Date.now() };
      localStorage.setItem(key, JSON.stringify(cached));
    } catch (err) {
      console.warn('Failed to cache data:', err);
    }
  };

  const saveOnboardingProgress = useCallback(() => {
    try {
      localStorage.setItem(CACHE_KEYS.onboarding, JSON.stringify({
        step: state.step,
        selectedRole: state.selectedRole,
        profileImage: state.profileImage,
        formData: state.formData,
        selectedInstitution: state.selectedInstitution,
        selectedCollege: state.selectedCollege,
        selectedDepartment: state.selectedDepartment,
        selectedCourses: state.selectedCourses,
        permissions: state.permissions
      }));
    } catch (err) {
      console.warn('Failed to save onboarding progress:', err);
    }
  }, [state]);

  // Restore onboarding progress on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CACHE_KEYS.onboarding);
      if (saved) {
        const parsed = JSON.parse(saved);
        dispatch({ type: 'RESTORE_STATE', payload: parsed });
      }
    } catch (err) {
      console.warn('Failed to restore onboarding progress:', err);
    }
  }, []);

  // Auto-save progress whenever state changes
  useEffect(() => {
    saveOnboardingProgress();
  }, [saveOnboardingProgress]);

  // Fetch institutions on mount
  useEffect(() => {
    fetchInstitutions();
  }, []);

  // Fetch colleges when institution is selected
  useEffect(() => {
    if (state.selectedInstitution) {
      fetchColleges(state.selectedInstitution);
    }
  }, [state.selectedInstitution]);

  // Fetch departments when college is selected
  useEffect(() => {
    if (state.selectedCollege) {
      fetchDepartments(state.selectedCollege);
    }
  }, [state.selectedCollege]);

  // Fetch courses when user selects student role and reaches course selection step
  useEffect(() => {
    if (state.selectedRole === UserRole.STUDENT && state.step === 4) {
      fetchCourses();
    }
  }, [state.selectedRole, state.step]);

  const fetchInstitutions = async () => {
    const cached = getFromCache<Institution[]>(CACHE_KEYS.institutions);
    if (cached && cached.length > 0) {
      dispatch({ type: 'SET_INSTITUTIONS', payload: cached });
    }

    try {
      dispatch({ type: 'SET_INSTITUTIONS_LOADING', payload: true });
      dispatch({ type: 'SET_INSTITUTIONS_ERROR', payload: '' });
      const data = await institutionsApi.getAllInstitutions();
      const activeInstitutions = data.filter(inst => inst.is_active !== false);
      dispatch({ type: 'SET_INSTITUTIONS', payload: activeInstitutions });
      saveToCache(CACHE_KEYS.institutions, activeInstitutions);
    } catch (err) {
      console.error('Error fetching institutions:', err);
      if (!cached || cached.length === 0) {
        dispatch({ type: 'SET_INSTITUTIONS', payload: [] });
        dispatch({ type: 'SET_INSTITUTIONS_ERROR', payload: 'Failed to load institutions. Please retry.' });
      }
    } finally {
      dispatch({ type: 'SET_INSTITUTIONS_LOADING', payload: false });
    }
  };


  const fetchColleges = async (institutionId: number) => {
    const cacheKey = `${CACHE_KEYS.colleges}_${institutionId}`;
    const cached = getFromCache<College[]>(cacheKey);
    if (cached) {
      dispatch({ type: 'SET_COLLEGES', payload: cached });
      return;
    }

    try {
      dispatch({ type: 'SET_COLLEGES_LOADING', payload: true });
      const data = await institutionsApi.getCollegesByInstitution(institutionId);
      const activeColleges = data.filter(col => col.is_active);
      dispatch({ type: 'SET_COLLEGES', payload: activeColleges });
      saveToCache(cacheKey, activeColleges);
    } catch (err) {
      console.error('Error fetching colleges:', err);
      dispatch({ type: 'SET_COLLEGES', payload: [] });
    } finally {
      dispatch({ type: 'SET_COLLEGES_LOADING', payload: false });
    }
  };

  const fetchDepartments = async (collegeId: number) => {
    const cacheKey = `${CACHE_KEYS.departments}_${collegeId}`;
    const cached = getFromCache<Department[]>(cacheKey);
    if (cached) {
      dispatch({ type: 'SET_DEPARTMENTS', payload: cached });
      return;
    }

    try {
      dispatch({ type: 'SET_DEPARTMENTS_LOADING', payload: true });
      const data = await institutionsApi.getDepartmentsByCollege(collegeId);
      const activeDepartments = data.filter(dept => dept.is_active);
      dispatch({ type: 'SET_DEPARTMENTS', payload: activeDepartments });
      saveToCache(cacheKey, activeDepartments);
    } catch (err) {
      console.error('Error fetching departments:', err);
      dispatch({ type: 'SET_DEPARTMENTS', payload: [] });
    } finally {
      dispatch({ type: 'SET_DEPARTMENTS_LOADING', payload: false });
    }
  };

  const fetchCourses = async () => {
    try {
      dispatch({ type: 'SET_COURSES_LOADING', payload: true });
      dispatch({ type: 'SET_COURSES_ERROR', payload: '' });
      const data = await coursesApi.getAllCourses();
      const activeCourses = data.filter(course => course.is_active);
      dispatch({ type: 'SET_COURSES', payload: activeCourses });
    } catch (err: any) {
      dispatch({ type: 'SET_COURSES_ERROR', payload: err.message || 'Failed to load courses' });
      console.error('Error fetching courses:', err);
      dispatch({ type: 'SET_COURSES', payload: [] });
    } finally {
      dispatch({ type: 'SET_COURSES_LOADING', payload: false });
    }
  };

  // Calculate total steps based on role
  const totalSteps = 5;

  // Validation function
  const validateStep = (): boolean => {
    dispatch({ type: 'CLEAR_VALIDATION_ERRORS' });

    if (state.step === 1 && !state.selectedRole) {
      dispatch({ type: 'SET_ERROR', payload: 'Please select a role to continue' });
      return false;
    }

    if (state.step === 2) {
      if (state.formData.phoneNumber && state.formData.phoneNumber.trim()) {
        // More restrictive phone validation: must start with + and have at least 10 digits
        const phoneRegex = /^\+?\d{10,15}$/;
        const cleanedPhone = state.formData.phoneNumber.replace(/[\s\-\(\)]/g, '');
        if (!phoneRegex.test(cleanedPhone)) {
          dispatch({ type: 'SET_VALIDATION_ERROR', payload: { field: 'phoneNumber', error: 'Invalid phone number. Must be 10-15 digits, optionally starting with +' } });
          return false;
        }
      }
    }

    if (state.step === 3) {
      if (!state.selectedInstitution) {
        dispatch({ type: 'SET_VALIDATION_ERROR', payload: { field: 'institution', error: 'Please select an institution' } });
        return false;
      }
      if (!state.selectedCollege) {
        dispatch({ type: 'SET_VALIDATION_ERROR', payload: { field: 'college', error: 'Please select a college/faculty' } });
        return false;
      }
      if (!state.selectedDepartment) {
        dispatch({ type: 'SET_VALIDATION_ERROR', payload: { field: 'department', error: 'Please select a department' } });
        return false;
      }

      if (state.selectedRole === UserRole.STUDENT || state.selectedRole === UserRole.CLASS_REP) {
        if (!state.formData.matricNumber.trim()) {
          dispatch({ type: 'SET_VALIDATION_ERROR', payload: { field: 'matricNumber', error: 'Matriculation number is required' } });
          return false;
        }
        if (!state.formData.level.trim()) {
          dispatch({ type: 'SET_VALIDATION_ERROR', payload: { field: 'level', error: 'Level is required' } });
          return false;
        }
      }

    }

    if (state.step === 4 && state.selectedRole === UserRole.LECTURER) {
      if (!state.formData.staffId.trim()) {
        dispatch({ type: 'SET_VALIDATION_ERROR', payload: { field: 'staffId', error: 'Staff ID is required' } });
        return false;
      }
    }

    return true;
  };

  const handleNext = async () => {
    if (!validateStep()) {
      return;
    }

    if (state.step < totalSteps) {
      dispatch({ type: 'SET_STEP', payload: state.step + 1, direction: 1 });
    } else {
      // Complete onboarding
      if (state.selectedRole) {
        dispatch({ type: 'SET_ERROR', payload: '' });

        // If the profile image is a base64 data-URI, upload it to Cloudinary first
        let avatarUrl: string | undefined;
        if (state.profileImage) {
          if (state.profileImage.startsWith('data:')) {
            try {
              avatarUrl = await authApi.uploadAvatar(state.profileImage);
            } catch (err: any) {
              dispatch({ type: 'SET_ERROR', payload: err.message || 'Failed to upload profile photo. Please try again.' });
              return;
            }
          } else {
            // Already a remote URL (e.g. Google avatar)
            avatarUrl = state.profileImage;
          }
        }

        // Prepare onboarding data
        const onboardingData = {
          role: state.selectedRole,
          first_name: user?.full_name || undefined,
          phone_number: state.formData.phoneNumber || undefined,
          matric_number: state.formData.matricNumber || undefined,
          department: state.selectedDepartment?.toString() || state.formData.department || undefined,
          level: state.formData.level || undefined,
          staff_id: state.formData.staffId || undefined,
          courses: state.selectedCourses.length > 0 ? state.selectedCourses.join(',') : undefined,
          assigned_lecturer: state.formData.assignedLecturer || undefined,
          institution: state.selectedInstitution || undefined,
          college: state.selectedCollege || undefined,
          avatar_url: avatarUrl,
          notifications_enabled: state.permissions.notifications,
          location_enabled: state.permissions.location,
          dark_mode: state.permissions.darkMode,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        };

        completeOnboardingMutation.mutate(onboardingData);

        // Clear saved progress after successful completion
        localStorage.removeItem(CACHE_KEYS.onboarding);
      }
    }
  };

  const handleBack = () => {
    if (state.step > 1) {
      dispatch({ type: 'SET_STEP', payload: state.step - 1, direction: -1 });
    }
  };

  const togglePermission = (key: 'notifications' | 'location' | 'darkMode') => {
    dispatch({ type: 'TOGGLE_PERMISSION', payload: key });
    if (key === 'darkMode') {
      document.documentElement.classList.toggle('dark', !state.permissions.darkMode);
    }
  };

  const toggleCourseSelection = (courseId: number) => {
    dispatch({ type: 'TOGGLE_COURSE', payload: courseId });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'UPDATE_FORM_DATA', payload: { [e.target.name]: e.target.value } });
    // Clear validation error for this field
    if (state.validationErrors[e.target.name]) {
      const newErrors = { ...state.validationErrors };
      delete newErrors[e.target.name];
      dispatch({ type: 'SET_VALIDATION_ERROR', payload: { field: e.target.name, error: '' } });
    }
  };

  const handleImageUpload = async (e?: React.ChangeEvent<HTMLInputElement>) => {
    dispatch({ type: 'SET_PHOTO_ERROR', payload: '' });

    if (e && e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        dispatch({ type: 'SET_PHOTO_ERROR', payload: 'Image size must be less than 5MB' });
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        dispatch({ type: 'SET_PHOTO_ERROR', payload: 'Please select a valid image file' });
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => {
        dispatch({ type: 'SET_PHOTO_ERROR', payload: 'Failed to read image file' });
      };
      reader.onload = (event) => {
        if (event.target?.result) {
          dispatch({ type: 'SET_PENDING_IMAGE', payload: event.target.result as string });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCameraClick = async () => {
    try {
      dispatch({ type: 'SET_PHOTO_ERROR', payload: '' });
      const { CameraService } = await import('../../services/camera');
      const photoData = await CameraService.capturePhoto({
        quality: 80,
        allowEditing: true,
        width: 512,
        height: 512,
      });

      if (photoData) {
        dispatch({ type: 'SET_PENDING_IMAGE', payload: photoData });
      }
    } catch (error: any) {
      console.error('Camera error:', error);
      dispatch({ type: 'SET_PHOTO_ERROR', payload: error.message || 'Failed to capture photo. Try uploading from gallery.' });

      // Fallback to file input if camera fails
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.onchange = (e) => handleImageUpload(e as unknown as React.ChangeEvent<HTMLInputElement>);
      fileInput.click();
    }
  };

  const confirmImage = () => {
    dispatch({ type: 'SET_PROFILE_IMAGE', payload: state.pendingImage });
  };

  const cancelImage = () => {
    dispatch({ type: 'SET_PENDING_IMAGE', payload: null });
  };

  const variants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 50 : -50,
      opacity: 0
    }),
    center: {
      x: 0,
      opacity: 1
    },
    exit: (direction: number) => ({
      x: direction < 0 ? 50 : -50,
      opacity: 0
    })
  };

  // --- Layout, step content and navigation ---

  const [courseQuery, setCourseQuery] = React.useState('');
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const firstRender = React.useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    headingRef.current?.focus({ preventScroll: true });
  }, [state.step]);

  const isStudent = state.selectedRole === UserRole.STUDENT;
  const isLecturer = state.selectedRole === UserRole.LECTURER;
  const stepKeys: StepKey[] = isStudent
    ? ['role', 'profile', 'institution', 'courses', 'permissions']
    : ['role', 'profile', 'institution', 'staff', 'permissions'];
  const currentKey = stepKeys[state.step - 1] ?? 'role';
  const firstName = user?.full_name?.trim().split(/\s+/)[0];
  const nextDisabled =
    (state.step === 1 && !state.selectedRole) ||
    state.pendingImage !== null ||
    completeOnboardingMutation.isPending;

  const accent = (text: string) => <em className="font-normal italic">{text}</em>;

  const stepMeta: Record<StepKey, { title: React.ReactNode; subtitle: string }> = {
    role: {
      title: <>How will you use {accent('Presently')}?</>,
      subtitle: 'Choose the one that fits you best.',
    },
    profile: {
      title: firstName ? <>Welcome, {accent(firstName)}</> : <>Welcome to {accent('Presently')}</>,
      subtitle: 'Add a profile photo and a phone number. Both are optional.',
    },
    institution: {
      title: <>Where do you {accent(isLecturer ? 'teach' : 'study')}?</>,
      subtitle: 'Pick your institution, then narrow it down to your department.',
    },
    courses: {
      title: <>Pick your {accent('courses')}</>,
      subtitle: 'Choose the courses you are taking. You can skip this and register later.',
    },
    staff: {
      title: <>Confirm your {accent('details')}</>,
      subtitle: 'Add your staff ID and check that everything looks right.',
    },
    permissions: {
      title: <>Set up your {accent('app')}</>,
      subtitle: isLecturer ? 'Choose what suits you.' : 'Location is used to verify attendance. Choose what suits you.',
    },
  };

  const renderRoleSelection = () => {
    const roles = [
      {
        id: UserRole.STUDENT,
        icon: GraduationCap,
        label: 'Student',
        desc: 'I want to check in to classes and keep track of my attendance.',
        features: ['Check in to class sessions', 'Register your courses', 'See your attendance record'],
      },
      {
        id: UserRole.LECTURER,
        icon: Briefcase,
        label: 'Lecturer',
        desc: 'I want to run my classes, record attendance and export reports.',
        features: ['Create attendance sessions', 'Generate reports', 'Manage your courses'],
      },
    ];

    return (
      <div className="grid gap-4 sm:grid-cols-2" role="group" aria-label="Choose your role">
        {roles.map((role) => {
          const selected = state.selectedRole === role.id;
          return (
            <button
              key={role.id}
              type="button"
              aria-pressed={selected}
              onClick={() => dispatch({ type: 'SET_ROLE', payload: role.id })}
              className={`group relative flex flex-col rounded-[1.75rem] border-2 bg-surface p-6 text-left transition duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                selected
                  ? 'border-text shadow-[0_14px_34px_rgba(27,24,17,0.14)]'
                  : 'border-outline hover:-translate-y-0.5 hover:border-text/40'
              }`}
            >
              <span className="flex items-start justify-between">
                <span
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl transition-colors ${
                    selected ? 'bg-primary text-primary-foreground' : 'bg-black/[0.05] dark:bg-white/[0.08] text-text'
                  }`}
                >
                  <role.icon size={26} aria-hidden="true" />
                </span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition ${
                    selected ? 'border-text bg-text text-background' : 'border-outline'
                  }`}
                  aria-hidden="true"
                >
                  {selected && <Check size={14} strokeWidth={3} />}
                </span>
              </span>
              <span className={`${fontDisplay} mt-8 block text-[30px] font-semibold leading-none tracking-[-0.01em]`}>{role.label}</span>
              <span className="mt-3 block text-[15px] leading-relaxed text-textMuted">{role.desc}</span>
              <ul className="mt-6 space-y-2.5 border-t border-outline pt-5">
                {role.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2.5 text-[14px] font-semibold">
                    <Check size={15} className="shrink-0 text-text" strokeWidth={3} aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>
    );
  };

  const renderPersonalDetails = () => (
    <div className="grid gap-8 md:grid-cols-[200px_1fr] md:items-start">
      <div className="flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={handleCameraClick}
          aria-label="Upload profile photo"
          disabled={state.pendingImage !== null}
          className="group relative h-44 w-44 overflow-hidden rounded-full border-2 border-dashed border-outline bg-surface transition hover:border-text/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary md:h-[200px] md:w-[200px]"
        >
          {state.pendingImage ? (
            <img src={state.pendingImage} alt="Preview of your new profile photo" className="h-full w-full object-cover opacity-80" />
          ) : state.profileImage ? (
            <img src={state.profileImage} alt="Your profile photo" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full flex-col items-center justify-center gap-2 text-textMuted transition group-hover:text-text">
              <Camera size={30} aria-hidden="true" />
              <span className="text-[13px] font-bold">Add a photo</span>
            </span>
          )}
        </button>

        {state.pendingImage ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cancelImage}
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-outline px-5 text-sm font-bold transition hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <X size={15} aria-hidden="true" /> Retake
            </button>
            <button
              type="button"
              onClick={confirmImage}
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-95"
            >
              <Check size={15} strokeWidth={3} aria-hidden="true" /> Use photo
            </button>
          </div>
        ) : state.profileImage ? (
          <button
            type="button"
            onClick={handleCameraClick}
            className="text-sm font-bold underline underline-offset-4 hover:text-textMuted"
          >
            Change photo
          </button>
        ) : (
          <p className="text-center text-[13px] text-textMuted">JPG or PNG, up to 5MB</p>
        )}

        {state.photoError && (
          <p role="alert" className="flex items-center gap-2 rounded-full bg-error/10 px-3 py-2 text-[13px] font-semibold text-error">
            <AlertCircle size={15} aria-hidden="true" />
            {state.photoError}
          </p>
        )}
      </div>

      <div className="space-y-6">
        {user?.full_name && (
          <div>
            <span className={labelClass}>Full name</span>
            <p className="flex h-14 items-center rounded-2xl bg-black/[0.05] dark:bg-white/[0.08] px-4 text-[15px] font-semibold">{user.full_name}</p>
          </div>
        )}
        <TextField
          id="phone-number"
          name="phoneNumber"
          label="Phone number"
          optional
          placeholder="+234 800 000 0000"
          icon={<Smartphone size={18} />}
          inputMode="tel"
          autoComplete="tel"
          value={state.formData.phoneNumber}
          onChange={handleInputChange}
          error={state.validationErrors.phoneNumber}
        />
      </div>
    </div>
  );

  const renderAcademicDetails = () => {
    const needsMatric = state.selectedRole === UserRole.STUDENT || state.selectedRole === UserRole.CLASS_REP;
    const collegeLocked = !state.selectedInstitution;
    const departmentLocked = !state.selectedCollege;

    return (
      <div className="space-y-8">
        <section className="space-y-5" aria-label="Institution">
          <SelectField
            id="institution-select"
            label="University"
            ariaLabel="Select your university or institution"
            icon={<Building2 size={18} />}
            placeholder="Select your institution"
            loading={state.institutionsLoading}
            value={state.selectedInstitution}
            onChange={(value) => dispatch({ type: 'SET_SELECTED_INSTITUTION', payload: value })}
            options={state.institutions.map((inst) => ({ value: inst.id, label: `${inst.short_name} - ${inst.full_name}` }))}
            error={state.validationErrors.institution}
            footer={
              !state.institutionsLoading && (state.institutionsError || state.institutions.length === 0) ? (
                <div className="mt-2 flex items-center gap-2 text-[13px]">
                  <span className={state.institutionsError ? 'font-semibold text-error' : 'text-textMuted'}>
                    {state.institutionsError || 'No institutions available yet.'}
                  </span>
                  <button type="button" onClick={fetchInstitutions} className="font-bold underline underline-offset-4">
                    {state.institutionsError ? 'Retry' : 'Refresh'}
                  </button>
                </div>
              ) : null
            }
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              id="college-select"
              label="Faculty"
              ariaLabel="Select your faculty or college"
              icon={<Layers size={18} />}
              placeholder="Select faculty"
              loading={state.collegesLoading && !collegeLocked}
              disabled={collegeLocked || state.colleges.length === 0}
              hint={collegeLocked ? 'Choose your institution first' : undefined}
              value={state.selectedCollege}
              onChange={(value) => dispatch({ type: 'SET_SELECTED_COLLEGE', payload: value })}
              options={state.colleges.map((col) => ({ value: col.id, label: `${col.code} - ${col.name}` }))}
              error={state.validationErrors.college}
            />
            <SelectField
              id="department-select"
              label="Department"
              ariaLabel="Select your department"
              icon={<BookOpen size={18} />}
              placeholder="Select department"
              loading={state.departmentsLoading && !departmentLocked}
              disabled={departmentLocked || state.departments.length === 0}
              hint={departmentLocked ? 'Choose your faculty first' : undefined}
              value={state.selectedDepartment}
              onChange={(value) => dispatch({ type: 'SET_SELECTED_DEPARTMENT', payload: value })}
              options={state.departments.map((dept) => ({ value: dept.id, label: `${dept.code} - ${dept.name}` }))}
              error={state.validationErrors.department}
            />
          </div>
        </section>

        {(needsMatric || state.selectedRole === UserRole.CLASS_REP) && (
        <section className="space-y-5 border-t border-outline pt-8" aria-label="Your details">
          {needsMatric && (
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="matric-number"
                name="matricNumber"
                label="Matriculation Number"
                placeholder="e.g. ENG/2021/001"
                icon={<Hash size={18} />}
                value={state.formData.matricNumber}
                onChange={handleInputChange}
                error={state.validationErrors.matricNumber}
              />
              <div>
                <TextField
                  id="level"
                  name="level"
                  label="Level"
                  placeholder="e.g. 300"
                  inputMode="numeric"
                  value={state.formData.level}
                  onChange={handleInputChange}
                  error={state.validationErrors.level}
                />
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {LEVEL_CHOICES.map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      aria-pressed={state.formData.level === choice}
                      onClick={() => dispatch({ type: 'UPDATE_FORM_DATA', payload: { level: choice } })}
                      className={`h-9 min-h-0 min-w-0 rounded-full border px-3.5 text-[13px] font-bold transition ${
                        state.formData.level === choice
                          ? 'border-text bg-text text-background'
                          : 'border-outline hover:border-text/40'
                      }`}
                    >
                      {choice}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {state.selectedRole === UserRole.CLASS_REP && (
            <TextField
              id="assigned-lecturer"
              name="assignedLecturer"
              label="Assigned Lecturer / Course"
              placeholder="Dr. Smith - CS402"
              value={state.formData.assignedLecturer}
              onChange={handleInputChange}
            />
          )}

        </section>
        )}
      </div>
    );
  };

  const renderStaffDetails = () => {
    const institution = state.institutions.find((i) => i.id === state.selectedInstitution);
    const college = state.colleges.find((c) => c.id === state.selectedCollege);
    const department = state.departments.find((d) => d.id === state.selectedDepartment);
    const rows: { label: string; value?: string; step: number }[] = [
      { label: 'Name', value: user?.full_name, step: 2 },
      { label: 'Phone', value: state.formData.phoneNumber.trim() || undefined, step: 2 },
      { label: 'Institution', value: institution ? institution.full_name : undefined, step: 3 },
      { label: 'Faculty', value: college?.name, step: 3 },
      { label: 'Department', value: department?.name, step: 3 },
    ];

    return (
      <div className="space-y-8">
        <TextField
          id="staff-id"
          name="staffId"
          label="Staff ID"
          placeholder="e.g. STF/001"
          icon={<Hash size={18} />}
          hint="Use the ID your institution gave you."
          value={state.formData.staffId}
          onChange={handleInputChange}
          error={state.validationErrors.staffId}
        />

        <section aria-label="Your details so far" className="rounded-[1.5rem] border-2 border-outline bg-surface p-2">
          <dl>
            {rows.map((row, i) => (
              <div
                key={row.label}
                className={`flex items-center justify-between gap-4 px-4 py-3.5 ${i > 0 ? 'border-t border-outline' : ''}`}
              >
                <div className="min-w-0">
                  <dt className="text-[12px] font-extrabold uppercase tracking-[0.1em] text-textMuted">{row.label}</dt>
                  <dd className={`truncate text-[15px] font-semibold ${row.value ? '' : 'text-textMuted'}`}>
                    {row.value ?? 'Not added'}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'SET_STEP', payload: row.step, direction: -1 })}
                  className="shrink-0 text-sm font-bold underline underline-offset-4 hover:text-textMuted"
                  aria-label={`Edit ${row.label.toLowerCase()}`}
                >
                  Edit
                </button>
              </div>
            ))}
          </dl>
        </section>
      </div>
    );
  };

  const renderCourseRegistration = () => {
    const query = courseQuery.trim().toLowerCase();
    const visible = state.courses.filter(
      (c) => !query || c.code.toLowerCase().includes(query) || c.title.toLowerCase().includes(query)
    );

    if (state.coursesLoading) {
      return (
        <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-black/[0.05] dark:bg-white/[0.08]" />
          ))}
        </div>
      );
    }

    if (state.coursesError) {
      return (
        <div className="flex flex-col items-start gap-4 rounded-2xl border border-error/20 bg-error/10 p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-error">
            <AlertCircle size={18} aria-hidden="true" />
            {state.coursesError}
          </p>
          <button
            type="button"
            onClick={fetchCourses}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-text px-5 text-sm font-bold text-background"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Retry loading courses
          </button>
        </div>
      );
    }

    if (state.courses.length === 0) {
      return (
        <p className="rounded-2xl bg-black/[0.05] dark:bg-white/[0.08] p-6 text-center text-sm text-textMuted">
          No courses available at the moment. You can continue and register later.
        </p>
      );
    }

    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" aria-hidden="true" />
            <input
              type="search"
              value={courseQuery}
              onChange={(e) => setCourseQuery(e.target.value)}
              placeholder="Search by code or title"
              aria-label="Search courses"
              className={`${fieldBase} ${fieldTone()} pl-12`}
            />
          </div>
          <span
            className="shrink-0 rounded-full bg-text px-4 py-2 text-[13px] font-extrabold text-background"
            aria-live="polite"
            aria-atomic="true"
          >
            {state.selectedCourses.length} selected
          </span>
        </div>

        {visible.length === 0 ? (
          <p className="rounded-2xl bg-black/[0.05] dark:bg-white/[0.08] p-6 text-center text-sm text-textMuted">No courses match “{courseQuery}”.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2" role="listbox" aria-label="Available courses" aria-multiselectable="true">
            {visible.map((course) => {
              const isSelected = state.selectedCourses.includes(course.id);
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => toggleCourseSelection(course.id)}
                  role="option"
                  aria-selected={isSelected}
                  aria-label={`${isSelected ? 'Deselect' : 'Select'} course ${course.code} – ${course.title}`}
                  className={`flex items-start justify-between gap-3 rounded-2xl border-2 bg-surface p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    isSelected ? 'border-text shadow-[0_10px_24px_rgba(27,24,17,0.1)]' : 'border-outline hover:border-text/40'
                  }`}
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="text-[15px] font-extrabold">{course.code}</span>
                      {course.level && (
                        <span className="rounded-full bg-black/[0.05] dark:bg-white/[0.08] px-2 py-0.5 text-[11px] font-bold text-textMuted">{course.level}L</span>
                      )}
                    </span>
                    <span className="mt-1 block text-[13px] leading-snug text-textMuted">{course.title}</span>
                    {course.lecturer_name && <span className="mt-1 block text-[12px] text-textMuted">{course.lecturer_name}</span>}
                  </span>
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition ${
                      isSelected ? 'border-text bg-text text-background' : 'border-outline text-textMuted'
                    }`}
                    aria-hidden="true"
                  >
                    {isSelected ? <Check size={14} strokeWidth={3} /> : <Plus size={14} />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderPreferences = () => (
    <div className="space-y-3" role="group" aria-label="App permissions">
      {[
        { id: 'location', label: 'Location access', desc: isLecturer ? 'Used for location-based attendance.' : 'Used to confirm you are in the room when you check in.', icon: MapPin, on: state.permissions.location },
        { id: 'notifications', label: 'Notifications', desc: 'Get alerts for classes and attendance.', icon: Bell, on: state.permissions.notifications },
        { id: 'darkMode', label: 'Dark mode', desc: 'Easier on the eyes in low light.', icon: state.permissions.darkMode ? Moon : Sun, on: state.permissions.darkMode },
      ].map((item) => (
        <div
          key={item.id}
          onClick={() => togglePermission(item.id as 'notifications' | 'location' | 'darkMode')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              togglePermission(item.id as 'notifications' | 'location' | 'darkMode');
            }
          }}
          role="switch"
          aria-checked={item.on}
          tabIndex={0}
          aria-label={`${item.label}: ${item.on ? 'enabled' : 'disabled'}. ${item.desc}`}
          className={`flex cursor-pointer items-center gap-4 rounded-[1.5rem] border-2 bg-surface p-5 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            item.on ? 'border-text' : 'border-outline hover:border-text/40'
          }`}
        >
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-colors ${
              item.on ? 'bg-primary text-primary-foreground' : 'bg-black/[0.05] dark:bg-white/[0.08] text-textMuted'
            }`}
            aria-hidden="true"
          >
            <item.icon size={22} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] font-bold">{item.label}</span>
            <span className="block text-[14px] text-textMuted">{item.desc}</span>
          </span>
          <span
            className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors ${item.on ? 'justify-end bg-text' : 'justify-start bg-outline'}`}
            aria-hidden="true"
          >
            <span className="h-6 w-6 rounded-full bg-background shadow" />
          </span>
        </div>
      ))}
    </div>
  );

  const stepBody: Record<StepKey, () => React.ReactNode> = {
    role: renderRoleSelection,
    profile: renderPersonalDetails,
    institution: renderAcademicDetails,
    courses: renderCourseRegistration,
    staff: renderStaffDetails,
    permissions: renderPreferences,
  };

  const meta = stepMeta[currentKey];

  return (
    <div className={`${fontBody} min-h-screen bg-background text-text lg:grid lg:grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[440px_minmax(0,1fr)]`}>
      <aside className="hidden p-4 lg:sticky lg:top-0 lg:block lg:h-screen">
        <div className="relative flex h-full flex-col overflow-hidden rounded-[2rem] bg-[#1B1811] text-white">
          <img
            key={isLecturer ? 'lecturer' : 'student'}
            src={isLecturer ? '/images/landing/lecturer-hall.jpg' : '/images/landing/campus-students.jpg'}
            alt={isLecturer ? 'A lecturer leans over a desk in a lecture hall to help a student with their notes' : 'Three smiling students with books walk out of a university building'}
            className={`absolute inset-0 h-full w-full animate-in fade-in duration-500 object-cover opacity-60 ${
              isLecturer ? 'object-[62%_45%]' : 'origin-bottom scale-[1.2] object-[48%_60%]'
            }`}
          />
          <div className="relative flex h-full flex-col p-8">
            <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
              <img src="/logo.webp" alt="" className="h-7 w-auto" />
              Presently
            </Link>
            <div className="mt-10 hidden [@media(min-height:800px)]:block">
              <h2 className={`${fontDisplay} text-[40px] font-semibold leading-[1.05] tracking-[-0.02em]`}>
                Let’s get you <em className="font-normal italic">set up</em>
              </h2>
              <p className="mt-3 max-w-[300px] text-[15px] text-white/80">{isLecturer ? 'A few quick steps and you can start your first session.' : 'A few quick steps and you are ready for your first class.'}</p>
            </div>
            <div className={`${glassPanel} mt-auto rounded-3xl p-6`}>
              <StepRail keys={stepKeys} current={state.step} />
            </div>
            <p className="mt-4 text-[11px] text-white/60">Photo: {isLecturer ? 'Yan Krukov' : 'Keira Burton'} / Pexels</p>
          </div>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col">
        <header className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-14 lg:py-6">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight lg:invisible">
            <img src="/logo.webp" alt="" className="h-7 w-auto" />
            Presently
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-2 text-[13px] font-semibold text-textMuted sm:flex">
              <span className="h-2 w-2 rounded-full bg-[#15803D]" aria-hidden="true" />
              Progress saves automatically
            </span>
            <ThemeToggle />
          </div>
        </header>

        <div
          className="flex gap-1.5 px-5 sm:px-8 lg:hidden"
          role="progressbar"
          aria-label="Onboarding progress"
          aria-valuenow={state.step}
          aria-valuemin={1}
          aria-valuemax={totalSteps}
        >
          {stepKeys.map((key, i) => (
            <div key={key} className="h-1.5 flex-1 overflow-hidden rounded-full bg-outline">
              <div className={`h-full rounded-full bg-primary transition-all duration-700 ease-out ${state.step >= i + 1 ? 'w-full' : 'w-0'}`} />
            </div>
          ))}
        </div>

        <div aria-live="polite" aria-atomic="true" className="sr-only">
          Step {state.step} of {totalSteps}: {STEP_LABELS[currentKey].label}
        </div>

        <div
          className="mx-auto w-full max-w-[760px] flex-1 px-5 pb-10 pt-8 sm:px-8 lg:px-14 lg:pt-6"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT' && (e.target as HTMLInputElement).type !== 'search' && !nextDisabled) {
              e.preventDefault();
              handleNext();
            }
          }}
        >
          <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-textMuted">
            Step {state.step} of {totalSteps} · {STEP_LABELS[currentKey].label}
          </p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className={`${fontDisplay} mt-3 text-[36px] font-semibold leading-[1.05] tracking-[-0.02em] outline-none sm:text-[48px]`}
          >
            {meta.title}
          </h1>
          <p className="mt-3 max-w-[560px] text-[16px] leading-relaxed text-textMuted">{meta.subtitle}</p>

          {state.error && (
            <div role="alert" className="mt-6 flex items-start gap-3 rounded-2xl border border-error/20 bg-error/10 p-4 text-sm text-error">
              <AlertCircle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="flex-1 font-semibold">{state.error}</div>
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_ERROR', payload: '' })}
                className="flex h-9 w-9 items-center justify-center rounded-full text-error/70 transition-colors hover:text-error"
                aria-label="Dismiss error"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="mt-10">
            <AnimatePresence mode="wait" custom={state.direction}>
              <motion.div
                key={state.step}
                custom={state.direction}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              >
                {stepBody[currentKey]()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="sticky bottom-0 z-20 border-t border-outline bg-background/90 backdrop-blur-xl">
          <div className="mx-auto flex w-full max-w-[760px] items-center gap-3 px-5 py-4 sm:px-8 lg:px-14">
            {state.step > 1 && (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back to previous step"
                className="inline-flex h-14 shrink-0 items-center gap-1.5 rounded-full border border-outline px-5 text-[15px] font-bold transition hover:bg-black/[0.05] dark:hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <ChevronLeft size={20} aria-hidden="true" />
                <span className="hidden sm:inline">Back</span>
              </button>
            )}
            <p className="hidden flex-1 text-[13px] text-textMuted sm:block">
              {state.step === 1 && !state.selectedRole ? 'Choose a role to continue.' : ''}
            </p>
            <button
              type="button"
              className="group inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-8 text-base font-bold text-primary-foreground transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto sm:flex-none sm:min-w-[220px]"
              onClick={handleNext}
              disabled={nextDisabled}
              aria-busy={completeOnboardingMutation.isPending}
            >
              {completeOnboardingMutation.isPending ? (
                <>
                  <Loader size={20} className="animate-spin" aria-hidden="true" />
                  <span>Finalizing...</span>
                </>
              ) : (
                <>
                  <span>{state.step === totalSteps ? 'Complete profile' : 'Next step'}</span>
                  {state.step < totalSteps && (
                    <ChevronRight size={20} className="transition-transform group-hover:translate-x-1" strokeWidth={3} aria-hidden="true" />
                  )}
                </>
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
