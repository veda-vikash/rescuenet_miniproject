const PYTHON_API_URL = process.env.PYTHON_API_URL || 'http://127.0.0.1:8000';

const fetchWithTimeout = async (path, options = {}, timeoutMs = 2500) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${PYTHON_API_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) throw new Error(`Python API HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
};

const fallbackAnalyzeRequest = ({ category = 'Food', urgency = 'Medium' }) => {
  const scoreMap = { Critical: 90, High: 72, Medium: 50, Low: 28 };
  const score = scoreMap[urgency] || 50;
  return {
    pythonPowered: false,
    priorityScore: score,
    recommendedUrgency: urgency,
    estimatedVolunteersNeeded: urgency === 'Critical' ? 3 : urgency === 'High' ? 2 : 1,
    suggestedKit: [`${category} Relief Pack`, 'Drinking Water', 'Emergency Contact Card'],
    triageSummary: `Fallback triage score ${score}/100 (${urgency} priority).`,
  };
};

const analyzeRequestWithPython = async (payload) => {
  try {
    return await fetchWithTimeout('/analyze-request', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch {
    return fallbackAnalyzeRequest(payload);
  }
};

const recommendVolunteersWithPython = async (payload) => {
  try {
    return await fetchWithTimeout('/recommend-volunteers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch {
    const ranked = (payload.volunteers || []).map((v) => ({
      _id: v._id,
      name: v.name,
      availability: v.availability || 'available',
      skills: v.skills || [],
      distanceKm: null,
      matchScore: v.availability === 'available' ? 80 : 40,
      reason: `Status: ${v.availability || 'available'}`,
    }));
    ranked.sort((a, b) => b.matchScore - a.matchScore);
    return { pythonPowered: false, category: payload.category, recommendations: ranked };
  }
};

const getAnalyticsFromPython = async (payload) => {
  try {
    return await fetchWithTimeout('/analytics/demand', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch {
    const aid = payload.aidRequests || [];
    const shelters = payload.shelters || [];
    const totalCap = shelters.reduce((s, sh) => s + (Number(sh.capacity) || 0), 0);
    const availBeds = shelters.reduce((s, sh) => s + (Number(sh.availableBeds) || 0), 0);
    return {
      pythonPowered: false,
      summary: {
        totalAidRequests: aid.length,
        pendingAidRequests: aid.filter((a) => a.status !== 'Delivered').length,
        criticalPendingRequests: aid.filter((a) => a.urgency === 'Critical' && a.status !== 'Delivered').length,
        topDemandCategory: aid[0]?.category || 'None',
        activeSOS: (payload.sosList || []).filter((s) => s.status !== 'Resolved').length,
        activeMissingPersons: (payload.missingPersons || []).filter((m) => m.status === 'Missing').length,
        shelterCapacity: totalCap,
        shelterAvailableBeds: availBeds,
        shelterOccupancyPercent: totalCap > 0 ? Number((((totalCap - availBeds) / totalCap) * 100).toFixed(1)) : 0,
      },
      demandByCategory: [],
    };
  }
};

const checkPythonHealth = async () => {
  try {
    return await fetchWithTimeout('/health', { method: 'GET' }, 1500);
  } catch (err) {
    return { status: 'offline', pythonPowered: false, error: err.message };
  }
};

module.exports = {
  analyzeRequestWithPython,
  recommendVolunteersWithPython,
  getAnalyticsFromPython,
  checkPythonHealth,
};
