"""
Buyer Discovery Service
Integrates: Google Places API + Google Custom Search API

When API keys are missing, returns empty results with a clear message.
No fake data is ever generated.
"""
import httpx
import re
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.search import Search
from app.schemas.lead import LeadCreate
from app.services.lead_service import create_lead


def _build_search_query(product: str, country: str, category: Optional[str], city: Optional[str], keywords: Optional[str]) -> str:
    parts = []
    if category:
        parts.append(category)
    parts.append(product)
    parts.append("importer wholesaler distributor")
    if city:
        parts.append(city)
    parts.append(country)
    if keywords:
        parts.append(keywords)
    return " ".join(parts)


def _extract_domain_from_url(url: Optional[str]) -> Optional[str]:
    if not url:
        return None
    try:
        from urllib.parse import urlparse
        parsed = urlparse(url)
        domain = parsed.netloc
        domain = re.sub(r"^www\.", "", domain.lower())
        return domain or None
    except Exception:
        return None


async def search_google_places(
    product: str,
    target_country: str,
    category: Optional[str],
    city: Optional[str],
) -> List[Dict[str, Any]]:
    """Search Google Places API for businesses matching the product and location."""
    if not settings.GOOGLE_PLACES_API_KEY:
        return []

    query = _build_search_query(product, target_country, category, city, None)
    results = []

    async with httpx.AsyncClient(timeout=15) as client:
        try:
            # Text search endpoint
            resp = await client.get(
                "https://maps.googleapis.com/maps/api/place/textsearch/json",
                params={
                    "query": query,
                    "key": settings.GOOGLE_PLACES_API_KEY,
                    "type": "establishment",
                },
            )
            data = resp.json()

            for place in data.get("results", [])[:settings.MAX_DISCOVERY_RESULTS]:
                result = {
                    "company_name": place.get("name", ""),
                    "address": place.get("formatted_address", ""),
                    "city": city or "",
                    "country": target_country,
                    "category": category or "Business",
                    "source_url": f"https://www.google.com/maps/place/?q=place_id:{place.get('place_id', '')}",
                    "phone": place.get("formatted_phone_number"),
                    "website": place.get("website"),
                    "rating": place.get("rating"),
                }

                # Try to get details if place_id available
                place_id = place.get("place_id")
                if place_id:
                    try:
                        detail_resp = await client.get(
                            "https://maps.googleapis.com/maps/api/place/details/json",
                            params={
                                "place_id": place_id,
                                "fields": "name,formatted_phone_number,website,formatted_address,international_phone_number",
                                "key": settings.GOOGLE_PLACES_API_KEY,
                            },
                        )
                        detail = detail_resp.json().get("result", {})
                        result["phone"] = detail.get("formatted_phone_number") or detail.get("international_phone_number")
                        result["website"] = detail.get("website")
                    except Exception:
                        pass

                results.append(result)

        except Exception as e:
            print(f"Google Places API error: {e}")

    return results


async def search_google_custom(
    product: str,
    target_country: str,
    category: Optional[str],
    city: Optional[str],
    keywords: Optional[str],
) -> List[Dict[str, Any]]:
    """Search using Google Custom Search API."""
    if not settings.GOOGLE_SEARCH_API_KEY or not settings.GOOGLE_SEARCH_CX:
        return []

    query = _build_search_query(product, target_country, category, city, keywords)
    results = []

    async with httpx.AsyncClient(timeout=15) as client:
        try:
            resp = await client.get(
                "https://www.googleapis.com/customsearch/v1",
                params={
                    "key": settings.GOOGLE_SEARCH_API_KEY,
                    "cx": settings.GOOGLE_SEARCH_CX,
                    "q": query,
                    "num": 10,
                    "gl": "us",  # geolocation hint
                },
            )
            data = resp.json()

            for item in data.get("items", []):
                # Extract company info from search result metadata
                title = item.get("title", "")
                link = item.get("link", "")
                snippet = item.get("snippet", "")
                domain = _extract_domain_from_url(link)

                # Try to find email in snippet (simple heuristic)
                email_match = re.search(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}", snippet)
                email = email_match.group(0) if email_match else None

                # Try to find phone in snippet
                phone_match = re.search(r"[\+\(]?[0-9][0-9\s\-\(\)]{7,}[0-9]", snippet)
                phone = phone_match.group(0) if phone_match else None

                result = {
                    "company_name": title.split(" - ")[0].split(" | ")[0].strip(),
                    "email": email,
                    "phone": phone,
                    "website": link,
                    "domain": domain,
                    "country": target_country,
                    "city": city or "",
                    "category": category or "Business",
                    "source_url": link,
                }
                results.append(result)

        except Exception as e:
            print(f"Google Custom Search API error: {e}")

    return results


async def run_discovery(
    db: Session,
    user_id: int,
    product_name: str,
    exporting_country: str,
    target_country: str,
    buyer_category: Optional[str],
    target_city: Optional[str],
    search_keywords: Optional[str],
) -> dict:
    """Run buyer discovery and save results to the database."""

    # Save search record
    search = Search(
        user_id=user_id,
        product_name=product_name,
        exporting_country=exporting_country,
        target_country=target_country,
        buyer_category=buyer_category,
        target_city=target_city,
        search_keywords=search_keywords,
    )
    db.add(search)
    db.commit()
    db.refresh(search)

    configured = bool(settings.GOOGLE_PLACES_API_KEY or (settings.GOOGLE_SEARCH_API_KEY and settings.GOOGLE_SEARCH_CX))

    if not configured:
        return {
            "new_leads": 0,
            "duplicate_leads": 0,
            "total_found": 0,
            "search_id": search.id,
            "message": "No discovery API keys configured. Please add GOOGLE_PLACES_API_KEY or GOOGLE_SEARCH_API_KEY + GOOGLE_SEARCH_CX to your .env file. Use CSV import to add leads manually.",
        }

    # Collect results from all configured sources
    all_results = []

    places_results = await search_google_places(product_name, target_country, buyer_category, target_city)
    all_results.extend(places_results)

    search_results = await search_google_custom(product_name, target_country, buyer_category, target_city, search_keywords)
    all_results.extend(search_results)

    new_leads = 0
    duplicate_leads = 0

    for result in all_results:
        company_name = result.get("company_name", "").strip()
        if not company_name or len(company_name) < 2:
            continue

        lead_data = LeadCreate(
            company_name=company_name,
            contact_name=result.get("contact_name"),
            designation=result.get("designation"),
            email=result.get("email"),
            phone=result.get("phone"),
            website=result.get("website"),
            country=result.get("country"),
            state=result.get("state"),
            city=result.get("city"),
            category=result.get("category"),
            source_url=result.get("source_url"),
        )

        lead, is_dup = create_lead(db, lead_data, search_id=search.id)
        if is_dup:
            duplicate_leads += 1
        else:
            new_leads += 1

    # Update search record with result count
    search.results_count = new_leads
    db.commit()

    return {
        "new_leads": new_leads,
        "duplicate_leads": duplicate_leads,
        "total_found": len(all_results),
        "search_id": search.id,
        "message": f"Discovery complete. Found {len(all_results)} results, saved {new_leads} new leads, {duplicate_leads} duplicates skipped.",
    }
