import math
import os
from typing import Any, Dict, List, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

app = FastAPI(
    title="RescueNet Python AI & Relief Analytics API",
    version="1.0.0",
    description="Python microservice for disaster request triage, volunteer allocation scoring, and resource demand forecasting.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Reference disaster severity profiles for TF-IDF similarity scoring
TRIAGE_CORPUS = [
    ("critical", "trapped drowning flood emergency insulin oxygen bleeding infant elderly critical immediate life danger"),
    ("high", "urgent food packets drinking water shelter family displaced rain cold clothes medicine"),
    ("medium", "needed rations blankets clothing supplies transport support temporary camp"),
    ("low", "general inquiry extra supplies follow up non urgent standby"),
]

_vectorizer = TfidfVectorizer(stop_words="english")
_corpus_matrix = _vectorizer.fit_transform([doc for _, doc in TRIAGE_CORPUS])

SUGGESTED_KITS = {
    "Food": ["Ready-to-eat Meal Packets", "Dry Rations (Rice/Dal)", "Oral Rehydration Salts (ORS)", "Energy Biscuits"],
    "Clothing": ["Thermal Blankets", "Dry Cotton Clothing Sets", "Raincoats / Tarpaulins", "Towels & Hygiene Kits"],
    "Shelter": ["Emergency Shelter Bed Allocation", "Waterproof Tarpaulin Sheet", "Sleeping Mats", "Solar Lantern"],
    "Drinking Water": ["20L Purified Water Cans", "Water Purification Tablets", "Electrolyte Sachets"],
    "Medicine": ["First Aid Trauma Kit", "Essential Prescriptions / Insulin", "Antiseptic & Bandages", "Fever & ORS Pack"],
    "Emergency Kits": ["Torch & Power Bank", "Whistle & First Aid Kit", "Waterproof Document Pouch", "Dry Ration Pack"],
}

CATEGORY_SKILLS = {
    "Food": ["logistics", "distribution", "driving", "cooking", "tamil", "english"],
    "Clothing": ["logistics", "distribution", "support", "shelter"],
    "Shelter": ["swift water rescue", "evacuation", "shelter", "first aid", "logistics"],
    "Drinking Water": ["logistics", "driving", "distribution"],
    "Medicine": ["medical triage", "first aid", "cpr", "nursing", "medical"],
    "Emergency Kits": ["first aid", "swift water rescue", "logistics"],
}


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
    )
    return round(r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a)), 2)


class AnalyzeRequestInput(BaseModel):
    category: str = "Food"
    quantity: str = ""
    description: str = ""
    urgency: str = "Medium"


class LocationModel(BaseModel):
    lat: float = 13.0827
    lng: float = 80.2707
    address: Optional[str] = ""


class VolunteerCandidate(BaseModel):
    id: str = Field(..., alias="_id")
    name: str
    availability: str = "available"
    skills: List[str] = []
    location: Optional[LocationModel] = None
    activeTaskCount: int = 0

    class Config:
        populate_by_name = True


class RecommendVolunteersInput(BaseModel):
    requestLocation: LocationModel
    category: str = "Food"
    urgency: str = "High"
    volunteers: List[VolunteerCandidate] = []


class AnalyticsInput(BaseModel):
    aidRequests: List[Dict[str, Any]] = []
    sosList: List[Dict[str, Any]] = []
    shelters: List[Dict[str, Any]] = []
    missingPersons: List[Dict[str, Any]] = []


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "RescueNet Python AI & Relief Analytics API",
        "pythonPowered": True,
    }


@app.post("/analyze-request")
def analyze_request(payload: AnalyzeRequestInput):
    text = f"{payload.category} {payload.quantity} {payload.description}".strip()
    query_vec = _vectorizer.transform([text or payload.category])
    sims = cosine_similarity(query_vec, _corpus_matrix)[0]

    urgency_base = {"Critical": 78, "High": 62, "Medium": 45, "Low": 25}.get(payload.urgency, 45)
    category_boost = {
        "Medicine": 14,
        "Shelter": 12,
        "Drinking Water": 10,
        "Food": 8,
        "Clothing": 5,
        "Emergency Kits": 9,
    }.get(payload.category, 6)

    # TF-IDF weighted adjustment from corpus match
    tfidf_boost = int(round(sims[0] * 18 + sims[1] * 10 - sims[3] * 6))
    priority_score = max(10, min(100, urgency_base + category_boost + tfidf_boost))

    if priority_score >= 82:
        recommended_urgency = "Critical"
        est_volunteers = 3
    elif priority_score >= 65:
        recommended_urgency = "High"
        est_volunteers = 2
    elif priority_score >= 40:
        recommended_urgency = "Medium"
        est_volunteers = 1
    else:
        recommended_urgency = "Low"
        est_volunteers = 1

    suggested_kit = SUGGESTED_KITS.get(payload.category, SUGGESTED_KITS["Food"])
    triage_summary = (
        f"Python Triage Score {priority_score}/100 ({recommended_urgency} priority). "
        f"Recommended {est_volunteers} volunteer(s) with {payload.category} relief kit."
    )

    return {
        "pythonPowered": True,
        "priorityScore": priority_score,
        "recommendedUrgency": recommended_urgency,
        "estimatedVolunteersNeeded": est_volunteers,
        "suggestedKit": suggested_kit,
        "triageSummary": triage_summary,
    }


