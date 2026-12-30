import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ShieldAlert, UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\d{10}$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryRole = searchParams.get('role');
  const initialRole = ['citizen', 'volunteer', 'ngo', 'admin'].includes(queryRole) ? queryRole : 'citizen';

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: initialRole,
    phone: '',
    address: '',
    skills: '',
    organizationName: '',
    registrationNumber: '',
    description: '',
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (['citizen', 'volunteer', 'ngo', 'admin'].includes(queryRole)) {
      setForm((prev) => ({ ...prev, role: queryRole }));
    }
  }, [queryRole]);

  const updateField = (field, value) => {
    if (errorMsg) setErrorMsg('');
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedName = form.name.trim();
    const trimmedPhone = form.phone.trim();
    const trimmedEmail = form.email.trim();

    if (!trimmedName || !trimmedPhone || !trimmedEmail || !form.password) {
      const msg = 'Please fill in all required fields (Name, Phone, Email, and Password).';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    if (!PHONE_REGEX.test(trimmedPhone)) {
      const msg = 'Phone number must be exactly 10 digits.';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      const msg = 'Please enter a valid email address (e.g., name@gmail.com).';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    if (form.password.length < 6) {
      const msg = 'Password must be at least 6 characters long.';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    if (form.role === 'ngo' && (!form.organizationName.trim() || !form.registrationNumber.trim())) {
      const msg = 'Organization Name and Registration Number are required for NGO accounts.';
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    try {
      const user = await register({
        ...form,
        name: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        address: form.address.trim(),
        organizationName: form.organizationName.trim(),
        registrationNumber: form.registrationNumber.trim(),
        description: form.description.trim(),
      });
      toast.success(`Account created! Welcome to RescueNet, ${user.name}`);
      navigate(`/dashboard/${user.role}`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please try again.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4 py-10">
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 max-w-lg w-full p-8 space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 text-slate-900 font-extrabold text-2xl">
            <span className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </span>
            RescueNet
          </Link>
          <h1 className="text-xl font-bold text-slate-900 mt-4">Create your RescueNet account</h1>
          <p className="text-xs text-slate-500 mt-1">Choose User, NGO, or Volunteer role to join disaster relief</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span>{errorMsg}</span>
                {errorMsg.toLowerCase().includes('already registered') && (
                  <>
                    {' '}
                    <Link to="/login" className="underline font-bold text-red-800 hover:text-red-900">
                      Go to Sign in
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Account Role</label>
            <select
              value={form.role}
              onChange={(e) => updateField('role', e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="citizen">User (Request Food, Cloth, Shelter, Map, Missing Person)</option>
              <option value="volunteer">Volunteer (Help Users Directly & NGO Work)</option>
              <option value="ngo">NGO (Allocate Work to Volunteers & Help Users)</option>
              <option value="admin">Administrator (Command Center)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number <span className="font-normal text-slate-400">({form.phone.length}/10 digits)</span>
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="\d{10}"
                required
                placeholder="e.g., 9876543210"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                placeholder="name@gmail.com"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Address / Locality</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>

          {form.role === 'volunteer' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Rescue Skills (comma separated)</label>
              <input
                type="text"
                placeholder="e.g., First Aid, Swimming, Driving"
                value={form.skills}
                onChange={(e) => updateField('skills', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>
          )}

          {form.role === 'ngo' && (
            <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Organization Name</label>
                  <input
                    type="text"
                    required
                    value={form.organizationName}
                    onChange={(e) => updateField('organizationName', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Registration Number</label>
                  <input
                    type="text"
                    required
                    value={form.registrationNumber}
                    onChange={(e) => updateField('registrationNumber', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mission Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm transition disabled:opacity-60 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="text-blue-900 font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
