import json
import re
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session
from app.models.lead import Lead
from app.models.ai_classification import AIClassification
from app.core.config import settings


def _get_gemini_client():
    if not settings.GEMINI_API_KEY:
        return None
    try:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        return genai.GenerativeModel("gemini-1.5-flash")
    except Exception:
        return None


def _build_prompt(lead: Lead, product_name: str, exporting_country: str) -> str:
    return f"""You are a B2B export sales analyst. Analyze the following business lead and determine if it is a relevant potential buyer for the given export product.

Product: {product_name}
Exporting Country: {exporting_country}

Lead Information:
- Company Name: {lead.company_name or 'Not provided'}
- Contact Name: {lead.contact_name or 'Not provided'}
- Designation: {lead.designation or 'Not provided'}
- Email: {lead.email or 'Not provided'}
- Website: {lead.website or 'Not provided'}
- Country: {lead.country or 'Not provided'}
- City: {lead.city or 'Not provided'}
- Business Category: {lead.category or 'Not provided'}

Please respond ONLY with a valid JSON object in this exact format:
{{
  "classification": "Business Buyer",
  "buyer_category": "Importer",
  "relevance_score": 85,
  "explanation": "Brief explanation of why this company is or is not a relevant buyer."
}}

Classification must be exactly one of:
- "Business Buyer" - a company that could realistically import or distribute this product
- "Individual Buyer" - looks like a personal contact, not a business
- "Irrelevant" - business exists but is unrelated to this product category
- "Needs Review" - insufficient information to classify confidently

buyer_category should be one of: Importer, Wholesaler, Distributor, Retailer, Wellness Store, Showroom, Online Retailer, Trading Company, Other, N/A

relevance_score must be an integer from 0 to 100.

Respond only with the JSON object, no other text."""


def classify_lead(db: Session, lead_id: int, product_name: str, exporting_country: str = "India") -> dict:
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        return {"error": "Lead not found"}

    model = _get_gemini_client()

    if not model:
        # Gemini not configured — save a placeholder classification
        classification = "Needs Review"
        buyer_category = lead.category or "Unknown"
        relevance_score = None
        explanation = "Gemini API key not configured. Manual review required."
    else:
        try:
            prompt = _build_prompt(lead, product_name, exporting_country)
            response = model.generate_content(prompt)
            raw = response.text.strip()

            # Extract JSON even if model added markdown fences
            json_match = re.search(r"\{.*\}", raw, re.DOTALL)
            if not json_match:
                raise ValueError("No JSON found in response")

            data = json.loads(json_match.group())
            classification = data.get("classification", "Needs Review")
            buyer_category = data.get("buyer_category")
            relevance_score = float(data.get("relevance_score", 0))
            explanation = data.get("explanation", "")

            # Validate classification value
            valid_classifications = ["Business Buyer", "Individual Buyer", "Irrelevant", "Needs Review"]
            if classification not in valid_classifications:
                classification = "Needs Review"

        except Exception as e:
            classification = "Needs Review"
            buyer_category = None
            relevance_score = None
            explanation = f"Classification failed: {str(e)}"

    # Upsert AI classification
    existing = db.query(AIClassification).filter(AIClassification.lead_id == lead_id).first()
    if existing:
        existing.classification = classification
        existing.buyer_category = buyer_category
        existing.relevance_score = relevance_score
        existing.explanation = explanation
        existing.classified_at = datetime.utcnow()
        db.commit()
        db.refresh(existing)
        result = existing
    else:
        ai_class = AIClassification(
            lead_id=lead_id,
            classification=classification,
            buyer_category=buyer_category,
            relevance_score=relevance_score,
            explanation=explanation,
        )
        db.add(ai_class)
        db.commit()
        db.refresh(ai_class)
        result = ai_class

    return {
        "lead_id": lead_id,
        "classification": result.classification,
        "buyer_category": result.buyer_category,
        "relevance_score": result.relevance_score,
        "explanation": result.explanation,
        "classified_at": result.classified_at,
    }


def classify_leads_bulk(db: Session, lead_ids: list, product_name: str, exporting_country: str = "India") -> list:
    results = []
    for lead_id in lead_ids:
        result = classify_lead(db, lead_id, product_name, exporting_country)
        results.append(result)
    return results