@app.post("/recommend-volunteers")
def recommend_volunteers(payload: RecommendVolunteersInput):
    desired_skills = set(CATEGORY_SKILLS.get(payload.category, []))
    ranked = []

    for v in payload.volunteers:
        v_lat = v.location.lat if v.location else 13.0827
        v_lng = v.location.lng if v.location else 80.2707
        dist_km = haversine_km(payload.requestLocation.lat, payload.requestLocation.lng, v_lat, v_lng)

        avail_score = {"available": 45, "busy": 18, "offline": 0}.get(v.availability, 20)
        dist_score = max(0, 30 - min(30, dist_km * 1.5))

        v_skills_lower = [s.lower() for s in (v.skills or [])]
        skill_matches = [
            s for s in v_skills_lower if any(ds in s or s in ds for ds in desired_skills)
        ]
        skill_score = min(25, len(skill_matches) * 12 + (5 if v_skills_lower else 0))
        workload_penalty = min(15, v.activeTaskCount * 5)

        total_score = max(5, min(100, int(round(avail_score + dist_score + skill_score - workload_penalty))))

        reasons = []
        if v.availability == "available":
            reasons.append("Available now")
        else:
            reasons.append(f"Status: {v.availability}")
        reasons.append(f"{dist_km} km away")
        if skill_matches:
            reasons.append(f"Skills match {payload.category}")
        if v.activeTaskCount > 0:
            reasons.append(f"{v.activeTaskCount} active task(s)")

        ranked.append(
            {
                "_id": v.id,
                "name": v.name,
                "availability": v.availability,
                "skills": v.skills,
                "distanceKm": dist_km,
                "matchScore": total_score,
                "reason": " • ".join(reasons),
            }
        )

    ranked.sort(key=lambda item: item["matchScore"], reverse=True)
    return {
        "pythonPowered": True,
        "category": payload.category,
        "recommendations": ranked,
    }


@app.post("/analytics/demand")
def analytics_demand(payload: AnalyticsInput):
    category_counts: Dict[str, int] = {}
    pending_by_category: Dict[str, int] = {}
    critical_count = 0

    for req in payload.aidRequests:
        cat = req.get("category", "Other")
        status = req.get("status", "Pending")
        urgency = req.get("urgency", "Medium")
        category_counts[cat] = category_counts.get(cat, 0) + 1
        if status != "Delivered":
            pending_by_category[cat] = pending_by_category.get(cat, 0) + 1
        if urgency == "Critical" and status != "Delivered":
            critical_count += 1

    total_capacity = sum(int(s.get("capacity", 0) or 0) for s in payload.shelters)
    total_available_beds = sum(int(s.get("availableBeds", 0) or 0) for s in payload.shelters)
    occupancy_pct = (
        round(((total_capacity - total_available_beds) / total_capacity) * 100, 1)
        if total_capacity > 0
        else 0.0
    )

    active_sos = sum(1 for s in payload.sosList if s.get("status") != "Resolved")
    active_missing = sum(1 for m in payload.missingPersons if m.get("status") == "Missing")

    top_demand = sorted(pending_by_category.items(), key=lambda x: x[1], reverse=True)
    top_category = top_demand[0][0] if top_demand else "None"

    return {
        "pythonPowered": True,
        "summary": {
            "totalAidRequests": len(payload.aidRequests),
            "pendingAidRequests": sum(pending_by_category.values()),
            "criticalPendingRequests": critical_count,
            "topDemandCategory": top_category,
            "activeSOS": active_sos,
            "activeMissingPersons": active_missing,
            "shelterCapacity": total_capacity,
            "shelterAvailableBeds": total_available_beds,
            "shelterOccupancyPercent": occupancy_pct,
        },
        "demandByCategory": [
            {
                "category": cat,
                "total": count,
                "pending": pending_by_category.get(cat, 0),
            }
            for cat, count in category_counts.items()
        ],
    }


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="127.0.0.1", port=port)
