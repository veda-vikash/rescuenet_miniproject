import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  PhoneCall,
  MapPin,
  Users,
  HeartHandshake,
  AlertTriangle,
  Building2,
  ArrowRight,
  Globe,
  CheckCircle2,
  Radio,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import DisasterMap from '../components/DisasterMap';
import StatusBadge from '../components/StatusBadge';

export default function LandingPage() {
  const { user } = useAuth();
  const { lang, changeLanguage, t } = useLanguage();
  const [alerts, setAlerts] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [sosMarkers, setSosMarkers] = useState([]);
  const [missingPersons, setMissingPersons] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/alerts?activeOnly=true').catch(() => ({ data: [] })),
      api.get('/shelters').catch(() => ({ data: [] })),
      api.get('/sos/map').catch(() => ({ data: [] })),
      api.get('/missing-persons?verifiedOnly=true').catch(() => ({ data: [] })),
      api.get('/stats').catch(() => ({ data: null })),
    ]).then(([aRes, sRes, sosRes, mpRes, stRes]) => {
      setAlerts(aRes.data || []);
      setShelters(sRes.data || []);
      setSosMarkers(sosRes.data || []);
      setMissingPersons(mpRes.data || []);
      setStats(stRes.data?.counts || null);
    });
  }, []);

  const dashboardPath = user ? `/dashboard/${user.role}` : '/login';

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* 1. Navigation Bar (White Background) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md text-slate-900 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center shadow-sm">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-slate-900">RescueNet</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#sos" className="hover:text-blue-900 transition">Emergency SOS</a>
            <a href="#alerts" className="hover:text-blue-900 transition">Alerts</a>
            <a href="#shelters" className="hover:text-blue-900 transition">Relief Map & Shelters</a>
            <a href="#how-it-works" className="hover:text-blue-900 transition">How It Works</a>
            <a href="#coordination" className="hover:text-blue-900 transition">Portals</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 text-xs">
              <Globe className="w-3.5 h-3.5 text-slate-500 mx-1.5" />
              <button
                type="button"
                onClick={() => changeLanguage('en')}
                className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                  lang === 'en' ? 'bg-blue-900 text-white' : 'text-slate-600'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => changeLanguage('ta')}
                className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                  lang === 'ta' ? 'bg-blue-900 text-white' : 'text-slate-600'
                }`}
              >
                தமிழ்
              </button>
              <button
                type="button"
                onClick={() => changeLanguage('hi')}
                className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                  lang === 'hi' ? 'bg-blue-900 text-white' : 'text-slate-600'
                }`}
              >
                हिंदी
              </button>
            </div>

            {user ? (
              <Link
                to={dashboardPath}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-sm font-semibold text-white transition"
              >
                {t('dashboard')}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 transition"
                >
                  {t('login')}
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-sm font-semibold text-white transition"
                >
                  {t('register')}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 2. Hero Section (Clean White Background) */}
      <section className="relative bg-white text-slate-900 py-14 sm:py-20 px-4 sm:px-6 border-b border-slate-200">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              {/* Real-Time Disaster Relief Management System (React • Node.js • Python AI • MongoDB) */}
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-slate-900">
              {t('heroTitle')}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
              {t('heroSubtitle')} Request food, clothing, shelter, or report missing persons on the live relief map and connect directly with NGOs and Volunteers.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={user ? dashboardPath : '/login'}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-red-600 hover:bg-red-700 font-bold text-white shadow-md transition sos-pulse"
              >
                <PhoneCall className="w-5 h-5" />
                {t('sendSOS')} / Request Help
              </Link>
              <a
                href="#shelters"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 font-semibold text-slate-800 transition"
              >
                <MapPin className="w-5 h-5 text-blue-900" />
                {t('findShelters')}
              </a>
            </div>
          </div>

          {/* Live Platform Metrics Card */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Live Emergency Operations Overview
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <p className="text-2xl font-extrabold text-red-600">{stats?.activeSOS ?? sosMarkers.length}</p>
                <p className="text-xs text-slate-600 mt-1">Active SOS Requests</p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <p className="text-2xl font-extrabold text-emerald-600">{stats?.openShelters ?? shelters.length}</p>
                <p className="text-xs text-slate-600 mt-1">Open Relief Shelters</p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <p className="text-2xl font-extrabold text-amber-600">{stats?.pendingAid ?? 0}</p>
                <p className="text-xs text-slate-600 mt-1">Pending Aid Requests</p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <p className="text-2xl font-extrabold text-blue-900">{stats?.totalVolunteers ?? 0}</p>
                <p className="text-xs text-slate-600 mt-1">Registered Volunteers</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Emergency SOS Strip */}
      <section id="sos" className="py-10 px-4 sm:px-6 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto rounded-2xl border border-red-200 bg-red-50/40 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-red-600">Instant Dispatch</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Need Food, Clothing, Shelter, or Rescue?</h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              Pin your location on the map and send your requirements directly to NGOs and Volunteers, or submit an Emergency SOS and Missing Person report.
            </p>
          </div>
          <Link
            to={user ? dashboardPath : '/login'}
            className="shrink-0 inline-flex items-center gap-2.5 px-7 py-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-sm transition"
          >
            <ShieldAlert className="w-5 h-5" />
            Open Relief Portal
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* 4. Disaster Alerts Section */}
      <section id="alerts" className="py-14 px-4 sm:px-6 max-w-7xl mx-auto w-full bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-900">Real-Time Advisories</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{t('activeAlerts')}</h2>
          </div>
        </div>

        {alerts.length === 0 ? (
          <p className="text-sm text-slate-500 bg-white p-6 rounded-xl border border-slate-200">{t('noData')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {alerts.map((alert) => (
              <div key={alert._id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
                    <AlertTriangle className="w-4 h-4" />
                    {alert.disasterType}
                  </div>
                  <StatusBadge status={alert.severity} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-2">
                  {lang === 'ta' && alert.titleTa
                    ? alert.titleTa
                    : lang === 'hi' && alert.titleHi
                    ? alert.titleHi
                    : alert.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2">
                  {lang === 'ta' && alert.descriptionTa
                    ? alert.descriptionTa
                    : lang === 'hi' && alert.descriptionHi
                    ? alert.descriptionHi
                    : alert.description}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium text-slate-700">Area: {alert.affectedArea}</span>
                  <span>{new Date(alert.alertDate || alert.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Available Shelters Section + Live Map */}
      <section id="shelters" className="py-14 px-4 sm:px-6 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto space-y-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-900">Safe Zones & Live Map</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{t('availableShelters')}</h2>
          </div>

          <DisasterMap
            sosList={sosMarkers}
            shelters={shelters}
            alerts={alerts}
            missingPersons={missingPersons}
            height="420px"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {shelters.slice(0, 6).map((shelter) => (
              <div key={shelter._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-blue-900 font-bold">
                    <Building2 className="w-4 h-4 shrink-0" />
                    <h3 className="text-base leading-snug">{shelter.name}</h3>
                  </div>
                  <StatusBadge status={shelter.status} />
                </div>
                <p className="text-xs text-slate-600 mt-2">{shelter.address}</p>
                <div className="mt-4 flex items-center justify-between text-xs font-semibold bg-white border border-slate-200 p-2.5 rounded-lg">
                  <span className="text-emerald-700">Available Beds: {shelter.availableBeds}</span>
                  <span className="text-slate-600">Capacity: {shelter.capacity}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {shelter.facilities?.slice(0, 4).map((f) => (
                    <span key={f} className="px-2 py-0.5 bg-blue-50 text-blue-900 rounded-md text-[11px] font-medium">
                      {f}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. How RescueNet Works */}
      <section id="how-it-works" className="py-14 px-4 sm:px-6 max-w-7xl mx-auto w-full bg-white">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-900">Streamlined Response</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">{t('howItWorks')}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { step: '01', title: 'User Requests Help', desc: 'Users request Food, Clothing, Shelter, SOS, or report Missing Persons directly on the map.' },
            { step: '02', title: 'Python AI Prioritization', desc: 'Python FastAPI scores urgency, recommends relief kits, and matches nearby volunteers.' },
            { step: '03', title: 'NGO Allocates or Helps', desc: 'NGOs directly deliver aid or allocate work to registered Volunteers with live tracking.' },
            { step: '04', title: 'Volunteer Fulfillment', desc: 'Volunteers handle NGO-assigned work and can also help Users independently.' },
          ].map((item) => (
            <div key={item.step} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <span className="text-3xl font-black text-red-600/25">{item.step}</span>
              <h3 className="text-lg font-bold text-slate-900 mt-2">{item.title}</h3>
              <p className="text-sm text-slate-600 mt-2">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. User, NGO & Volunteer Portals (White Background) */}
      <section id="coordination" className="py-14 px-4 sm:px-6 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-red-600">Unified Relief Network</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{t('coordination')}</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Separate dedicated logins for Users, NGOs, and Volunteers — all stored in MongoDB and powered by Node.js + Python AI.
            </p>
            <ul className="space-y-2 text-sm text-slate-700 pt-2">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> User requests for Food, Cloth, Shelter, Map & Missing Persons</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> NGO work allocation to Volunteers & direct User assistance</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Separate Volunteer tabs for NGO-assigned work & independent User help</li>
            </ul>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 shadow-xs">
              <ShieldAlert className="w-8 h-8 text-red-600" />
              <h3 className="text-lg font-bold text-slate-900">User Login</h3>
              <p className="text-xs text-slate-600">Request Food, Cloth, Shelter on the interactive map and report Missing Persons.</p>
              <Link to="/register?role=citizen" className="inline-block text-xs font-bold text-blue-900 hover:underline">
                Register as User →
              </Link>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 shadow-xs">
              <HeartHandshake className="w-8 h-8 text-emerald-600" />
              <h3 className="text-lg font-bold text-slate-900">NGO Login</h3>
              <p className="text-xs text-slate-600">View user requirements on the map, help users directly, and allocate tasks to volunteers.</p>
              <Link to="/register?role=ngo" className="inline-block text-xs font-bold text-blue-900 hover:underline">
                Register as NGO →
              </Link>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 shadow-xs">
              <Users className="w-8 h-8 text-blue-900" />
              <h3 className="text-lg font-bold text-slate-900">Volunteer Login</h3>
              <p className="text-xs text-slate-600">Accept NGO-allocated tasks or help users directly with independent requests.</p>
              <Link to="/register?role=volunteer" className="inline-block text-xs font-bold text-blue-900 hover:underline">
                Register as Volunteer →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Footer (White Background) */}
      <footer className="bg-white text-slate-600 py-10 px-4 sm:px-6 border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-lg mb-2">
              <ShieldAlert className="w-5 h-5 text-red-600" />
              RescueNet
            </div>
            <p className="text-xs text-slate-500">
              Disaster Relief Management System built with React, Node.js, Python FastAPI, and MongoDB.
            </p>
          </div>
          <div>
            <h4 className="text-slate-900 font-semibold mb-2">Emergency Helplines</h4>
            <p className="text-xs">National Emergency: 112</p>
            <p className="text-xs mt-1">Disaster Helpline: 1070 / 1077</p>
            <p className="text-xs mt-1">Ambulance: 108</p>
          </div>
          <div>
            <h4 className="text-slate-900 font-semibold mb-2">Contact Control Room</h4>
            <p className="text-xs">Email: support@rescuenet.org</p>
            <p className="text-xs mt-1">State Emergency Operations Center, Chennai</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
