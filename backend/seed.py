"""
Seed script - run once to populate initial HCP and sample interaction data.
Usage: python seed.py
"""
import sys
sys.path.append('.')

from database import SessionLocal, engine
from models import Base, HCP, Interaction
from datetime import datetime, timedelta
import random

Base.metadata.create_all(bind=engine)
db = SessionLocal()

# Seed HCPs
hcps_data = [
    {"name": "Dr. Priya Sharma", "specialty": "Oncology", "hospital": "AIIMS Delhi", "email": "priya.sharma@aiims.ac.in", "territory": "North India"},
    {"name": "Dr. Rajesh Patel", "specialty": "Cardiology", "hospital": "Apollo Hospital Ahmedabad", "email": "r.patel@apollo.com", "territory": "West India"},
    {"name": "Dr. Sarah Johnson", "specialty": "Neurology", "hospital": "Max Healthcare Mumbai", "email": "sarah.j@max.com", "territory": "West India"},
    {"name": "Dr. Anil Kumar", "specialty": "Endocrinology", "hospital": "Fortis Bangalore", "email": "anil.k@fortis.com", "territory": "South India"},
    {"name": "Dr. Meena Reddy", "specialty": "Pulmonology", "hospital": "Yashoda Hospital Hyderabad", "email": "m.reddy@yashoda.com", "territory": "South India"},
    {"name": "Dr. Vikram Singh", "specialty": "Hematology", "hospital": "PGI Chandigarh", "email": "v.singh@pgi.edu.in", "territory": "North India"},
]

created_hcps = []
for h in hcps_data:
    existing = db.query(HCP).filter(HCP.email == h["email"]).first()
    if not existing:
        hcp = HCP(**h)
        db.add(hcp)
        db.commit()
        db.refresh(hcp)
        created_hcps.append(hcp)
        print(f"✅ Created HCP: {hcp.name}")
    else:
        created_hcps.append(existing)
        print(f"⏭️  HCP exists: {existing.name}")

# Seed sample interactions
sample_interactions = [
    {
        "hcp_name": "Dr. Priya Sharma",
        "interaction_type": "Meeting",
        "topics_discussed": "OncoPrime Phase III trial results, dosing protocol discussion, patient selection criteria",
        "materials_shared": "OncoPrime Phase III summary, Patient brochure",
        "samples_distributed": "OncoPrime 50mg x10",
        "sentiment": "positive",
        "outcomes": "Dr. Sharma agreed to prescribe OncoPrime for 3 eligible patients",
        "follow_up_actions": "Send full Phase III dossier, Schedule KOL meeting",
        "ai_summary": "Highly productive meeting. Dr. Sharma showed strong interest in OncoPrime's efficacy data and agreed to initiate prescriptions for suitable patients.",
        "ai_suggested_followups": ["Send Phase III dossier within 48 hrs", "Follow up on prescription initiation in 2 weeks", "Invite to upcoming KOL webinar"],
        "days_ago": 2
    },
    {
        "hcp_name": "Dr. Rajesh Patel",
        "interaction_type": "Call",
        "topics_discussed": "CardioSync patient outcomes, side effect profile, reimbursement coverage",
        "materials_shared": "CardioSync formulary guide",
        "samples_distributed": "",
        "sentiment": "neutral",
        "outcomes": "Requested additional real-world evidence data on CardioSync",
        "follow_up_actions": "Share RWE publication, Schedule in-person meeting",
        "ai_summary": "Dr. Patel remains cautiously interested but wants more real-world evidence before increasing CardioSync prescriptions.",
        "ai_suggested_followups": ["Email RWE publication today", "Book in-person clinic visit next week"],
        "days_ago": 5
    },
    {
        "hcp_name": "Dr. Anil Kumar",
        "interaction_type": "Conference",
        "topics_discussed": "DiabeCure new insulin analog, HbA1c reduction data, patient adherence program",
        "materials_shared": "DiabeCure clinical summary, Adherence program brochure",
        "samples_distributed": "DiabeCure starter pack x5",
        "sentiment": "positive",
        "outcomes": "Dr. Kumar very enthusiastic, wants to start 10 new patients on DiabeCure",
        "follow_up_actions": "Coordinate patient start forms, Enroll in adherence program",
        "ai_summary": "Excellent conference interaction. Dr. Kumar was highly engaged with DiabeCure data and committed to initiating multiple new patient starts.",
        "ai_suggested_followups": ["Send patient enrollment forms", "Follow up on first patient start", "Add to speaker bureau consideration list"],
        "days_ago": 7
    },
]

for s in sample_interactions:
    days_ago = s.pop("days_ago")
    interaction_date = datetime.utcnow() - timedelta(days=days_ago)
    interaction = Interaction(
        **s,
        interaction_date=interaction_date,
    )
    db.add(interaction)

db.commit()
print("\n✅ Seed data loaded successfully!")
print(f"   HCPs: {len(created_hcps)}")
print(f"   Sample interactions: {len(sample_interactions)}")
db.close()
