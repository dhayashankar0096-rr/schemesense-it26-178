"""Consolidated & fully enriched government schemes seed dataset (IT26-178 v2)."""

from app.data_seed.student_schemes import STUDENT_SCHEMES
from app.data_seed.farmer_schemes import FARMER_SCHEMES
from app.data_seed.other_schemes import OTHER_SCHEMES
from app.data_seed.expanded_schemes import EXPANDED_SCHEMES
from app.data_seed.enrichment_data import enrich_scheme

RAW_SCHEMES: list[dict] = STUDENT_SCHEMES + FARMER_SCHEMES + OTHER_SCHEMES + EXPANDED_SCHEMES

ALL_SCHEMES: list[dict] = [enrich_scheme(s) for s in RAW_SCHEMES]
